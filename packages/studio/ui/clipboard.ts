/**
 * Clipboard helpers for Studio UI.
 *
 * navigator.clipboard.writeText requires the async Clipboard API permission,
 * which some browsers deny for programmatic clicks. Fall back to the classic
 * hidden-textarea + execCommand('copy') path so "Copy" always works.
 */
export function copyTextToClipboard(text: string): Promise<boolean> {
  return new Promise((resolve) => {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(
        () => resolve(true),
        () => resolve(legacyCopy(text))
      );
    } else {
      resolve(legacyCopy(text));
    }
  });
}

function legacyCopy(text: string): boolean {
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
