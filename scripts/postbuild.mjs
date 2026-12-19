// GitHub Pages serves 404.html for unknown URLs. Copying the client-side shell there
// lets Angular boot and show its own not-found page.
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const out = 'dist/portfolio-app/browser';
const shell = join(out, 'index.csr.html');

if (!existsSync(shell)) {
  console.warn('postbuild: index.csr.html not found, skipping 404.html');
} else {
  copyFileSync(shell, join(out, '404.html'));
  console.log('postbuild: wrote 404.html');

  // The content editor (/admin) runs in the browser only; serve the shell there with a 200.
  mkdirSync(join(out, 'admin'), { recursive: true });
  copyFileSync(shell, join(out, 'admin', 'index.html'));
  console.log('postbuild: wrote admin/index.html');
}

const site = JSON.parse(readFileSync('src/content/site.json', 'utf8'));

// The CV buttons download this file; fail loudly if it was never built (`npm run cv`).
if (!existsSync(join(out, site.cvFile))) {
  console.error(`postbuild: ${site.cvFile} is missing. Run "npm run cv" and commit the PDF.`);
  process.exit(1);
}

// Stop GitHub Pages from running Jekyll over the output.
writeFileSync(join(out, '.nojekyll'), '');

// sitemap.xml from every prerendered page (each is a folder with an index.html).
const pages = [];
(function walk(dir, path) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory() && path + entry.name === 'admin') continue; // not a public page
    if (entry.isDirectory()) walk(join(dir, entry.name), `${path}${entry.name}/`);
    else if (entry.name === 'index.html') pages.push(path);
  }
})(out, '');
const today = new Date().toISOString().slice(0, 10);
const urls = pages
  .sort()
  .map((p) => `  <url><loc>${new URL(p, site.siteUrl).href}</loc><lastmod>${today}</lastmod></url>`)
  .join('\n');
writeFileSync(
  join(out, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
);
console.log(`postbuild: wrote sitemap.xml (${pages.length} pages)`);

// robots.txt, pointing at the sitemap on the live address.
writeFileSync(
  join(out, 'robots.txt'),
  `User-agent: *\nDisallow: /admin/\n\nSitemap: ${new URL('sitemap.xml', site.siteUrl).href}\n`,
);
