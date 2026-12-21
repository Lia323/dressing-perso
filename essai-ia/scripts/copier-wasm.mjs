// Copie le moteur d'IA (WebAssembly) dans public/ pour qu'il soit servi par l'appli elle-même (aucun site externe).
import { cpSync, mkdirSync, readdirSync } from 'node:fs';
mkdirSync('public/ort', { recursive: true });
const src = 'node_modules/onnxruntime-web/dist';
for (const f of readdirSync(src)) if (/^ort-wasm-simd-threaded\.asyncify\.(mjs|wasm)$/.test(f)) cpSync(`${src}/${f}`, `public/ort/${f}`);
console.log('moteur IA copié');
