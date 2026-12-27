// Calcule À L'AVANCE (sur l'ordinateur) les vecteurs des mots : styles, types de pièces, motifs.
// Le téléphone n'a ainsi besoin que de la partie « image » du modèle (12 Mo au lieu de 53).
// Usage : node outils-ia/calculer-textes.mjs   (depuis dressing-perso/)
import { env, AutoTokenizer, CLIPTextModelWithProjection } from '../essai-ia/node_modules/@huggingface/transformers/dist/transformers.node.mjs';
import { readFileSync, writeFileSync } from 'node:fs';

env.allowRemoteModels = false;
env.localModelPath = new URL('./modeles/', import.meta.url).pathname;
const id = 'Xenova/mobileclip_s0';
const tok = await AutoTokenizer.from_pretrained(id);
const modele = await CLIPTextModelWithProjection.from_pretrained(id, { dtype: 'q8' });
const voc = JSON.parse(readFileSync('essai-ia/src/vocabulaire.json', 'utf8'));

async function vecteurs(phrases) {
  const ent = tok(phrases, { padding: 'max_length', truncation: true });
  const { text_embeds } = await modele(ent);
  const [n, d] = text_embeds.dims; const data = text_embeds.data;
  return Array.from({ length: n }, (_, i) => {
    const v = Array.from(data.slice(i * d, (i + 1) * d)); const norme = Math.hypot(...v);
    return v.map((x) => +(x / norme).toFixed(5));
  });
}
// Plusieurs formulations par style, moyennées : l'avis de l'IA dépend moins d'une tournure de phrase.
async function moyenne(textes, modeles) {
  const listes = []; for (const m of modeles) listes.push(await vecteurs(textes.map(m)));
  return textes.map((_, i) => { const v = listes[0][i].map((_, k) => listes.reduce((s, l) => s + l[i][k], 0)); const n = Math.hypot(...v); return v.map((x) => +(x / n).toFixed(5)); });
}
const sortie = {
  styles: await moyenne(voc.styles.map((s) => s.en), [
    (x) => `a full body photo of a person wearing a ${x}`,
    (x) => `a mirror selfie of a woman wearing a ${x}`,
    (x) => `a fashion photo of a ${x}`,
  ]),
  types: {},
  motifs: await vecteurs(voc.motifs.map((m) => `a photo of a garment with ${m.en}`)),
};
for (const [label, liste] of Object.entries(voc.types)) sortie.types[label] = await vecteurs(liste.map((t) => `a product photo of ${t.en}`));
writeFileSync('essai-ia/src/vecteurs-textes.json', JSON.stringify(sortie));
console.log('ok', sortie.styles.length, 'styles,', Object.keys(sortie.types).length, 'groupes de types,', sortie.motifs.length, 'motifs, dim', sortie.styles[0].length);
