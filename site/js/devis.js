/* Demande de devis : la fiche se remplit en direct, puis part par WhatsApp ou e-mail.
   Aucune donnée n'est enregistrée par le site. */
import { COORD, TARIFS, EQUIPE as LISTE } from './config.js';

const EQUIPE = LISTE.map(([id, n, d]) => ({ id, n, d }));
const $ = i => document.getElementById(i);
const el = (t, x) => { const e = document.createElement(t); e.textContent = x; return e; };
const borne = (x, a, b) => Math.max(a, Math.min(b, x));

$('equipe').innerHTML = EQUIPE.map(m => `<li id="c-${m.id}"><div><h3>${m.n}</h3><p>${m.d}</p></div><div class="pas"><button type="button" data-p="-1" data-m="${m.id}" aria-label="Retirer : ${m.n}">−</button><input id="q-${m.id}" type="number" inputmode="numeric" min="0" max="20" value="0" aria-label="Nombre : ${m.n}"><button type="button" data-p="1" data-m="${m.id}" aria-label="Ajouter : ${m.n}">+</button></div></li>`).join('');

const nb = m => borne(parseInt($('q-' + m).value) || 0, 0, 20);
const jours = () => borne(parseInt($('duree').value) || 1, 1, 60);
const v = i => $(i).value.trim();
const cfa = n => n.toLocaleString('fr-FR').replace(/[\u202f\u00a0]/g, ' ') + ' FCFA';
const quand = () => { const d = v('jour'); return d ? new Date(d + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : ''; };

const auj = new Date();
$('jour').min = [auj.getFullYear(), String(auj.getMonth() + 1).padStart(2, '0'), String(auj.getDate()).padStart(2, '0')].join('-');

const texte = () => {
  const j = jours(), L = EQUIPE.filter(m => nb(m.id));
  return ['Bonjour HK Business, je souhaite un devis.', '',
    v('nom') && 'Nom : ' + v('nom'),
    v('tel') && 'Téléphone : ' + v('tel'),
    v('quoi') && 'Projet : ' + v('quoi'),
    quand() && 'Date : ' + quand(),
    v('lieu') && 'Lieu : ' + v('lieu'),
    'Durée : ' + j + (j > 1 ? ' jours' : ' jour'),
    L.length ? '\nPersonnel souhaité :\n' + L.map(m => '- ' + nb(m.id) + ' x ' + m.n).join('\n') : '',
    v('msg') && '\nPrécisions : ' + v('msg')
  ].filter((x, i) => x || i === 1).join('\n');
};

const maj = () => {
  let n = 0, tot = 0, vide = false;
  const j = jours(), tb = $('lignes');
  tb.textContent = '';
  for (const m of EQUIPE) {
    const q = nb(m.id);
    $('c-' + m.id).classList.toggle('oui', q > 0);
    if (!q) continue;
    n += q;
    const p = TARIFS[m.id];
    if (p == null) vide = true; else tot += p * q * j;
    const r = el('tr', '');
    r.append(el('td', m.n), el('td', q), el('td', j), el('td', p == null ? 'Sur devis' : cfa(p * q * j)));
    tb.append(r);
  }
  if (!n) {
    const r = el('tr', ''), c = el('td', 'Ajoutez du personnel avec les boutons +, ou décrivez simplement votre projet.');
    c.colSpan = 4; c.style.textAlign = 'left'; r.append(c); tb.append(r);
  }
  const d = $('resume');
  d.textContent = '';
  [['Client', v('nom')], ['Projet', v('quoi')], ['Date', quand()], ['Lieu', v('lieu')]].forEach(([a, b]) => { if (b) d.append(el('dt', a), el('dd', b)); });
  const total = !n || vide
    ? (tot ? 'Sous-total : ' + cfa(tot) + '. ' : '') + 'HK Business vous confirme le prix après lecture de votre demande.'
    : 'Total estimé : ' + cfa(tot) + ', à confirmer par HK Business.';
  if ($('total').textContent !== total) $('total').textContent = total;
  const t = encodeURIComponent(texte());
  $('wa').href = 'https://wa.me/' + COORD.whatsapp + '?text=' + t;
  $('mail').href = 'mailto:' + COORD.email + '?subject=' + encodeURIComponent('Demande de devis') + '&body=' + t;
  $('ok').textContent = '';
};

const verif = () => {
  const m = [];
  if (!v('nom')) m.push('nom');
  if (!v('tel')) m.push('tel');
  const rien = !EQUIPE.some(e => nb(e.id)) && !v('quoi') && !v('msg');
  $('err').textContent = rien ? 'Ajoutez du personnel ou dites-nous de quoi il s\'agit.'
    : m.length ? 'Indiquez ' + m.map(i => i === 'nom' ? 'votre nom' : 'votre téléphone').join(' et ') + ' pour que nous puissions vous répondre.' : '';
  if (rien) $('quoi').focus(); else if (m.length) $(m[0]).focus();
  return !rien && !m.length;
};

for (const i of ['wa', 'mail']) $(i).addEventListener('click', e => { if (!verif()) e.preventDefault(); });
$('copie').addEventListener('click', async () => {
  if (!verif()) return;
  const t = texte();
  try { await navigator.clipboard.writeText(t); $('ok').textContent = 'Texte copié. Collez-le dans votre message.'; }
  catch { $('ok').style.whiteSpace = 'pre-line'; $('ok').textContent = t; }
});
$('equipe').addEventListener('click', e => {
  const b = e.target.closest('[data-p]');
  if (!b) return;
  const q = $('q-' + b.dataset.m);
  q.value = borne(nb(b.dataset.m) + +b.dataset.p, 0, 20);
  q.dispatchEvent(new Event('input', { bubbles: true }));
});
$('f').addEventListener('input', () => { maj(); $('err').textContent = ''; });
$('f').addEventListener('change', maj);
$('f').addEventListener('submit', e => e.preventDefault());
maj();

/* ---- cartes de contact ---- */
const cartes = [
  ['WhatsApp', COORD.telephone, 'https://wa.me/' + COORD.whatsapp, 1],
  ['Téléphone', COORD.telephone, 'tel:' + COORD.telephone.replace(/ /g, '')],
  ['E-mail', COORD.email, 'mailto:' + COORD.email]
];
if (COORD.site) cartes.push(['Site web', COORD.site, 'https://' + COORD.site, 1]);
$('sortie').innerHTML = cartes.map(([a, b, h, x], n) => `<li><a href="${h}" ${x ? 'target="_blank" rel="noopener"' : ''} style="--n:${n};--x:${((cartes.length - 1) / 2 - n) * 70}%"><span>${a}</span><b>${b}</b></a></li>`).join('');
new IntersectionObserver(([e]) => $('sortie').classList.toggle('la', e.isIntersecting), { threshold: .35 }).observe($('contact'));
