// GitHub Pages has no SPA fallback: opening /yadusetu/content directly would 404.
// Serving the same index.html as 404.html lets React Router take over on any deep link.
import { copyFileSync } from 'node:fs';

copyFileSync('dist/index.html', 'dist/404.html');
