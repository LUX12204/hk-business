// À lancer une fois l'adresse du site connue : npm run domaine -- https://www.mon-domaine.ci
// Remplit l'adresse officielle, l'image de partage et le plan du site pour Google.
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const site = join(dirname(fileURLToPath(import.meta.url)), '..', 'site');
let u;
try { u = new URL(process.argv[2]); if (u.protocol !== 'https:') throw 0; }
catch { console.error('Indiquez une adresse complète, par exemple : npm run domaine -- https://www.mon-domaine.ci'); process.exit(1); }
const o = u.origin, page = join(site, 'index.html');
const bloc = `<!-- DOMAINE:debut (rempli par « npm run domaine ») -->
<link rel="canonical" href="${o}/">
<meta property="og:url" content="${o}/">
<meta property="og:image" content="${o}/og.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<!-- DOMAINE:fin -->`;
const avant = readFileSync(page, 'utf8');
if (!/<!-- DOMAINE:debut[\s\S]*?DOMAINE:fin -->/.test(avant)) { console.error('Repère DOMAINE introuvable dans site/index.html'); process.exit(1); }
writeFileSync(page, avant.replace(/<!-- DOMAINE:debut[\s\S]*?DOMAINE:fin -->/, () => bloc));
writeFileSync(join(site, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${o}/</loc></url></urlset>\n`);
writeFileSync(join(site, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${o}/sitemap.xml\n`);
console.log('Adresse enregistrée :', o);
