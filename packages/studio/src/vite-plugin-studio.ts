import type { Plugin } from 'vite';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { readFile, writeFile, unlink, readdir, stat as fsStat, mkdir, rename, rmdir } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { basename } from 'node:path';
import { join, resolve, relative, normalize } from 'node:path';

export interface StudioPluginOptions {
  studioHtmlFileName: string;
  entryPoint: string;
  /** When set, Studio is in workspace mode and shows workspace controls. */
  workspaceDir?: string;
  /** Callback to switch projects. Pass null to go back to workspace picker. */
  onSwitchProject?: (projectPath: string | null) => void;
}

// --- Server-side render queue state (in-memory, survives page refresh) ---

type ServerRenderJobStatus = 'queued' | 'bundling' | 'rendering' | 'encoding' | 'done' | 'error' | 'cancelled';

interface RenderProfileData {
  totalFrames: number;
  totalTimeMs: number;
  avgFrameTimeMs: number;
  phases: {
    setFrame: { avgMs: number; maxMs: number; totalMs: number };
    waitForHolds: { avgMs: number; maxMs: number; totalMs: number };
    screenshot: { avgMs: number; maxMs: number; totalMs: number };
  };
  bottleneck: string;
  framesPerSecond: number;
}

interface ServerRenderJob {
  id: string;
  compositionId: string;
  compositionName: string;
  renderType: 'video' | 'still';
  codec: 'mp4' | 'webm';
  outputPath: string;
  inputProps: Record<string, unknown>;
  status: ServerRenderJobStatus;
  progress: number;
  renderedFrames: number;
  totalFrames: number;
  error?: string;
  imageFormat?: 'png' | 'jpeg';
  jpegQuality?: number;
  encodingPreset?: string;
  crf?: number;
  videoEncoder?: string;
  gl?: 'swiftshader' | 'egl' | 'angle';
  concurrency?: number;
  profiling?: boolean;
  frame?: number;
  avgFrameTimeMs?: number;
  estimatedRemainingMs?: number;
  profile?: RenderProfileData;
}

let renderJobs: ServerRenderJob[] = [];
let nextJobId = 1;
let activeJobId: string | null = null;
let activeAbortController: AbortController | null = null;

// --- Server-side terminal state (in-memory, survives page refresh) ---

let terminalProcess: import('node-pty').IPty | null = null;
let terminalCols = 80;
let terminalRows = 24;

async function tryImportNodePty(): Promise<typeof import('node-pty') | null> {
  try {
    const pty = await import('node-pty');
    // Ensure spawn-helper has execute permission (pnpm may strip it)
    if (process.platform !== 'win32') {
      try {
        const { createRequire } = await import('module');
        const { resolve, dirname } = await import('path');
        const { chmodSync, statSync } = await import('fs');
        const ptyDir = dirname(createRequire(import.meta.url).resolve('node-pty'));
        const helperPath = resolve(
          ptyDir,
          'prebuilds',
          `${process.platform}-${process.arch}`,
          'spawn-helper',
        );
        const st = statSync(helperPath, { throwIfNoEntry: false });
        if (st && !(st.mode & 0o111)) {
          chmodSync(helperPath, st.mode | 0o755);
        }
      } catch {
        // Best-effort; if it fails, the spawn error will surface later
      }
    }
    return pty;
  } catch {
    return null;
  }
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => chunks.push(chunk));
    req.on('end', () => resolve(Buffer.concat(chunks).toString()));
    req.on('error', reject);
  });
}

