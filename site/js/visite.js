/* La visite : photos 4K en relief (WebGL), portes, défilement et clics. */
const $ = i => document.getElementById(i);
const borne = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const pas = (a, b, x) => { x = borne((x - a) / (b - a)); return x * x * (3 - 2 * x); };

/* c : vers où la caméra avance, en part de l'image [horizontal, vertical], format large puis format téléphone */
const S = [
  { id: 'immeuble', m: 'L\'immeuble', c: [[.495, .6], [.5, .3125]], alt: 'L\'immeuble de HK Business, avec l\'équipe en polo violet devant l\'entrée' },
  { id: 'accueil', m: 'Accueil', c: [[.5, .5], [.5, .32]], alt: 'L\'hôtesse d\'accueil de HK Business souhaite la bienvenue' },
  { id: 'event', m: 'Événementiel', c: [[.55, .4], [.5, .28]], alt: 'Un photographe HK Business photographie un couple en tenue de fête' },
  { id: 'digital', m: 'Digital', c: [[.62, .38], [.5, .25]], alt: 'L\'équipe digitale de HK Business au travail sur ses écrans' },
  { id: 'media', m: 'Couverture médiatique', c: [[.5, .3], [.5, .25]], alt: 'Une journaliste de HK Business interviewe un homme d\'affaires' },
  { id: 'ferme', m: 'Production animale', c: [[.45, .3], [.5, .28]], alt: 'L\'équipe de HK Business nourrit les poules à la ferme' },
  { id: 'affaires', m: 'Intermédiation', c: [[.6, .3], [.5, .25]], alt: 'Deux partenaires se serrent la main devant un intermédiaire HK Business' }
];
const N = S.length, PAS = 1.9;
const scene = $('scene'), visite = $('visite'), cv = $('gl'), porte = $('porte'), voile = $('voile'), secours = $('secours');
const calme = matchMedia('(prefers-reduced-motion:reduce)').matches;
const bandes = [...document.querySelectorAll('.bande')], bats = document.querySelectorAll('.bat');
const boutonsPlan = document.querySelectorAll('#plan [data-va]');
visite.style.height = `${N * PAS * 100}vh`;

/* ================= photos en relief ================= */
const TAILLES = { l: [1280, 2560, 3840], p: [720, 1440, 2160] };
let W = 1, H = 1, haut = false, gl = null, gl2 = false, U = {}, aniso = null, texMax = 4096;
let qualite = 1;                       /* baisse toute seule si l'appareil peine */
const cache = new Map();
const reseau = navigator.connection || {};
const econome = reseau.saveData || /2g/.test(reseau.effectiveType || '');
const petitAppareil = (navigator.deviceMemory || 8) <= 2;

