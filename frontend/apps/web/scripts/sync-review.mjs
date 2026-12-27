// The reviewer page has one source, backend/public/review.html. The site serves the same file
// with an in-browser API loaded ahead of it, so there is never a second copy to keep in step.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const at = path => fileURLToPath(new URL(path, import.meta.url));
const source = readFileSync(at('../../../../backend/public/review.html'), 'utf8');
const marker = '<script type="module">';
if (!source.includes(marker)) throw new Error('review.html no longer has the script tag this build hooks into');
mkdirSync(at('../review'), { recursive: true });
writeFileSync(at('../review/index.html'), source.replace(marker, `<script type="module" src="../src/review-api.ts"></script>\n  ${marker}`));
