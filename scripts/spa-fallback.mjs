// GitHub Pages has no SPA fallback: opening /yadusetu/content directly would 404.
// Serving the same index.html as 404.html lets React Router take over on any deep link.
// The public pages Google Play links to (privacy policy, terms, account deletion) also get their
// own index.html, so they answer 200 rather than the 404 fallback (pre-launch audit C4, C5).
import { copyFileSync, mkdirSync } from 'node:fs';

copyFileSync('dist/index.html', 'dist/404.html');
for (const page of ['privacy', 'terms', 'delete-account']) {
  mkdirSync(`dist/${page}`, { recursive: true });
  copyFileSync('dist/index.html', `dist/${page}/index.html`);
}
