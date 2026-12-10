// Fails CI if the static export output exceeds 19,000 files (Cloudflare Workers Free cap is 20,000).
import { existsSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const LIMIT = 19_000;
const out = resolve(process.cwd(), process.argv[2] ?? 'out');

if (!existsSync(out)) {
  console.error(`Missing ${out}. Run pnpm build first.`);
  process.exit(1);
}

function countFiles(dir: string): number {
  let count = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) count += countFiles(full);
    else count += 1;
  }
  return count;
}

const total = countFiles(out);
if (total > LIMIT) {
  console.error(`File count FAILED: ${total} files in ${out} exceeds limit ${LIMIT}.`);
  process.exit(1);
}
console.log(`File count OK: ${total} files in ${out} (limit ${LIMIT}).`);
