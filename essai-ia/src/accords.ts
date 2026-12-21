// Accorde les adjectifs de couleur et de motif avec la pièce (« jupe rayée noire », « bottes noires »).
export type Genre = 'm' | 'f' | 'mp' | 'fp';
const idx = (g: Genre) => ({ m: 0, f: 1, mp: 2, fp: 3 })[g];
// Couleurs qui s'accordent comme des adjectifs. Les autres (cerise, café, bordeaux, kaki, « bleu ciel »…) restent invariables.
const VARIABLES: Record<string, [string, string, string, string]> = {
  noir: ['noir', 'noire', 'noirs', 'noires'], blanc: ['blanc', 'blanche', 'blancs', 'blanches'], gris: ['gris', 'grise', 'gris', 'grises'],
  vert: ['vert', 'verte', 'verts', 'vertes'], bleu: ['bleu', 'bleue', 'bleus', 'bleues'], violet: ['violet', 'violette', 'violets', 'violettes'],
  rose: ['rose', 'rose', 'roses', 'roses'], rouge: ['rouge', 'rouge', 'rouges', 'rouges'], jaune: ['jaune', 'jaune', 'jaunes', 'jaunes'],
  beige: ['beige', 'beige', 'beiges', 'beiges'], mauve: ['mauve', 'mauve', 'mauves', 'mauves'], fauve: ['fauve', 'fauve', 'fauves', 'fauves'],
  doré: ['doré', 'dorée', 'dorés', 'dorées'], argenté: ['argenté', 'argentée', 'argentés', 'argentées'], écru: ['écru', 'écrue', 'écrus', 'écrues'],
  pourpre: ['pourpre', 'pourpre', 'pourpres', 'pourpres'], écarlate: ['écarlate', 'écarlate', 'écarlates', 'écarlates'],
};
export const accorderCouleur = (nom: string, g: Genre) => { const n = nom.toLowerCase(); return VARIABLES[n]?.[idx(g)] ?? n; };
export const accorderMotif = (fr: string, formes: string[] | undefined, g: Genre) => (formes ? formes[idx(g)] : fr);
