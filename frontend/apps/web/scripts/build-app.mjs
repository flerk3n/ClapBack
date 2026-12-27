// Exports the real Expo app for the web into public/app, where the phone on the page loads it.
// Set SITE_BASE (for example /ClapBack/) when the site is not served from the domain root.
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const mobile = fileURLToPath(new URL('../../mobile', import.meta.url));
const out = fileURLToPath(new URL('../public/app', import.meta.url));
const base = (process.env.SITE_BASE ?? '/').replace(/\/$/, '');
rmSync(out, { recursive: true, force: true });
const { status } = spawnSync('npx', ['expo', 'export', '--platform', 'web', '--output-dir', out], {
  cwd: mobile,
  stdio: 'inherit',
  env: { ...process.env, CI: '1', CLAPBACK_APP_BASE: `${base}/app` },
});
if (status !== 0) process.exit(status ?? 1);

// Expo files fonts under assets/node_modules, a folder name dev servers and static hosts refuse
// to serve or upload. Rename it and point the bundle at the new place.
if (existsSync(join(out, 'assets/node_modules'))) {
  renameSync(join(out, 'assets/node_modules'), join(out, 'assets/vendor'));
  for (const entry of readdirSync(join(out, '_expo'), { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || !/\.(js|css)$/.test(entry.name)) continue;
    const file = join(entry.parentPath, entry.name);
    writeFileSync(file, readFileSync(file, 'utf8').replaceAll('assets/node_modules/', 'assets/vendor/'));
  }
}

// The app changes the address as you move around. Give each fixed screen a real file, so a
// refresh reopens the app. Screens for one submission only exist in memory; 404.html covers those.
for (const screen of ['discover', 'active', 'profile', 'onboarding/profile', 'onboarding/niches']) {
  mkdirSync(join(out, screen), { recursive: true });
  cpSync(join(out, 'index.html'), join(out, screen, 'index.html'));
}