const demarreGL = () => {
  const opt = { antialias: false, alpha: false, powerPreference: 'high-performance' };
  gl = cv.getContext('webgl2', opt); gl2 = !!gl;
  if (!gl) gl = cv.getContext('webgl', opt);
  if (!gl) return;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}'));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, `precision highp float;varying vec2 v;uniform sampler2D P,D;uniform vec2 k,o,c,m;uniform float z,r;
  void main(){vec2 u=v*k+o,q=u;for(int i=0;i<7;i++){float d=texture2D(D,clamp(q,0.,1.)).r;vec2 n=c+(u-c)/(z*(1.+r*d))-m*(d-.4);q=mix(q,n,.75);}
  gl_FragColor=vec4(texture2D(P,clamp(q,.001,.999)).rgb,1.);}`));
  gl.bindAttribLocation(prog, 0, 'a');
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { gl = null; return; }
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  U = {};
  for (const n of ['P', 'D', 'k', 'o', 'c', 'm', 'z', 'r']) U[n] = gl.getUniformLocation(prog, n);
  gl.uniform1i(U.P, 0); gl.uniform1i(U.D, 1);
  aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  texMax = gl.getParameter(gl.MAX_TEXTURE_SIZE);
};
try { demarreGL(); } catch { gl = null; }
cv.addEventListener('webglcontextlost', e => { e.preventDefault(); gl = null; cache.clear(); scene.classList.remove('gl'); dernier = ''; });
cv.addEventListener('webglcontextrestored', () => { try { demarreGL(); } catch { gl = null; } taille(); });

const image = async u => {
  const r = await fetch(u);
  if (!r.ok) throw new Error(u);
  const b = await r.blob();
  if (self.createImageBitmap) return createImageBitmap(b);   /* décodage hors du fil principal : pas d'à-coup */
  const i = new Image(); i.src = URL.createObjectURL(b); await i.decode(); URL.revokeObjectURL(i.src); return i;
};
const tex = (i, photo) => {
  const t = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, i);
  const mip = photo && gl2;            /* une 4K réduite sans scintillement */
  if (mip) { gl.generateMipmap(gl.TEXTURE_2D); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4); }
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  i.close?.();
  return t;
};
const nomImg = i => `${S[i].id}-${haut ? 'p' : 'l'}`;
/* quelle définition pour cet écran ? (l'immeuble est vu de très près, il prend un cran de plus) */
const niveau = i => {
  if (econome) return 0;
  const T = TAILLES[haut ? 'p' : 'l'], R = haut ? .5625 : 16 / 9;
  const besoin = Math.max(cv.width, cv.height * R) * (i === 0 ? 1.6 : 1.12);
  let n = T.findIndex(w => w >= besoin); if (n < 0) n = 2;
  if (petitAppareil) n = Math.min(n, 1);
  while (n && (haut ? T[n] * 16 / 9 : T[n]) > texMax) n--;
  return n;
};
/* d'abord une version légère, tout de suite, puis la haute définition */
const charge = (i, hd) => {
  if (!S[i] || !gl) return null;
  const n = nomImg(i), T = TAILLES[haut ? 'p' : 'l'];
  let e = cache.get(n);
  if (!e) {
    cache.set(n, e = { niv: -1, vise: 0 });
    Promise.all([image(`img/${n}-${T[0]}.webp`), image(`img/${n}-d.jpg`)]).then(([a, b]) => {
      if (!gl || cache.get(n) !== e) return;
      e.r = a.width / a.height; e.p = tex(a, true); e.d = tex(b); e.niv = 0;
    }).catch(() => { setTimeout(() => cache.get(n) === e && cache.delete(n), 4000); });
  }
  const v = hd && e.niv >= 0 ? niveau(i) : 0;
  if (v > e.vise) {
    e.vise = v;
    image(`img/${n}-${T[v]}.webp`).then(a => {
      if (!gl || cache.get(n) !== e || e.vise !== v) { a.close?.(); return; }
      e.hd = a;
    }).catch(() => { setTimeout(() => { if (e.vise === v) e.vise = e.niv; }, 4000); });
  }
  return e;
};
/* envoi à la carte graphique : jamais pendant qu'une porte s'ouvre */
const installe = libre => {
  for (const e of cache.values()) if (e.hd && libre) {
    const a = e.hd; e.hd = null;
    gl.deleteTexture(e.p); e.p = tex(a, true); e.niv = e.vise;
    return;
  }
};
/* libère la mémoire des bureaux éloignés */
const menage = i => {
  for (const [n, e] of cache) {
    const k = S.findIndex((_, x) => nomImg(x) === n);
    if (k >= 0 && Math.abs(k - i) <= 2) continue;
    if (e.niv < 1 && k >= 0) continue;
    if (e.p) gl.deleteTexture(e.p); if (e.d) gl.deleteTexture(e.d); e.hd?.close?.();
    cache.delete(n);
  }
};
const taille = () => {
  W = scene.clientWidth; H = scene.clientHeight; haut = W / H < .85;
  const d = Math.min(devicePixelRatio || 1, 2) * qualite, f = Math.min(1, 3840 / (Math.max(W, H) * d));
  cv.width = Math.round(W * d * f); cv.height = Math.round(H * d * f);
  if (gl) gl.viewport(0, 0, cv.width, cv.height);
};
new ResizeObserver(taille).observe(scene); taille();

let sx = 0, sy = 0, mx = 0, my = 0;
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { sx = e.clientX / W - .5; sy = e.clientY / H - .5; } }, { passive: true });
let cadre = null, dernier = '';
const dessine = (i, z, r, t) => {
  const n = nomImg(i), e = charge(i, true) || {}, c = S[i].c[haut ? 1 : 0], R = e.r || (haut ? .5625 : 16 / 9), v = W / H;
  const k = v > R ? [1, R / v] : [v / R, 1];
  const cx = borne(haut ? c[0] : .5, k[0] / 2, 1 - k[0] / 2), oy = v > R ? (1 - k[1]) * .42 : 0, o = [cx - k[0] / 2, oy];
  const m = calme ? [0, 0] : [mx * .02 + Math.sin(t * .5) * .004, my * .013 + Math.cos(t * .4) * .003];
  cadre = { k, o, c, z: z * (1 + r * .5) };
  if (gl && e.d) {
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, e.p);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, e.d);
    gl.uniform2fv(U.k, k); gl.uniform2fv(U.o, o); gl.uniform2fv(U.c, c); gl.uniform2fv(U.m, m); gl.uniform1f(U.z, z); gl.uniform1f(U.r, r);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    scene.classList.add('gl');
  } else {
    scene.classList.remove('gl');
    if (dernier !== n) {
      dernier = n;
      const T = TAILLES[haut ? 'p' : 'l'];
      secours.parentNode.querySelector('source')?.remove();
      secours.src = `img/${n}-${T[gl || econome ? 0 : 1]}.webp`; secours.alt = S[i].alt;
    }
    secours.style.transformOrigin = `50% ${c[1] * 100}%`;
    secours.style.transform = `scale(${cadre.z})`;
  }
};
/* point de la photo vers point de l'écran */
const place = (e, l, p, large = 0) => {
  const [x, y] = haut ? p : l, { k, o, c, z } = cadre;
  let X = (c[0] + (x - c[0]) * z - o[0]) / k[0] * W;
  if (large) X = Math.max(12, Math.min(X, W - large - 12));   /* reste dans l'écran */
  e.style.transform = `translate(${X}px,${(c[1] + (y - c[1]) * z - o[1]) / k[1] * H}px)`;
};

/* ================= où en est-on ? ================= */
const unBureau = () => visite.offsetHeight / N;
const pos = () => borne(-visite.getBoundingClientRect().top / unBureau(), 0, N);
const va = p => { scrollTo({ top: visite.offsetTop + p * unBureau(), behavior: 'instant' }); lisse = p; };
let lisse = pos(), saut = null, marche = null, vuMedia = 0, courant = -1, avant = 0;

const poseporte = (a, nom) => { /* a : 0 au loin, .45 devant la porte, 1 porte passée */
  if (a <= 0 || a >= 1) { porte.style.visibility = 'hidden'; return; }
  porte.style.visibility = 'visible';
  if ($('nomp').textContent !== nom) $('nomp').textContent = nom;
  const ap = pas(0, .42, a), ou = pas(.42, .8, a), tr = pas(.55, 1, a);
  porte.style.transform = `scale(${.55 + .45 * ap + tr * tr * 5})`;
  porte.style.opacity = Math.min(borne(a / .1), 1 - pas(.86, 1, a));
  bats[0].style.transform = `rotateY(${-ou * 100}deg)`; bats[1].style.transform = `rotateY(${ou * 100}deg)`;
};
const dit = () => {
  try {
    const s = self.speechSynthesis; if (!s) return; s.cancel();
    const u = new SpeechSynthesisUtterance('Bonjour, bienvenue chez HK Business !'); u.lang = 'fr-FR';
    const f = s.getVoices().filter(x => /^fr/i.test(x.lang));
    u.voice = f.find(x => /am[eé]lie|audrey|marie|denise|hortense|julie|google|female/i.test(x.name)) || f[0] || null;
    u.pitch = 1.1; s.speak(u);
  } catch { /* pas de voix sur cet appareil */ }
};
const marquePlan = i => boutonsPlan.forEach(b => +b.dataset.va === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));

/* si l'appareil n'arrive pas à suivre, on baisse un peu la définition du rendu.
   Un simple plafond à 30 images/s (économie d'énergie) n'est pas une lenteur ; et si baisser
   ne change rien, la carte graphique n'est pas en cause : on revient à la pleine définition. */
let somme = 0, images = 0, essai = 0, fige = false;
const surveille = dt => {
  if (fige || dt > 250) return;
  somme += dt; if (++images < 80) return;
  const moy = somme / images; somme = images = 0;
  if (essai) {
    if (moy > essai * .85) { qualite = Math.min(1, qualite / .75); fige = true; taille(); }
    essai = 0; return;
  }
  if (moy > 42 && qualite > .6) { essai = moy; qualite *= .75; taille(); }
};

const boucle = ms => {
  requestAnimationFrame(boucle);
  const t = ms / 1000, dt = ms - avant; avant = ms;
  if (marche) {
    const a = borne((ms - marche.t) / marche.d);
    va(marche.de + (marche.a - marche.de) * (a * a * (3 - 2 * a)));
    if (a >= 1) marche = null;
  }
  if (visite.getBoundingClientRect().bottom < -50 && !saut) {
    if (courant >= 0) { courant = -1; marquePlan(-1); }
    return;
  }
  surveille(dt);
  mx += (sx - mx) * .06; my += (sy - my) * .06;
  /* défilement adouci : la roulette de la souris ne saccade plus */
  const cible = pos(), ecart = cible - lisse;
  lisse = calme || Math.abs(ecart) > .8 || Math.abs(ecart) < .0004 ? cible : lisse + ecart * (1 - Math.exp(-Math.min(dt, 60) / 90));
  let p = Math.min(lisse, N - .001), i = Math.floor(p), f = p - i, z = 1, r = 0, blanc = 0, enPorte = !!saut;
  if (saut) {
    const a = (ms - saut.t) / 1900;
    if (a >= .45 && !saut.f) { saut.f = 1; va(saut.a + .06); p = lisse; i = Math.floor(p); f = p - i; }
    if (a >= 1) saut = null; else poseporte(a, S[saut.a].m);
  }
  if (!saut) { /* la porte suit le défilement ; de l'immeuble à l'accueil, on entre par la vraie porte de la photo */
    if (i > 0 && i < N - 1 && f > .7) { const a = (f - .7) / .3; enPorte = true; poseporte(a, S[i + 1].m); if (a > .44) { i++; f = -(1 - a) * .12; } }
    else poseporte(0);
  }
  if (i === 0) { const a = pas(.15, .9, f); z = 1 + a * a * 6; r = .1 * a; blanc = pas(.72, .97, f); }
  else { const a = borne(f / .8, -.1, 1); z = 1.03 + .15 * a; r = .015 + .06 * a; if (i === 1 && p < 1.2) blanc = 1 - pas(1, 1.12, p); }
  voile.style.opacity = blanc;
  if (gl) installe(!enPorte && !marche && Math.abs(ecart) < .02);
  dessine(i, z, r, t);
  const pret = cache.get(nomImg(i));
  if (pret && pret.niv >= 0) { charge(i + 1, pret.niv >= pret.vise); if (i < 2) charge(i + 2); }
  if (saut) charge(saut.a, true);
  const dans = !saut || saut.f, ouvert = saut ? pas(.72, 1, (ms - saut.t) / 1900) : 1;
  bandes.forEach((b, k) => {
    const al = k === i && dans ? (i === 0 ? 1 - pas(.25, .45, f) : pas(-.02, .1, f) * (k === N - 1 ? 1 : 1 - pas(.6, .7, f))) : 0;
    b.style.opacity = al * ouvert; b.style.visibility = al * ouvert > .02 ? 'visible' : 'hidden';
  });
  const la = (id, k) => { const o = i === k && dans && f > .02 && f < .66; $(id).classList.toggle('la', o); return o; };
  la('flash', 2); la('coeurs', 3); la('bulle', 1);
  if (la('rec', 4)) { vuMedia ||= t; const s = Math.floor(t - vuMedia); $('chrono').textContent = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); } else vuMedia = 0;
  if (i === 2) place($('flash'), [.326, .223], [.31, .126]);
  if (i === 3) place($('coeurs'), [.735, .325], [.62, .19]);
  if (i === 1) place($('bulle'), [.545, .555], [.57, .3], $('bulle').offsetWidth);
  if (i !== courant) { courant = i; marquePlan(i); if (gl) menage(i); }
};
requestAnimationFrame(boucle);

/* ================= clics ================= */
const fermePlan = () => { $('plan').classList.remove('ouvert'); $('menu').setAttribute('aria-expanded', 'false'); };
const aller = k => {
  fermePlan(); marche = null;
  if (k === 0 || calme) { saut = null; va(k ? k + .06 : 0); return; }
  if (scrollY > visite.offsetTop + visite.offsetHeight - innerHeight * .5) va(N - .55);
  charge(k); saut = { a: k, t: performance.now() };
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-va],[data-ancre],[data-entre]');
  if (!b) { if (!e.target.closest('#tete')) fermePlan(); return; }
  e.preventDefault();
  if ('entre' in b.dataset) { dit(); if (calme) va(1.1); else marche = { de: pos(), a: 1.14, t: performance.now(), d: 2800 }; }
  else if (b.dataset.ancre) { fermePlan(); marche = saut = null; $(b.dataset.ancre).scrollIntoView({ behavior: calme ? 'instant' : 'smooth' }); }
  else aller(+b.dataset.va);
});
for (const x of ['wheel', 'touchstart']) addEventListener(x, () => { marche = null; }, { passive: true });
addEventListener('keydown', e => { if (e.key === 'Escape') fermePlan(); });
$('menu').addEventListener('click', () => $('menu').setAttribute('aria-expanded', $('plan').classList.toggle('ouvert')));
addEventListener('scroll', () => $('tete').classList.toggle('plein2', scrollY > visite.offsetHeight - innerHeight * .4), { passive: true });
