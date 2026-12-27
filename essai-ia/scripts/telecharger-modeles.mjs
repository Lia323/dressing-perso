// Télécharge les modèles d'IA AU MOMENT DE LA CONSTRUCTION (pas sur le téléphone).
// Ils sont ensuite servis par l'appli elle-même : le téléphone ne contacte jamais Hugging Face.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
const FICHIERS = {
  'Xenova/segformer_b2_clothes': ['config.json', 'preprocessor_config.json', 'onnx/model_quantized.onnx'],
  'Xenova/modnet': ['config.json', 'preprocessor_config.json', 'onnx/model_quantized.onnx'],
  'Marqo/marqo-fashionSigLIP': ['onnx/vision_model_int8.onnx'],
  'Xenova/mobileclip_s0': ['config.json', 'preprocessor_config.json', 'onnx/vision_model_quantized.onnx'],
};
for (const [modele, fichiers] of Object.entries(FICHIERS)) for (const f of fichiers) {
  const cible = `public/modeles/${modele}/${f}`;
  if (existsSync(cible)) continue;
  const r = await fetch(`https://huggingface.co/${modele}/resolve/main/${f}`);
  if (!r.ok) throw new Error(`${modele}/${f} : ${r.status}`);
  mkdirSync(dirname(cible), { recursive: true });
  writeFileSync(cible, Buffer.from(await r.arrayBuffer()));
  console.log('téléchargé', cible);
}