function readRawBody(req: IncomingMessage, maxBytes: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let totalSize = 0;
    req.on('data', (chunk: Buffer) => {
      totalSize += chunk.length;
      if (totalSize > maxBytes) {
        req.destroy();
        reject(new Error(`File exceeds maximum size of ${Math.round(maxBytes / (1024 * 1024))}MB`));
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function sanitizeFilename(name: string): string {
  let sanitized = name.replace(/[/\\:\0]/g, '');
  sanitized = sanitized.replace(/^\.+/, '');
  sanitized = sanitized.replace(/\s+/g, ' ').trim();
  if (!sanitized) sanitized = 'untitled';
  return sanitized;
}

function processQueue(entryPoint: string): void {
  if (activeJobId) return;

  const nextJob = renderJobs.find((j) => j.status === 'queued');
  if (!nextJob) return;

  activeJobId = nextJob.id;
  const abortController = new AbortController();
  activeAbortController = abortController;

  const updateJob = (updates: Partial<ServerRenderJob>) => {
    const job = renderJobs.find((j) => j.id === activeJobId);
    if (job) Object.assign(job, updates);
  };

  (async () => {
    updateJob({ status: 'bundling', progress: 0 });

    try {
      const { bundle } = await import('@rendiv/bundler');
      const { selectComposition, renderMedia, renderStill, closeBrowser } = await import('@rendiv/renderer');

      // Step 1: Bundle
      const bundlePath = await bundle({
        entryPoint,
        onProgress: (p: number) => {
          updateJob({ progress: p });
        },
      });

      if (abortController.signal.aborted) {
        updateJob({ status: 'cancelled' });
        return;
      }

      // Step 2: Get composition metadata
      const composition = await selectComposition(bundlePath, nextJob.compositionId, nextJob.inputProps);

      if (abortController.signal.aborted) {
        updateJob({ status: 'cancelled' });
        return;
      }

      if (nextJob.renderType === 'still') {
        // Still image rendering
        updateJob({ status: 'rendering', renderedFrames: 0, totalFrames: 1, progress: 0.5 });
        await renderStill({
          serveUrl: bundlePath,
          composition,
          output: nextJob.outputPath,
          frame: nextJob.frame ?? 0,
          inputProps: nextJob.inputProps,
          imageFormat: nextJob.imageFormat,
          quality: nextJob.jpegQuality,
          gl: nextJob.gl,
        });

        if (abortController.signal.aborted) {
          updateJob({ status: 'cancelled' });
        } else {
          updateJob({ status: 'done', progress: 1 });
        }
      } else {
        // Video rendering
        updateJob({ status: 'rendering', renderedFrames: 0, totalFrames: composition.durationInFrames, progress: 0 });
        const renderResult = await renderMedia({
          composition,
          serveUrl: bundlePath,
          codec: nextJob.codec,
          outputLocation: nextJob.outputPath,
          inputProps: nextJob.inputProps,
          concurrency: nextJob.concurrency,
          imageFormat: nextJob.imageFormat,
          jpegQuality: nextJob.jpegQuality,
          encodingPreset: nextJob.encodingPreset,
          crf: nextJob.crf,
          videoEncoder: nextJob.videoEncoder,
          gl: nextJob.gl,
          profiling: nextJob.profiling,
          onProgress: ({ progress, renderedFrames, totalFrames, avgFrameTimeMs, estimatedRemainingMs }) => {
            if (progress < 0.9) {
              updateJob({
                status: 'rendering',
                renderedFrames,
                totalFrames,
                progress,
                avgFrameTimeMs,
                estimatedRemainingMs,
              });
            } else if (progress < 1) {
              updateJob({ status: 'encoding' });
            }
          },
          cancelSignal: abortController.signal,
        });

        if (abortController.signal.aborted) {
          updateJob({ status: 'cancelled' });
        } else {
          updateJob({
            status: 'done',
            progress: 1,
            profile: renderResult.profile as RenderProfileData | undefined,
          });
        }
      }

      await closeBrowser();
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      updateJob({ status: 'error', error: message });
      try {
        const { closeBrowser } = await import('@rendiv/renderer');
        await closeBrowser();
      } catch {
        // ignore cleanup errors
      }
    } finally {
      activeJobId = null;
      activeAbortController = null;
      processQueue(entryPoint);
    }
  })();
}

function jsonResponse(res: ServerResponse, data: unknown, status = 200) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

export function rendivStudioPlugin(options: StudioPluginOptions): Plugin {
  const { studioHtmlFileName, entryPoint, workspaceDir, onSwitchProject } = options;

  // Timeline overrides persistence — stored at project root so they survive server restarts
  const overridesFile = join(process.cwd(), 'timeline-overrides.json');

  async function readOverrides(): Promise<Record<string, { from: number; durationInFrames: number }>> {
    try {
      const raw = await readFile(overridesFile, 'utf-8');
      return JSON.parse(raw);
    } catch {
      return {};
    }
  }

  // Track when the server itself writes overrides so the file watcher can ignore self-writes
  let lastSelfWriteTime = 0;

  async function writeOverrides(data: Record<string, { from: number; durationInFrames: number }>): Promise<void> {
    lastSelfWriteTime = Date.now();
    await writeFile(overridesFile, JSON.stringify(data, null, 2));
  }

  return {
    name: 'rendiv-studio',
    configureServer(server) {
      // Timeline override API endpoints
      server.middlewares.use((req, res, next) => {
        // GET /timeline/overrides — read all overrides
        if (req.method === 'GET' && req.url === '/__rendiv_api__/timeline/overrides') {
          readOverrides().then((overrides) => {
            jsonResponse(res, { overrides });
          }).catch(() => {
            jsonResponse(res, { overrides: {} });
          });
          return;
        }

        // PUT /timeline/overrides — write all overrides
        if (req.method === 'PUT' && req.url === '/__rendiv_api__/timeline/overrides') {
          readBody(req).then(async (raw) => {
            const body = JSON.parse(raw);
            await writeOverrides(body.overrides ?? {});
            jsonResponse(res, { ok: true });
          }).catch((err) => {
            jsonResponse(res, { error: String(err) }, 500);
          });
          return;
        }

        // DELETE /timeline/overrides — clear all overrides
        if (req.method === 'DELETE' && req.url === '/__rendiv_api__/timeline/overrides') {
          unlink(overridesFile).catch(() => {}).then(() => {
            jsonResponse(res, { ok: true });
          });
          return;
        }

        next();
      });

      // Watch timeline-overrides.json for external edits and push updates to clients
      // Uses Vite's chokidar watcher which handles atomic saves (write-temp → rename) reliably
      let watchDebounce: ReturnType<typeof setTimeout> | undefined;

      server.watcher.add(overridesFile);
      server.watcher.on('change', (changedPath) => {
        if (changedPath !== overridesFile) return;
        // Ignore changes caused by our own writes (within 500ms)
        if (Date.now() - lastSelfWriteTime < 500) return;

        if (watchDebounce) clearTimeout(watchDebounce);
        watchDebounce = setTimeout(() => {
          readOverrides()
            .then((overrides) => {
              server.ws.send({
                type: 'custom',
                event: 'rendiv:overrides-update',
                data: { overrides },
              });
            })
            .catch(() => {});
        }, 100);
      });

      // Clean up terminal when server closes
      server.httpServer?.on('close', () => {
        if (terminalProcess) {
          terminalProcess.kill();
          terminalProcess = null;
        }
      });

      // --- Terminal PTY WebSocket handlers ---

      server.ws.on('rendiv:terminal-start', async (data: { cols?: number; rows?: number }) => {
        if (terminalProcess) {
          server.ws.send({ type: 'custom', event: 'rendiv:terminal-started', data: { pid: terminalProcess.pid } });
          return;
        }

        const pty = await tryImportNodePty();
        if (!pty) {
          server.ws.send({ type: 'custom', event: 'rendiv:terminal-error', data: { message: 'node-pty is not installed. Run: pnpm add node-pty' } });
          return;
        }

        terminalCols = data.cols ?? 80;
        terminalRows = data.rows ?? 24;
        const shell = process.env.SHELL || '/bin/bash';

        try {
          terminalProcess = pty.spawn(shell, ['-l'], {
            name: 'xterm-256color',
            cols: terminalCols,
            rows: terminalRows,
            cwd: process.cwd(),
            env: { ...process.env } as Record<string, string>,
          });
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : String(err);
          server.ws.send({ type: 'custom', event: 'rendiv:terminal-error', data: { message: `Failed to spawn terminal: ${msg}` } });
          return;
        }

        terminalProcess.onData((output: string) => {
          server.ws.send({ type: 'custom', event: 'rendiv:terminal-output', data: { data: output } });
        });

        terminalProcess.onExit(({ exitCode, signal }) => {
          terminalProcess = null;
          server.ws.send({ type: 'custom', event: 'rendiv:terminal-exited', data: { exitCode, signal } });
        });

        server.ws.send({ type: 'custom', event: 'rendiv:terminal-started', data: { pid: terminalProcess.pid } });

        // Launch opencode in the shell after a short delay to let the shell initialize
        setTimeout(() => {
          terminalProcess?.write('opencode\n');
        }, 300);
      });

      server.ws.on('rendiv:terminal-input', (data: { data: string }) => {
        terminalProcess?.write(data.data);
      });

      server.ws.on('rendiv:terminal-resize', (data: { cols: number; rows: number }) => {
        if (terminalProcess && data.cols > 0 && data.rows > 0) {
          terminalCols = data.cols;
          terminalRows = data.rows;
          terminalProcess.resize(data.cols, data.rows);
        }
      });

      server.ws.on('rendiv:terminal-stop', () => {
        if (terminalProcess) {
          terminalProcess.kill();
          terminalProcess = null;
        }
      });

      server.ws.on('rendiv:terminal-status', () => {
        server.ws.send({
          type: 'custom',
          event: 'rendiv:terminal-status-response',
          data: { running: terminalProcess !== null, pid: terminalProcess?.pid ?? null },
        });
      });

      // Render queue API endpoints
      server.middlewares.use((req, res, next) => {
        // GET /queue — return all jobs
        if (req.method === 'GET' && req.url === '/__rendiv_api__/render/queue') {
          jsonResponse(res, { jobs: renderJobs });
          return;
        }

        // POST /queue/clear — clear finished jobs (must be before :id/cancel match)
        if (req.method === 'POST' && req.url === '/__rendiv_api__/render/queue/clear') {
          renderJobs = renderJobs.filter((j) =>
            j.status !== 'done' && j.status !== 'error' && j.status !== 'cancelled'
          );
          jsonResponse(res, { ok: true });
          return;
        }

        // POST /queue — add a new job
        if (req.method === 'POST' && req.url === '/__rendiv_api__/render/queue') {
          readBody(req).then((raw) => {
            const body = JSON.parse(raw);
            const job: ServerRenderJob = {
              id: String(nextJobId++),
              compositionId: body.compositionId,
              compositionName: body.compositionName ?? body.compositionId,
              renderType: body.renderType ?? 'video',
              codec: body.codec ?? 'mp4',
              outputPath: body.outputPath,
              inputProps: body.inputProps ?? {},
              status: 'queued',
              progress: 0,
              renderedFrames: 0,
              totalFrames: body.totalFrames ?? 0,
              imageFormat: body.imageFormat,
              jpegQuality: body.jpegQuality != null ? Number(body.jpegQuality) : undefined,
              encodingPreset: body.encodingPreset,
              crf: body.crf != null ? Number(body.crf) : undefined,
              videoEncoder: body.videoEncoder,
              gl: body.gl,
              concurrency: body.concurrency != null ? Number(body.concurrency) : undefined,
              profiling: body.profiling ?? false,
              frame: body.frame != null ? Number(body.frame) : undefined,
            };
            renderJobs.push(job);
            processQueue(entryPoint);
            jsonResponse(res, { job });
          });
          return;
        }

        // POST /queue/:id/cancel — cancel a specific job
        const cancelMatch = req.url?.match(/^\/__rendiv_api__\/render\/queue\/([^/]+)\/cancel$/);
        if (req.method === 'POST' && cancelMatch) {
          const jobId = cancelMatch[1];
          const job = renderJobs.find((j) => j.id === jobId);
          if (job) {
            if (job.status === 'queued') {
              job.status = 'cancelled';
            } else if (activeJobId === jobId && activeAbortController) {
              activeAbortController.abort();
            }
          }
          jsonResponse(res, { ok: true });
          return;
        }

        // GET /queue/:id/download — download the rendered file
        const downloadMatch = req.url?.match(/^\/__rendiv_api__\/render\/queue\/([^/]+)\/download$/);
        if (req.method === 'GET' && downloadMatch) {
          const jobId = downloadMatch[1];
          const job = renderJobs.find((j) => j.id === jobId);
          if (!job || job.status !== 'done') {
            jsonResponse(res, { error: 'Job not found or not finished' }, 404);
            return;
          }
          const absolutePath = resolve(process.cwd(), job.outputPath);
          fsStat(absolutePath).then((fileStat) => {
            let contentType: string;
            if (job.renderType === 'still') {
              contentType = job.imageFormat === 'jpeg' ? 'image/jpeg' : 'image/png';
            } else {
              contentType = job.codec === 'webm' ? 'video/webm' : 'video/mp4';
            }
            res.writeHead(200, {
              'Content-Type': contentType,
              'Content-Disposition': `attachment; filename="${basename(absolutePath)}"`,
              'Content-Length': fileStat.size,
            });
            createReadStream(absolutePath).pipe(res);
          }).catch(() => {
            jsonResponse(res, { error: 'Rendered file not found on disk' }, 404);
          });
          return;
        }

        // DELETE /queue/:id — remove a finished job
        const deleteMatch = req.url?.match(/^\/__rendiv_api__\/render\/queue\/([^/]+)$/);
        if (req.method === 'DELETE' && deleteMatch) {
          const jobId = deleteMatch[1];
          renderJobs = renderJobs.filter((j) => j.id !== jobId);
          jsonResponse(res, { ok: true });
          return;
        }

        next();
      });

      // --- Range Request Middleware for Audio Assets ---
      // Firefox's HTML5 <audio> requires HTTP 206 Partial Content (Accept-Ranges: bytes)
      // Vite's default dev server returns 200 OK without Range support, causing
      // NS_ERROR_DOM_MEDIA_METADATA_ERR. This middleware adds proper Range handling.
      server.middlewares.use('/audio', (req, res, next) => {
        const reqUrl = (req.url || '').replace(/^\//, '');
        const filePath = resolve(process.cwd(), 'public', 'audio', reqUrl);

        // Verify file exists and is readable
        fsStat(filePath).then((fileStat: { size: number; isFile: () => boolean }) => {
          if (!fileStat.isFile()) {
            return next();
          }

          const range = req.headers.range;
          const contentType = reqUrl.endsWith('.ogg') ? 'audio/ogg'
            : reqUrl.endsWith('.mp3') ? 'audio/mpeg'
            : reqUrl.endsWith('.wav') ? 'audio/wav'
            : 'application/octet-stream';

          if (range) {
            // Parse Range header (e.g. "bytes=0-1023")
            const parts = range.replace(/bytes=/, '').split('-');
            const start = parseInt(parts[0], 10);
            const end = parts[1] ? parseInt(parts[1], 10) : fileStat.size - 1;
            const chunkSize = end - start + 1;

            const stream = createReadStream(filePath, { start, end });

            res.writeHead(206, {
              'Content-Range': `bytes ${start}-${end}/${fileStat.size}`,
              'Accept-Ranges': 'bytes',
              'Content-Length': chunkSize,
              'Content-Type': contentType,
              'Cache-Control': 'no-cache',
            });
            stream.pipe(res);
          } else {
            // No Range request — still advertise Accept-Ranges
            res.writeHead(200, {
              'Content-Length': fileStat.size,
              'Accept-Ranges': 'bytes',
              'Content-Type': contentType,
              'Cache-Control': 'no-cache',
            });
            createReadStream(filePath).pipe(res);
          }
        }).catch(() => next());
      });

      // --- Range Request Middleware for Audio Assets ---
      // Firefox's HTML5 <audio> requires HTTP 206 Partial Content (Accept-Ranges: bytes)
      // Vite's default dev server returns 200 OK w...[truncated]
      server.middlewares.use((req, res, next) => {
        if (req.method === 'POST' && req.url === '/__rendiv_api__/tts/synthesize') {
          (async () => {
            const chunks: Buffer[] = [];
            for await (const chunk of req) chunks.push(Buffer.from(chunk));
            const body = Buffer.concat(chunks);

            try {
              const response = await fetch('http://127.0.0.1:9880/synthesize', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body,
              });
              if (!response.ok) {
                jsonResponse(res, { error: `TTS server error: ${response.status}` }, 502);
                return;
              }
              const wavBuffer = Buffer.from(await response.arrayBuffer());

              // Save raw WAV to temp, then transcode to OGG Vorbis (native in all browsers)
              const publicDir = resolve(process.cwd(), 'public');
              const audioDir = join(publicDir, 'audio');
              await mkdir(audioDir, { recursive: true });

              // Human-readable filename: tts-[voice]_[slugified_prompt]_[short_hash].ogg
              const bodyParsed = JSON.parse(body.toString());
              const voiceId = bodyParsed.voice || 'qiqi';
              const promptText = bodyParsed.text || '';
              const cleanSlug = promptText
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, '-')
                .slice(0, 20)
                .replace(/^-|-$/g, '') || 'audio';
              const shortHash = Math.random().toString(36).substring(2, 8);
              const filename = `tts_${voiceId}_${cleanSlug}_${shortHash}.ogg`;
              const rawPath = join(audioDir, `raw-tts-${Date.now()}.wav`);
              const filePath = join(audioDir, filename);
              await writeFile(rawPath, wavBuffer);

              // Transcode → OGG Vorbis (no system codecs needed — every browser decodes natively)
              const { execSync } = await import('node:child_process');
              try {
                execSync(
                  `ffmpeg -y -i ${JSON.stringify(rawPath)} -c:a libvorbis ${JSON.stringify(filePath)}`,
                  { encoding: 'utf-8', timeout: 10000, stdio: 'pipe' }
                );
              } catch {
                // Fallback: write raw buffer as .wav
                await writeFile(filePath.replace('.ogg', '.wav'), wavBuffer);
              } finally {
                try { await unlink(rawPath); } catch {}
              }

              // Get duration via ffprobe (from final file)
              let durationSec = 0;
              try {
                const out = execSync(
                  `ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 ${JSON.stringify(filePath)}`,
                  { encoding: 'utf-8', timeout: 5000 }
                );
                durationSec = parseFloat(out.trim()) || 0;
              } catch {}

              const sanitizedStat = await fsStat(filePath);

              jsonResponse(res, {
                ok: true,
                url: `/audio/${filename}`,
                filename,
                durationSec,
                durationFrames: Math.ceil(durationSec * (bodyParsed.fps || 30)),
                size: sanitizedStat.size,
                text: bodyParsed.text,
                voice: voiceId,
              });
            } catch (err) {
              const message = err instanceof Error ? err.message : String(err);
              jsonResponse(res, { error: `TTS request failed: ${message}` }, 502);
            }
          })();
          return;
        }

        // POST /__rendiv_api__/audio/trim-silence — strip silence from an audio
        // clip via ffmpeg's silenceremove filter. Returns the trimmed file URL,
        // new duration, and the detected silence regions (frames).
        if (req.method === 'POST' && req.url === '/__rendiv_api__/audio/trim-silence') {
          (async () => {
            const chunks: Buffer[] = [];
            for await (const chunk of req) chunks.push(Buffer.from(chunk));
            let payload: { url?: string; fps?: number; thresholdDb?: number; minSilenceSec?: number };
            try {
              payload = JSON.parse(Buffer.concat(chunks).toString());
            } catch {
              jsonResponse(res, { error: 'Invalid JSON body' }, 400);
              return;
            }
            const url = payload.url;
            if (!url || !url.startsWith('/audio/')) {
              jsonResponse(res, { error: 'Missing or invalid audio url (must start with /audio/)' }, 400);
              return;
            }
            const fps = Math.max(1, payload.fps ?? 30);
            const thresholdDb = payload.thresholdDb ?? -40;
            const minSilenceSec = payload.minSilenceSec ?? 0.4;

            const publicDir = resolve(process.cwd(), 'public');
            const audioDir = join(publicDir, 'audio');
            const srcPath = join(audioDir, url.replace(/^\/audio\//, ''));
            const srcStat = await fsStat(srcPath).catch(() => null);
            if (!srcStat || !srcStat.isFile()) {
              jsonResponse(res, { error: `Audio file not found: ${url}` }, 404);
              return;
            }

            try {
              const { execSync } = await import('node:child_process');
              // 1. Detect silence regions via ffmpeg silencedetect
              const detectOut = execSync(
                `ffmpeg -hide_banner -i ${JSON.stringify(srcPath)} -af silencedetect=noise=${thresholdDb}dB:d=${minSilenceSec} -f null - 2>&1`,
                { encoding: 'utf-8', timeout: 15000 }
              );
              const regions: { startFrame: number; endFrame: number; startSec: number; endSec: number }[] = [];
              const startRe = /silence_start: ([\d.]+)/g;
              const endRe = /silence_end: ([\d.]+)/g;
              const starts = Array.from(detectOut.matchAll(startRe)).map((m: RegExpMatchArray) => parseFloat(m[1]));
              const ends = Array.from(detectOut.matchAll(endRe)).map((m: RegExpMatchArray) => parseFloat(m[1]));
              for (let i = 0; i < starts.length; i++) {
                regions.push({
                  startSec: starts[i],
                  endSec: ends[i] ?? starts[i] + minSilenceSec,
                  startFrame: Math.floor(starts[i] * fps),
                  endFrame: Math.floor((ends[i] ?? starts[i] + minSilenceSec) * fps),
                });
              }

              // 2. Build a splice: keep all non-silent spans via atrim+concat.
              //    This matches silencedetect exactly (unlike silenceremove,
              //    whose start_periods/stop_periods semantics over-trim).
              const totalSec = await (async () => {
                const out = execSync(
                  `ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 ${JSON.stringify(srcPath)}`,
                  { encoding: 'utf-8', timeout: 5000 }
                );
                return parseFloat(out.trim()) || 0;
              })();

              let trimmedPath: string;
              if (regions.length === 0) {
                // No silence to remove — copy the original file as-is
                trimmedPath = join(audioDir, `trimmed-${Date.now()}.ogg`);
                execSync(
                  `ffmpeg -hide_banner -y -i ${JSON.stringify(srcPath)} -c:a libvorbis ${JSON.stringify(trimmedPath)}`,
                  { encoding: 'utf-8', timeout: 20000 }
                );
              } else {
                // Keep spans between silence regions (including edges)
                const keepSpans: [number, number][] = [];
                let cursor = 0;
                for (const r of regions) {
                  if (r.startSec > cursor) keepSpans.push([cursor, r.startSec]);
                  cursor = r.endSec;
                }
                if (cursor < totalSec) keepSpans.push([cursor, totalSec]);

                const filters: string[] = [];
                keepSpans.forEach(([s, e], i) => {
                  filters.push(`[0:a]atrim=${s}:${e},asetpts=PTS-STARTPTS[a${i}]`);
                });
                const concatInputs = keepSpans.map((_, i) => `[a${i}]`).join('');
                filters.push(`${concatInputs}concat=n=${keepSpans.length}:v=0:a=1[aout]`);

                trimmedPath = join(audioDir, `trimmed-${Date.now()}.ogg`);
                execSync(
                  `ffmpeg -hide_banner -y -i ${JSON.stringify(srcPath)} -filter_complex "${filters.join(';')}" ` +
                    `-map "[aout]" -c:a libvorbis ${JSON.stringify(trimmedPath)}`,
                  { encoding: 'utf-8', timeout: 30000 }
                );
              }

              // 3. Measure trimmed duration
              let durationSec = 0;
              try {
                const out = execSync(
                  `ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 ${JSON.stringify(trimmedPath)}`,
                  { encoding: 'utf-8', timeout: 5000 }
                );
                durationSec = parseFloat(out.trim()) || 0;
              } catch {}

              const trimmedStat = await fsStat(trimmedPath);
              jsonResponse(res, {
                ok: true,
                url: `/audio/${basename(trimmedPath)}`,
                filename: basename(trimmedPath),
                durationSec,
                durationFrames: Math.ceil(durationSec * fps),
                size: trimmedStat.size,
                regions,
                originalDurationSec: totalSec,
              });
            } catch (err) {
              const message = err instanceof Error ? err.message : String(err);
              jsonResponse(res, { error: `Trim failed: ${message}` }, 500);
            }
          })();
          return;
        }

        // POST /__rendiv_api__/timeline/insert-clip — insert a <Sequence> block
        // into the composition source file so the clip actually appears on the
        // timeline (Vite HMR re-renders the composition tree automatically).
        if (req.method === 'POST' && req.url === '/__rendiv_api__/timeline/insert-clip') {
          (async () => {
            const chunks: Buffer[] = [];
            for await (const chunk of req) chunks.push(Buffer.from(chunk));
            const body = Buffer.concat(chunks);
            let payload: {
              src: string;
              name?: string;
              durationInFrames?: number;
              from?: number;
              type?: string;
              compositionId?: string;
            };
            try {
              payload = JSON.parse(body.toString());
            } catch {
              jsonResponse(res, { error: 'Invalid JSON body' }, 400);
              return;
            }

            const src = payload.src;
            const name = payload.name || src.split('/').pop() || 'Clip';
            const type = payload.type || 'audio';
            const from = Math.max(0, Math.round(payload.from ?? 0));
            const durationInFrames = Math.max(1, Math.round(payload.durationInFrames ?? 90));
            const compositionId = payload.compositionId;

            try {
              // Locate the composition's source file by scanning src/ for a
              // component named after the composition id.
              const projectSrcDir = resolve(process.cwd(), 'src');
              let compFile: string | null = null;
              let compCode = '';

              const scanDir = async (dir: string) => {
                if (compFile) return;
                let entries;
                try {
                  entries = await readdir(dir, { withFileTypes: true });
                } catch {
                  return;
                }
                for (const entry of entries) {
                  if (compFile) return;
                  const full = join(dir, entry.name);
                  if (entry.isDirectory() && entry.name !== 'node_modules') {
                    await scanDir(full);
                  } else if (entry.isFile() && /\.(tsx|ts|jsx)$/.test(entry.name)) {
                    let code = '';
                    try {
                      code = await readFile(full, 'utf-8');
                    } catch {
                      continue;
                    }
                    const isComp = compositionId
                      ? new RegExp(`(export\\s+(const|function|default)\\s+${compositionId}|function\\s+${compositionId}\\s*\\()`).test(code)
                      : /Sequence/.test(code);
                    if (isComp) {
                      compFile = full;
                      compCode = code;
                      return;
                    }
                  }
                }
              };
              await scanDir(projectSrcDir);

              if (!compFile) {
                jsonResponse(res, { error: `Could not find source file for composition "${compositionId}" in src/` }, 404);
                return;
              }

              // Build the JSX snippet for the new clip. If the composition root
              // is <Series>, we must insert a <Series.Sequence> (plain
              // <Sequence> is rejected as a Series child). Series.Sequence uses
              // `offset` relative to the accumulated duration of previous
              // entries, so compute offset = from - accumulatedFrom.
              const tag = type === 'audio' ? 'Audio' : type === 'image' ? 'Img' : 'Video';
              const safeName = name.replace(/"/g, "'").slice(0, 60);
              const isSeriesRoot = /<Series[\s>]/.test(compCode) && !/<\/Series>[\s\S]*<Fill/.test(compCode);

              let snippet: string;
              if (isSeriesRoot) {
                // Sum durationInFrames of all Series.Sequence children
                let accumulatedFrom = 0;
                const durMatches = compCode.matchAll(/<Series\.Sequence[^>]*durationInFrames=\{(\d+)\}/g);
                for (const m of durMatches) accumulatedFrom += parseInt(m[1], 10);
                const offset = Math.max(0, from - accumulatedFrom);
                snippet = `\n      <Series.Sequence durationInFrames={${durationInFrames}} offset={${offset}} name="${safeName}" trackIndex={2}>\n        <${tag} src="${src}" />\n      </Series.Sequence>\n`;
              } else {
                snippet = `\n      <Sequence from={${from}} durationInFrames={${durationInFrames}} name="${safeName}" trackIndex={2}>\n        <${tag} src="${src}" />\n      </Sequence>\n`;
              }

              // Ensure the media component (Audio/Img/Video) and Sequence are
              // imported from @rendiv/core. Check the import statement itself,
              // NOT the whole file (JSX usage contains the tag name too).
              const importRegex = /import\s*\{([^}]*)\}\s*from\s*['"]@rendiv\/core['"]/;
              const importMatch = compCode.match(importRegex);
              const importedSet = importMatch
                ? new Set(importMatch[1].split(',').map((s) => s.trim()).filter(Boolean))
                : new Set<string>();
              // Series compositions need `Series` imported; others need `Sequence`.
              const neededTags = isSeriesRoot ? [tag, 'Series'] : [tag, 'Sequence'];
              const missingTags = neededTags.filter((t) => !importedSet.has(t));
              if (importMatch && missingTags.length > 0) {
                for (const t of missingTags) importedSet.add(t);
                const unique = Array.from(importedSet).sort((a, b) => a.localeCompare(b));
                const newImport = `import { ${unique.join(', ')} } from '@rendiv/core'`;
                compCode = compCode.replace(importMatch[0], newImport);
              }

              // Insert before the outermost closing tag of the root element.
              // The last `</...>` in the file is the outermost close (only
              // `);` and `};` follow it). Handles Fill, div, Series, fragments.
              const closeMatch = compCode.match(/<\/[A-Za-z][^>]*>\s*\)\s*;\s*}\s*$/);
              const rootCloseIdx = closeMatch
                ? compCode.lastIndexOf(closeMatch[0])
                : Math.max(compCode.lastIndexOf('</Fill>'), compCode.lastIndexOf('</Series>'), compCode.lastIndexOf('</div>'), compCode.lastIndexOf('</>'));

              if (rootCloseIdx === -1) {
                jsonResponse(res, { error: 'Could not find insertion point (no root closing tag found)' }, 500);
                return;
              }

              const newCode = compCode.slice(0, rootCloseIdx) + snippet + compCode.slice(rootCloseIdx);
              await writeFile(compFile, newCode);

              jsonResponse(res, {
                ok: true,
                file: relative(process.cwd(), compFile),
                src,
                name: safeName,
                from,
                durationInFrames,
                type,
              });
            } catch (err) {
              const message = err instanceof Error ? err.message : String(err);
              jsonResponse(res, { error: `Insert failed: ${message}` }, 500);
            }
          })();
          return;
        }
        next();
      });

      // --- TTS Proxy — forwards synthesis requests to Moonlight TTS server ---
      server.middlewares.use((req, res, next) => {
        if (req.method === 'POST' && req.url === '/__rendiv_api__/tts/synthesize') {
          (async () => {
            const chunks: Buffer[] = [];
            for await (const chunk of req) chunks.push(Buffer.from(chunk));
            const body = Buffer.concat(chunks);

            try {
              const response = await fetch('http://127.0.0.1:9880/synthesize', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body,
              });
              if (!response.ok) {
                jsonResponse(res, { error: `TTS server error: ${response.status}` }, 502);
                return;
              }
              const wavBuffer = Buffer.from(await response.arrayBuffer());

              // Save raw WAV to temp, then transcode to 16-bit PCM for browser compat
              const publicDir = resolve(process.cwd(), 'public');
              const audioDir = join(publicDir, 'audio');
              await mkdir(audioDir, { recursive: true });
              const filename = `tts-${Date.now()}.wav`;
              const rawPath = join(audioDir, `raw-${filename}`);
              const filePath = join(audioDir, filename);
              await writeFile(rawPath, wavBuffer);

              // Transcode 32-bit float → 16-bit PCM 44100 Hz (browsers can't play pcm_f32le)
              const { execSync } = await import('node:child_process');
              try {
                execSync(
                  `ffmpeg -y -i ${JSON.stringify(rawPath)} -c:a pcm_s16le -ar 44100 ${JSON.stringify(filePath)}`,
                  { encoding: 'utf-8', timeout: 10000, stdio: 'pipe' }
                );
              } catch (txErr) {
                // If ffmpeg fails, fall back to raw buffer
                await writeFile(filePath, wavBuffer);
              } finally {
                try { await unlink(rawPath); } catch {}
              }

              // Get duration via ffprobe (from final file)
              let durationSec = 0;
              try {
                const out = execSync(
                  `ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 ${JSON.stringify(filePath)}`,
                  { encoding: 'utf-8', timeout: 5000 }
                );
                durationSec = parseFloat(out.trim()) || 0;
              } catch {}

              const sanitizedStat = await fsStat(filePath);

              jsonResponse(res, {
                ok: true,
                url: `/audio/${filename}`,
                filename,
                durationSec,
                size: sanitizedStat.size,
                text: JSON.parse(body.toString()).text,
              });
            } catch (err) {
              const message = err instanceof Error ? err.message : String(err);
              jsonResponse(res, { error: `TTS request failed: ${message}` }, 502);
            }
          })();
          return;
        }
        next();
      });

      // --- Assets API endpoints ---
      const publicDir = resolve(process.cwd(), 'public');

      interface AssetEntry {
        name: string;
        path: string;
        type: 'file' | 'directory';
        size: number;
        children?: AssetEntry[];
      }

      async function listAssets(dir: string): Promise<AssetEntry[]> {
        try {
          const entries = await readdir(dir, { withFileTypes: true });
          const sorted = entries.sort((a, b) => {
            // Directories first, then alphabetical
            if (a.isDirectory() && !b.isDirectory()) return -1;
            if (!a.isDirectory() && b.isDirectory()) return 1;
            return a.name.localeCompare(b.name);
          });
          const result: AssetEntry[] = [];
          for (const entry of sorted) {
            if (entry.name.startsWith('.')) continue; // skip dotfiles
            const fullPath = join(dir, entry.name);
            // Path traversal protection
            if (!fullPath.startsWith(publicDir)) continue;
            const relativePath = relative(publicDir, fullPath);
            if (entry.isDirectory()) {
              const children = await listAssets(fullPath);
              result.push({ name: entry.name, path: relativePath, type: 'directory', size: 0, children });
            } else {
              const st = await fsStat(fullPath);
              result.push({ name: entry.name, path: relativePath, type: 'file', size: st.size });
            }
          }
          return result;
        } catch {
          return [];
        }
      }

      server.middlewares.use((req, res, next) => {
        if (req.method === 'GET' && req.url === '/__rendiv_api__/assets/list') {
          listAssets(publicDir).then((entries) => {
            jsonResponse(res, { entries });
          }).catch(() => {
            jsonResponse(res, { entries: [] });
          });
          return;
        }

        // POST /assets/upload — upload a file to the public directory
        if (req.method === 'POST' && req.url?.startsWith('/__rendiv_api__/assets/upload')) {
          const url = new URL(req.url, 'http://localhost');
          const rawFilename = url.searchParams.get('filename');
          const rawDir = url.searchParams.get('dir') ?? '';

          if (!rawFilename) {
            jsonResponse(res, { error: 'Missing filename parameter' }, 400);
            return;
          }

          const filename = sanitizeFilename(rawFilename);
          const normalizedDir = normalize(rawDir).replace(/\.\./g, '');
          const targetDir = resolve(publicDir, normalizedDir);

          if (!targetDir.startsWith(publicDir)) {
            jsonResponse(res, { error: 'Invalid target directory' }, 400);
            return;
          }

          const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100MB

          readRawBody(req, MAX_FILE_SIZE)
            .then(async (buffer) => {
              await mkdir(targetDir, { recursive: true });
              const filePath = join(targetDir, filename);

              if (!filePath.startsWith(publicDir)) {
                jsonResponse(res, { error: 'Invalid file path' }, 400);
                return;
              }

              await writeFile(filePath, buffer);
              const relativePath = relative(publicDir, filePath);
              jsonResponse(res, { ok: true, path: relativePath, size: buffer.length });
            })
            .catch((err) => {
              const message = err instanceof Error ? err.message : String(err);
              jsonResponse(res, { error: message }, 500);
            });
          return;
        }

        // POST /assets/mkdir — create a new directory
        if (req.method === 'POST' && req.url?.startsWith('/__rendiv_api__/assets/mkdir')) {
          const url = new URL(req.url, 'http://localhost');
          const rawPath = url.searchParams.get('path');

          if (!rawPath) {
            jsonResponse(res, { error: 'Missing path parameter' }, 400);
            return;
          }

          const sanitizedPath = rawPath.split('/').map(sanitizeFilename).join('/');
          const targetDir = resolve(publicDir, sanitizedPath);

          if (!targetDir.startsWith(publicDir)) {
            jsonResponse(res, { error: 'Invalid directory path' }, 400);
            return;
          }

          mkdir(targetDir, { recursive: true })
            .then(() => {
              const relativePath = relative(publicDir, targetDir);
              jsonResponse(res, { ok: true, path: relativePath });
            })
            .catch((err) => {
              jsonResponse(res, { error: err instanceof Error ? err.message : String(err) }, 500);
            });
          return;
        }

        // POST /assets/move — move a file or directory
        if (req.method === 'POST' && req.url?.startsWith('/__rendiv_api__/assets/move')) {
          const url = new URL(req.url, 'http://localhost');
          const fromPath = url.searchParams.get('from');
          const toPath = url.searchParams.get('to');

          if (!fromPath || !toPath) {
            jsonResponse(res, { error: 'Missing from or to parameter' }, 400);
            return;
          }

          const fromAbs = resolve(publicDir, fromPath);
          let toAbs = resolve(publicDir, toPath);

          if (!fromAbs.startsWith(publicDir) || !toAbs.startsWith(publicDir)) {
            jsonResponse(res, { error: 'Invalid path' }, 400);
            return;
          }

          (async () => {
            try {
              // If target is an existing directory, move the item into it
              try {
                const st = await fsStat(toAbs);
                if (st.isDirectory()) {
                  toAbs = join(toAbs, basename(fromAbs));
                }
              } catch {
                // Target doesn't exist yet — that's fine, it's the new name/location
              }

              if (!toAbs.startsWith(publicDir)) {
                jsonResponse(res, { error: 'Invalid target path' }, 400);
                return;
              }

              // Ensure parent directory exists
              const parentDir = join(toAbs, '..');
              await mkdir(parentDir, { recursive: true });

              await rename(fromAbs, toAbs);
              const newRelativePath = relative(publicDir, toAbs);
              jsonResponse(res, { ok: true, from: fromPath, to: newRelativePath });
            } catch (err) {
              jsonResponse(res, { error: err instanceof Error ? err.message : String(err) }, 500);
            }
          })();
          return;
        }

        // DELETE /assets/delete — delete a file or empty directory
        if (req.method === 'DELETE' && req.url?.startsWith('/__rendiv_api__/assets/delete')) {
          const url = new URL(req.url, 'http://localhost');
          const rawPath = url.searchParams.get('path');

          if (!rawPath) {
            jsonResponse(res, { error: 'Missing path parameter' }, 400);
            return;
          }

          const targetPath = resolve(publicDir, rawPath);

          if (!targetPath.startsWith(publicDir) || targetPath === publicDir) {
            jsonResponse(res, { error: 'Invalid path' }, 400);
            return;
          }

          (async () => {
            try {
              const st = await fsStat(targetPath);
              if (st.isDirectory()) {
                await rmdir(targetPath);
              } else {
                await unlink(targetPath);
              }
              jsonResponse(res, { ok: true });
            } catch (err) {
              jsonResponse(res, { error: err instanceof Error ? err.message : String(err) }, 500);
            }
          })();
          return;
        }

        next();
      });

      // --- Workspace API endpoints (only available when launched from workspace) ---
      if (workspaceDir && onSwitchProject) {
        server.middlewares.use((req, res, next) => {
          // POST /workspace/back — return to workspace picker
          if (req.method === 'POST' && req.url === '/__rendiv_api__/workspace/back') {
            jsonResponse(res, { status: 'switching' });
            // Delay to ensure HTTP response is flushed before server restart
            setTimeout(() => onSwitchProject(null), 100);
            return;
          }

          next();
        });
      }

      // Rewrite root requests to serve the studio HTML instead of the user's index.html
      server.middlewares.use((req, _res, next) => {
        if (req.url === '/' || req.url === '/index.html') {
          req.url = `/${studioHtmlFileName}`;
        }
        next();
      });
    },
  };
}
