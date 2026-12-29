// Contrôle avant mise en ligne : npm run verifier
import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const site = join(dirname(fileURLToPath(import.meta.url)), '..', 'site');
const err = [], avis = [];
const html = readFileSync(join(site, 'index.html'), 'utf8');
// fichiers cités dans la page
for (const [, a] of html.matchAll(/(?:href|src|srcset)="([^"#]+)"/g))
  for (const f of a.split(',').map(x => x.trim().split(' ')[0]))
    if (!/^(https?:|mailto:|tel:)/.test(f) && !existsSync(join(site, f))) err.push('Fichier manquant : ' + f);
// photos de chaque bureau, dans toutes les tailles
const taille = f => { const b = readFileSync(f), t = b.toString('latin1', 12, 16); // en-tête WebP
  return t === 'VP8 ' ? [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff] : t === 'VP8X' ? [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1] : [0, 0]; };
for (const id of ['immeuble', 'accueil', 'event', 'digital', 'media', 'ferme', 'affaires'])
  for (const [f, L] of [['l', [1280, 2560, 3840]], ['p', [720, 1440, 2160]]]) {
    if (!existsSync(join(site, 'img', `${id}-${f}-d.jpg`))) err.push(`Relief manquant : ${id}-${f}`);
    for (const w of L) {
      const p = join(site, 'img', `${id}-${f}-${w}.webp`);
      if (!existsSync(p)) { err.push('Photo manquante : ' + p); continue; }
      if (taille(p)[0] !== w) err.push(`${id}-${f}-${w} mesure ${taille(p)[0]} px de large`);
    }
  }
// réglages
const { COORD, TARIFS, EQUIPE } = await import(new URL('../site/js/config.js', import.meta.url));
if (!/^\d{11,15}$/.test(COORD.whatsapp)) err.push('Numéro WhatsApp : chiffres seulement, avec l\'indicatif 225');
if (!/^\S+@\S+\.\S+$/.test(COORD.email)) err.push('Adresse e-mail invalide');
if (/^https?:/.test(COORD.site)) err.push('COORD.site : sans « https:// »');
for (const [id] of EQUIPE) if (!(id in TARIFS)) err.push('Tarif absent pour ' + id);
if (!html.includes('rel="canonical"')) avis.push('Adresse du site pas encore renseignée : npm run domaine -- https://...');
const poids = readdirSync(join(site, 'img')).reduce((s, f) => s + statSync(join(site, 'img', f)).size, 0);
console.log(`Photos : ${(poids / 1e6).toFixed(1)} Mo en tout (chaque visiteur n'en charge qu'une partie)`);
avis.forEach(a => console.log('À faire :', a));
if (err.length) { err.forEach(e => console.error('ERREUR :', e)); process.exit(1); }
console.log('Tout est en ordre.');
