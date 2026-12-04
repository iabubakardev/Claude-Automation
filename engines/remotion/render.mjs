// Usage: node render.mjs <projectDir> [--studio] [--out file.mp4] [--frames 0-150]
// Renders projects/<name>/timeline.json with the project folder served as Remotion's public dir.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const projectDir = args[0] && path.resolve(args[0]);
if (!projectDir || !existsSync(path.join(projectDir, 'timeline.json'))) {
  console.error('Usage: node render.mjs <projectDir> [--studio] [--out file] [--frames a-b]\n(timeline.json not found)');
  process.exit(1);
}
const flag = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const studio = args.includes('--studio');
const out = path.resolve(flag('--out') ?? path.join(projectDir, 'output', 'video.mp4'));
const frames = flag('--frames');
const props = path.join(projectDir, 'timeline.json');

const cli = [
  'remotion',
  studio ? 'studio' : 'render',
  'src/index.ts',
  ...(studio ? [] : ['Main', `"${out}"`, '--codec=h264', '--crf=18', '--audio-codec=aac']),
  `--props="${props}"`,
  `--public-dir="${projectDir}"`,
  ...(frames ? [`--frames=${frames}`] : []),
];
console.log('> npx', cli.join(' '));
const r = spawnSync('npx', cli, { cwd: here, stdio: 'inherit', shell: true });
if (!studio && r.status === 0) console.log(`\nRendered: ${out}`);
process.exit(r.status ?? 1);
