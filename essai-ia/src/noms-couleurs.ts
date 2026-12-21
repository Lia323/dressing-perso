// Liste de noms de couleurs en français, pensée pour les vêtements.
// Chaque teinte calculée reçoit le nom le plus proche (distance perceptuelle).
// famille : sert aux filtres du dressing (« tous mes bleus »).
export type NomCouleur = { nom: string; hex: string; famille: Famille };
export type Famille =
  | 'Noirs' | 'Gris' | 'Blancs' | 'Beiges' | 'Bruns' | 'Rouges' | 'Bordeaux' | 'Roses'
  | 'Violets' | 'Bleus' | 'Marines' | 'Turquoises' | 'Verts' | 'Kakis' | 'Jaunes' | 'Orangés' | 'Métallisés';

const L = (famille: Famille, liste: [string, string][]): NomCouleur[] =>
  liste.map(([nom, hex]) => ({ nom, hex, famille }));

export const NOMS_COULEURS: NomCouleur[] = [
  ...L('Noirs', [['Noir', '#121212'], ['Encre', '#1B1D24'], ['Charbon', '#2A2A2A'], ['Réglisse', '#1F1A17'], ['Jais', '#0D0D0F']]),
  ...L('Gris', [['Anthracite', '#3A3D40'], ['Ardoise', '#5A6168'], ['Plomb', '#6E7175'], ['Gris', '#8E8E8E'], ['Souris', '#9C9A96'],
    ['Perle', '#C9C7C2'], ['Gris clair', '#BDBDBD'], ['Fumée', '#7A7672'], ['Taupe', '#6F625A'], ['Étain', '#8A8D8F'], ['Galet', '#A8A29A']]),
  ...L('Blancs', [['Blanc', '#F7F7F5'], ['Neige', '#FBFBFB'], ['Écru', '#EFE8D8'], ['Ivoire', '#F4EEDC'], ['Crème', '#F1E6CC'],
    ['Coquille', '#EDE3D6'], ['Lin', '#E6DCCB'], ['Albâtre', '#EDEAE3']]),
  ...L('Beiges', [['Beige', '#D8C3A5'], ['Sable', '#CDB79A'], ['Grège', '#B8AA98'], ['Avoine', '#D9CBB0'], ['Mastic', '#BFAE92'],
    ['Nude', '#D9B9A0'], ['Biscuit', '#D6B98C'], ['Chanvre', '#C2AD86'], ['Champagne', '#E8D7B5']]),
  ...L('Bruns', [['Camel', '#B5814A'], ['Cognac', '#9A5A2C'], ['Caramel', '#AF6E35'], ['Noisette', '#8E6640'], ['Marron', '#6B4428'],
    ['Chocolat', '#4A2C1E'], ['Café', '#3A2820'], ['Expresso', '#2E1F18'], ['Châtaigne', '#5B3424'], ['Tabac', '#7A5233'],
    ['Cannelle', '#9C5B34'], ['Rouille', '#A14A26'], ['Terre cuite', '#B5583A'], ['Fauve', '#A87B4F'], ['Moka', '#5C4033'],
    ['Brique', '#6E1E2C']]),
  ...L('Rouges', [['Rouge', '#C0272D'], ['Vermillon', '#D8352A'], ['Écarlate', '#B71C1C'], ['Coquelicot', '#E0332C'],
    ['Cerise', '#962E33'], ['Carmin', '#A3172E'], ['Grenat', '#7B1E2B'], ['Rubis', '#9B111E'], ['Tomate', '#D2452F'], ['Sang', '#7E0F12']]),
  ...L('Bordeaux', [['Bordeaux', '#5E1A26'], ['Lie-de-vin', '#5A2030'], ['Aubergine', '#3E1F33'], ['Prune', '#5B2A43'],
    ['Cassis', '#4A1E37'], ['Griotte', '#6D1A2C'], ['Acajou', '#5A2A22']]),
  ...L('Roses', [['Rose', '#E58FA6'], ['Rose poudré', '#E7C1BE'], ['Vieux rose', '#C08A8B'], ['Fuchsia', '#C71F7A'],
    ['Framboise', '#B8255F'], ['Rose bonbon', '#F5A3C7'], ['Pêche', '#F3BFA0'], ['Saumon', '#EE9A86'], ['Blush', '#E3B3A6'],
    ['Pivoine', '#D2557F'], ['Dragée', '#F2D3D8'], ['Bois de rose', '#A86B6B'], ['Magenta', '#B0127A']]),
  ...L('Violets', [['Violet', '#5E3A8C'], ['Lilas', '#B8A2CF'], ['Lavande', '#A99BD1'], ['Parme', '#C3A6C9'], ['Mauve', '#9C7A9F'],
    ['Améthyste', '#7D5BA6'], ['Orchidée', '#B06FAE'], ['Glycine', '#9E8BC2'], ['Pourpre', '#6A1B4D'], ['Indigo violet', '#3D2C6B']]),
  ...L('Bleus', [['Bleu', '#2F5FB3'], ['Bleu roi', '#2445A8'], ['Bleu électrique', '#1F4FE0'], ['Cobalt', '#0047AB'],
    ['Bleu ciel', '#9CC6E8'], ['Azur', '#4C8FD6'], ['Bleuet', '#6489D6'], ['Bleu glacier', '#CFE3EF'], ['Bleu gris', '#7A8FA6'],
    ['Denim', '#4A6A8E'], ['Jean brut', '#2F4560'], ['Jean délavé', '#8AA4BF'], ['Céruléen', '#2A7AB8'], ['Pervenche', '#8C9BD6'],
    ['Acier', '#4F6D8A']]),
  ...L('Marines', [['Marine', '#1E2A44'], ['Bleu nuit', '#18213A'], ['Minuit', '#121A2E'], ['Indigo', '#26315E'], ['Outremer', '#283F8C'],
    ['Pétrole', '#1F4A55']]),
  ...L('Turquoises', [['Turquoise', '#2BB5B0'], ['Lagon', '#1E9FA8'], ['Canard', '#14707A'], ['Sarcelle', '#1F6E6E'],
    ['Aqua', '#7FD3D1'], ['Céladon', '#A8D5C2'], ['Menthe', '#9ED9BF'], ['Émeraude', '#1D8A5E']]),
  ...L('Verts', [['Vert', '#3E8E4A'], ['Vert sapin', '#1F4A33'], ['Vert bouteille', '#1C3D2C'], ['Vert anglais', '#21452F'],
    ['Sauge', '#9CAF94'], ['Vert d\'eau', '#B7D8C4'], ['Pistache', '#B4C98A'], ['Anis', '#C2D86A'], ['Pomme', '#7DBB4E'],
    ['Amande', '#C9D9B0'], ['Jade', '#4F9A7A'], ['Eucalyptus', '#7E9C8A'], ['Mousse', '#6F7D3E'], ['Lichen', '#8B9A73']]),
  ...L('Kakis', [['Kaki', '#6B6A3E'], ['Olive', '#5E5B2B'], ['Treillis', '#4E5233'], ['Bronze vert', '#55553A'], ['Lichen sombre', '#5A5E45']]),
  ...L('Jaunes', [['Jaune', '#F2C230'], ['Citron', '#F2E05A'], ['Moutarde', '#C99A2E'], ['Ocre', '#C2892F'], ['Safran', '#E8A825'],
    ['Miel', '#D49A3A'], ['Paille', '#E6D38A'], ['Vanille', '#F3E5AB'], ['Beurre', '#F2E2A0'], ['Curry', '#B88A1E']]),
  ...L('Orangés', [['Orange', '#E8772E'], ['Mandarine', '#F08A3A'], ['Abricot', '#F2A86B'], ['Corail', '#EE7F6A'], ['Potiron', '#D2691E'],
    ['Cuivre', '#B4673A'], ['Carotte', '#E06A2B'], ['Melon', '#F4B183']]),
  ...L('Métallisés', [['Doré', '#C9A548'], ['Argenté', '#B9BCC0'], ['Bronze', '#8C6A3F'], ['Or rose', '#C99A8C']]),
];

