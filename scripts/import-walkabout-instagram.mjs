import { readFile, writeFile } from 'node:fs/promises';
import { importInstagramPosts } from '../lib/walkabout/import-instagram.mjs';
const [input, output] = process.argv.slice(2);
if (!input || !output) {
  console.error('Usage: node scripts/import-walkabout-instagram.mjs <selected-posts.json> <private-drafts.json>');
  process.exit(1);
}
try {
  const drafts = importInstagramPosts(JSON.parse(await readFile(input, 'utf8')));
  await writeFile(output, JSON.stringify({ schemaVersion:1, drafts }, null, 2)+'\n', { flag:'wx', mode:0o600 });
  console.log(`Imported ${drafts.length} unpublished drafts. No media uploaded.`);
} catch (e) { console.error(e.message); process.exitCode=1; }
