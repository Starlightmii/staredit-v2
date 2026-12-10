import { execSync } from 'node:child_process';

// Topological build order for the monorepo packages
const buildLayers = [
  // Layer 1: Leaf packages with no internal runtime/type dependencies
  [
    '@rendiv/core',
    '@rendiv/bundler',
    '@rendiv/renderer',
    '@rendiv/noise',
    '@rendiv/paths',
    '@rendiv/shapes',
    'create-rendiv',
  ],
  // Layer 2: Packages depending on @rendiv/core, @rendiv/bundler, or @rendiv/renderer
  [
    '@rendiv/player',
    '@rendiv/transitions',
    '@rendiv/motion-blur',
    '@rendiv/fonts',
    '@rendiv/google-fonts',
    '@rendiv/lottie',
    '@rendiv/three',
    '@rendiv/gif',
    '@rendiv/captions',
    '@rendiv/text',
    '@rendiv/effects',
    '@rendiv/studio',
  ],
  // Layer 3: CLI depending on @rendiv/bundler, @rendiv/renderer, @rendiv/studio
  [
    '@rendiv/cli',
  ],
];

const mode = process.argv[2] || 'build';

for (const layer of buildLayers) {
  for (const pkg of layer) {
    console.log(`\n==> [${mode}] ${pkg}`);
    execSync(`npm run ${mode} --workspace=${pkg} --if-present`, {
      stdio: 'inherit',
    });
  }
}