// --- Conversion sRGB → Lab (pour mesurer des différences « comme l'œil ») ---
export type Lab = [number, number, number];
const lin = (c: number) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
export function rgbVersLab(r: number, g: number, b: number): Lab {
  const R = lin(r), G = lin(g), B = lin(b);
  const x = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047;
  const y = R * 0.2126 + G * 0.7152 + B * 0.0722;
  const z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const fx = f(x), fy = f(y), fz = f(z);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}
export const hexVersRgb = (h: string): [number, number, number] =>
  [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export const rgbVersHex = (r: number, g: number, b: number) =>
  '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase();

// Distance CIE94 (meilleure que la distance simple pour les couleurs saturées).
export function distance(a: Lab, b: Lab): number {
  const dL = a[0] - b[0];
  const C1 = Math.hypot(a[1], a[2]), C2 = Math.hypot(b[1], b[2]);
  const dC = C1 - C2;
  const da = a[1] - b[1], db = a[2] - b[2];
  const dH = Math.sqrt(Math.max(0, da * da + db * db - dC * dC));
  return Math.sqrt(dL ** 2 + (dC / (1 + 0.045 * C1)) ** 2 + (dH / (1 + 0.015 * C1)) ** 2);
}

const LABS = NOMS_COULEURS.map((c) => rgbVersLab(...hexVersRgb(c.hex)));
export function nommer(r: number, g: number, b: number): NomCouleur {
  const lab = rgbVersLab(r, g, b);
  let meilleur = 0, d = Infinity;
  LABS.forEach((l, i) => { const x = distance(lab, l); if (x < d) { d = x; meilleur = i; } });
  return NOMS_COULEURS[meilleur];
}
