/* ==========================================================
   RÉGLAGES DU SITE : le seul fichier à modifier au quotidien
   ========================================================== */

/* Vos coordonnées. site : mettez votre vrai domaine quand vous l'aurez
   (exemple 'www.mon-domaine.ci'). Vide = la carte « Site web » est masquée. */
export const COORD = {
  whatsapp: '2250757774862',
  telephone: '+225 07 57 77 48 62',
  email: 'contact.hkservice@gmail.com',
  site: ''
};

/* Vos tarifs, en FCFA par personne et par jour. null = « Sur devis ».
   Exemple : photographe: 50000 */
export const TARIFS = {
  photographe: null, videaste: null, cm: null, journaliste: null, hotesse: null,
  animateur: null, technicien: null, eleveur: null, courtier: null
};

/* Le personnel proposé : [code, nom affiché, description] */
export const EQUIPE = [
  ['photographe', 'Photographe', 'Portraits, produits, reportages'],
  ['videaste', 'Vidéaste', 'Tournage et montage de vos films'],
  ['cm', 'Community manager', 'Vos pages et vos publications'],
  ['journaliste', 'Journaliste reporter', 'Interviews et couverture médiatique'],
  ['hotesse', 'Hôtesse d\'accueil', 'Accueil et orientation des invités'],
  ['animateur', 'Animateur', 'Maître de cérémonie, micro en main'],
  ['technicien', 'Technicien son et lumière', 'Installation et régie sur place'],
  ['eleveur', 'Éleveur', 'Conseil et livraison des animaux'],
  ['courtier', 'Chargé d\'intermédiation', 'Recherche et mise en relation']
];
