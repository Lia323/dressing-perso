// Même rôle que calculer-textes.mjs, pour l'IA spécialisée mode (Marqo fashionSigLIP).
// Usage : node outils-ia/calculer-textes-mode.mjs   (depuis dressing-perso/)
import { env, AutoTokenizer } from '../essai-ia/node_modules/@huggingface/transformers/dist/transformers.node.mjs';
import * as ort from '../essai-ia/node_modules/onnxruntime-node/dist/index.js';
import { readFileSync, writeFileSync } from 'node:fs';

env.allowRemoteModels = false;
env.localModelPath = new URL('./modeles/', import.meta.url).pathname;
const id = 'Marqo/marqo-fashionSigLIP';
const tok = await AutoTokenizer.from_pretrained(id);
const session = await ort.InferenceSession.create(new URL(`./modeles/${id}/onnx/text_model_quantized.onnx`, import.meta.url).pathname);
const voc = JSON.parse(readFileSync('essai-ia/src/vocabulaire.json', 'utf8'));

async function vecteurs(phrases) {
  const res = [];
  for (const p of phrases) {
    const ids = tok(p.toLowerCase(), { padding: 'max_length', max_length: 64, truncation: true }).input_ids;
    const t = new ort.Tensor('int64', BigInt64Array.from(Array.from(ids.data, (x) => BigInt(x))), [1, 64]);
    const out = await session.run({ input_ids: t });
    const v = Array.from(out.text_embeds.data); const n = Math.hypot(...v);
    res.push(v.map((x) => +(x / n).toFixed(5)));
  }
  return res;
}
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
writeFileSync('essai-ia/src/vecteurs-textes-mode.json', JSON.stringify(sortie));
console.log('ok', sortie.styles.length, 'styles, dim', sortie.styles[0].length);
