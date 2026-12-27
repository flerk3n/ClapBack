// Writes backend/.env from the example, with a fresh signing secret. Never touches an existing one.
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const at = name => fileURLToPath(new URL(`../${name}`, import.meta.url));
if (existsSync(at('.env'))) {
  console.log('backend/.env already exists, so nothing changed.');
} else {
  const example = readFileSync(at('.env.example'), 'utf8');
  writeFileSync(at('.env'), example.replace(/^JWT_SECRET=.*$/m, `JWT_SECRET=${randomBytes(32).toString('hex')}`));
  console.log('Created backend/.env. Start the backend with: npm run dev');
}
