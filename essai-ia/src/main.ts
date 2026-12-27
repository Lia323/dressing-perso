import './style.css';
import { env, pipeline, RawImage, AutoImageProcessor, CLIPVisionModelWithProjection, type ImageSegmentationPipeline, type BackgroundRemovalPipeline } from '@huggingface/transformers';
import { nommer, rgbVersLab, distance, rgbVersHex, type Lab } from './noms-couleurs';
import voc from './vocabulaire.json';
import { accorderCouleur, accorderMotif, type Genre } from './accords';
import vecteursStandard from './vecteurs-textes.json';
import vecteursMode from './vecteurs-textes-mode.json';
import * as ort from 'onnxruntime-web/webgpu'; // même moteur que l'outil d'IA (un seul moteur chargé)

// --- Réglages : tout est servi par l'appli elle-même, jamais par internet ---
const BASE = import.meta.env.BASE_URL;
env.allowRemoteModels = false;
env.allowLocalModels = true;
env.localModelPath = `${BASE}modeles/`;
env.useBrowserCache = false; // le service worker s'en chargera dans la vraie appli
const wasm = env.backends.onnx.wasm!;
wasm.wasmPaths = new URL(`${BASE}ort/`, location.href).href;
wasm.numThreads = 1; // plus fiable sur iPhone
ort.env.wasm.wasmPaths = wasm.wasmPaths; ort.env.wasm.numThreads = 1;

// Deux IA « image ↔ mots » à comparer : Standard (MobileCLIP, 12 Mo) et Mode (Marqo fashionSigLIP, 90 Mo, chargée à la demande).
type Vecteurs = { styles: number[][]; types: Record<string, number[][]>; motifs: number[][] };
let iaChoisie: 'standard' | 'mode' = 'standard';
let sessionMode: ort.InferenceSession | null = null;
const vecteursActifs = (): Vecteurs => (iaChoisie === 'mode' ? vecteursMode : vecteursStandard) as Vecteurs;

// Étiquettes du modèle de vêtements
const NOMS_LABELS: Record<string, number> = { Background: 0, Hat: 1, Hair: 2, Sunglasses: 3, 'Upper-clothes': 4, Skirt: 5, Pants: 6, Dress: 7, Belt: 8,
  'Left-shoe': 9, 'Right-shoe': 10, Face: 11, 'Left-leg': 12, 'Right-leg': 13, 'Left-arm': 14, 'Right-arm': 15, Bag: 16, Scarf: 17 };
const VETEMENTS = [1, 3, 4, 5, 6, 7, 8, 9, 10, 16, 17];
// Pièces : chaussure gauche + droite = une seule pièce
// min = surface minimale, en part de la silhouette ; morceaux = nombre de blocs gardés (2 pour les chaussures)
const PIECES: { label: number; inclut: number[]; min: number; morceaux: number }[] = [
  { label: 4, inclut: [4], min: 0.05, morceaux: 1 }, { label: 7, inclut: [7], min: 0.06, morceaux: 1 }, { label: 5, inclut: [5], min: 0.04, morceaux: 1 },
  { label: 6, inclut: [6], min: 0.04, morceaux: 2 }, { label: 9, inclut: [9, 10], min: 0.008, morceaux: 2 }, { label: 16, inclut: [16], min: 0.015, morceaux: 1 },
  { label: 17, inclut: [17], min: 0.012, morceaux: 1 }, { label: 1, inclut: [1], min: 0.01, morceaux: 1 }, { label: 8, inclut: [8], min: 0.004, morceaux: 1 },
  { label: 3, inclut: [3], min: 0.003, morceaux: 1 },
];
const BAS_DU_CORPS = [9, 10, 12, 13]; // chaussures et jambes : gardés même si l'IA de détourage les oublie
const TAILLE_ANALYSE = 768;
const FOND_CARTE = '#f4f4f3';
const SEUIL_MOTIF = 0.02, SEUIL_MATIERE = 0.04; // à régler avec de vraies photos (mode ?debug)
const DEBUG = new URLSearchParams(location.search).has('debug');

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const statut = $('statut');
const temps: [string, number][] = [];
const chrono = async <T>(etiquette: string, f: () => Promise<T> | T): Promise<T> => {
  const t0 = performance.now(); const r = await f(); temps.push([etiquette, performance.now() - t0]); return r;
};

let segmenteur: ImageSegmentationPipeline;
let detoureur: BackgroundRemovalPipeline;
let processeur: Awaited<ReturnType<typeof AutoImageProcessor.from_pretrained>>;
let vision: Awaited<ReturnType<typeof CLIPVisionModelWithProjection.from_pretrained>>;
let moteur = '';

async function preparer() {
  const essayer = async (device: 'webgpu' | 'wasm') => {
    segmenteur = await pipeline('image-segmentation', 'Xenova/segformer_b2_clothes', { dtype: 'q8', device }) as ImageSegmentationPipeline;
    detoureur = await pipeline('background-removal', 'Xenova/modnet', { dtype: 'q8', device }) as BackgroundRemovalPipeline;
    processeur = await AutoImageProcessor.from_pretrained('Xenova/mobileclip_s0');
    vision = await CLIPVisionModelWithProjection.from_pretrained('Xenova/mobileclip_s0', { dtype: 'q8', device });
    moteur = device === 'webgpu' ? 'carte graphique (WebGPU)' : 'processeur (WASM)';
  };
  // WebGPU = plus rapide, mais le modèle quantifié y est parfois mal pris en charge : on reste sur WASM par défaut.
  const veutGpu = new URLSearchParams(location.search).has('gpu') && 'gpu' in navigator;
  if (veutGpu) { try { await essayer('webgpu'); return; } catch (e) { console.warn('WebGPU indisponible', e); } }
  await essayer('wasm');
}

// Lit la photo, la remet à l'endroit et la réduit. Redessiner l'image enlève toutes ses métadonnées (GPS, appareil…).
// Si la photo est déjà détourée (iPhone : « Copier le sujet »), on garde sa transparence et on pose un fond gris pour l'analyse.
async function charger(fichier: File): Promise<{ c: HTMLCanvasElement; alphaOrigine: Uint8Array | null }> {
  const img = await createImageBitmap(fichier, { imageOrientation: 'from-image' });
  const k = Math.min(1, TAILLE_ANALYSE / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, c.width, c.height);
  img.close();
  const d = ctx.getImageData(0, 0, c.width, c.height).data;
  const alpha = new Uint8Array(c.width * c.height);
  let transparents = 0;
  for (let i = 0; i < alpha.length; i++) { alpha[i] = d[i * 4 + 3]; if (alpha[i] < 20) transparents++; }
  if (transparents / alpha.length < 0.03) return { c, alphaOrigine: null };
  ctx.globalCompositeOperation = 'destination-over'; ctx.fillStyle = '#e8e8e8'; ctx.fillRect(0, 0, c.width, c.height);
  return { c, alphaOrigine: alpha };
}

// Pour chaque pixel : son étiquette (fond, haut, jupe…).
async function segmenterZone(c: HTMLCanvasElement, y0: number, h: number): Promise<Uint8Array> {
  const z = document.createElement('canvas'); z.width = c.width; z.height = h;
  z.getContext('2d')!.drawImage(c, 0, y0, c.width, h, 0, 0, c.width, h);
  const res = await segmenteur(RawImage.fromCanvas(z));
  const cats = new Uint8Array(z.width * h);
  for (const { label, mask } of res) {
    const id = NOMS_LABELS[label ?? ''];
    if (!id) continue;
    if (mask.width !== z.width || mask.height !== h) throw new Error('taille de masque inattendue');
    const d = mask.data, ch = mask.channels;
    for (let i = 0; i < cats.length; i++) if (d[i * ch] > 127) cats[i] = id;
  }
  return cats;
}
// 1er passage sur toute la photo, puis, si elle est en hauteur, 2e passage plus précis sur le bas (jambes, pieds).
async function segmenter(c: HTMLCanvasElement): Promise<Uint8Array> {
  const W = c.width, H = c.height;
  const cats = await segmenterZone(c, 0, H);
  if (H < W * 1.25) return cats;
  const h = Math.min(H, Math.round(W * 1.1)), y0 = H - h;
  const bas = await segmenterZone(c, y0, h);
  const fondu = Math.round(h * 0.2); // dans le haut de la zone, on garde le 1er passage sauf s'il n'a rien vu
  for (let y = 0; y < h; y++) for (let x = 0; x < W; x++) {
    const i = (y0 + y) * W + x, j = y * W + x;
    if (y >= fondu || cats[i] === 0) cats[i] = bas[j];
  }
  return cats;
}

// Silhouette : l'IA de détourage (bords fins, cheveux) + les pieds et jambes vus par l'IA des vêtements.
async function silhouette(c: HTMLCanvasElement, cats: Uint8Array, alphaOrigine: Uint8Array | null): Promise<Uint8Array> {
  if (alphaOrigine) { for (let i = 0; i < cats.length; i++) if (alphaOrigine[i] < 20) cats[i] = 0; return alphaOrigine; }
  const sortie = await detoureur(RawImage.fromCanvas(c));
  const res = Array.isArray(sortie) ? sortie[0] : sortie;
  const a = new Uint8Array(cats.length);
  const img = res.width === c.width && res.height === c.height ? res : await res.resize(c.width, c.height);
  const ch = img.channels;
  for (let i = 0; i < a.length; i++) a[i] = img.data[i * ch + (ch === 4 ? 3 : 0)];
  // Sécurité : si l'IA de détourage voit beaucoup moins de silhouette que l'IA des vêtements, elle s'est trompée → on prend l'autre.
  let vuDetourage = 0, vuVetements = 0;
  for (let i = 0; i < a.length; i++) { if (a[i] > 127) vuDetourage++; if (cats[i] !== 0) vuVetements++; }
  const secours = vuDetourage < vuVetements * 0.4;
  if (DEBUG) console.log('détourage', { vuDetourage, vuVetements, secours });
  for (let i = 0; i < a.length; i++) {
    if (secours) a[i] = cats[i] !== 0 ? 255 : 0;
    else if (BAS_DU_CORPS.includes(cats[i])) a[i] = Math.max(a[i], 230);
  }
  for (let i = 0; i < a.length; i++) if (a[i] < 60) cats[i] = 0; // l'IA des vêtements ne garde rien hors de la silhouette
  return a;
}

// Découpe les pixels choisis (fond transparent) et recadre au plus juste, avec une petite marge.
function decouper(c: HTMLCanvasElement, alpha: Uint8Array): HTMLCanvasElement | null {
  const im = c.getContext('2d')!.getImageData(0, 0, c.width, c.height);
  let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
  for (let i = 0; i < alpha.length; i++) {
    im.data[i * 4 + 3] = alpha[i];
    if (alpha[i] < 60) continue;
    const x = i % c.width, y = (i / c.width) | 0;
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  if (x1 < 0) return null;
  const m = 4;
  x0 = Math.max(0, x0 - m); y0 = Math.max(0, y0 - m); x1 = Math.min(c.width - 1, x1 + m); y1 = Math.min(c.height - 1, y1 + m);
  const s = document.createElement('canvas');
  s.width = x1 - x0 + 1; s.height = y1 - y0 + 1;
  s.getContext('2d')!.putImageData(im, -x0, -y0);
  return s;
}

// Pose une découpe au centre d'un carré de couleur unie (le modèle image↔mots attend une image carrée).
function carre(decoupe: HTMLCanvasElement, fond: string, taille = 256): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = c.height = taille;
  const x = c.getContext('2d')!; x.fillStyle = fond; x.fillRect(0, 0, taille, taille);
  const k = (taille * 0.9) / Math.max(decoupe.width, decoupe.height);
  const w = decoupe.width * k, h = decoupe.height * k;
  x.drawImage(decoupe, (taille - w) / 2, (taille - h) / 2, w, h);
  return c;
}

async function vecteurImage(c: HTMLCanvasElement): Promise<Float32Array> {
  let v: Float32Array;
  if (iaChoisie === 'mode') {
    // Préparation propre à SigLIP : image 224 × 224, valeurs ramenées entre -1 et 1.
    const t = document.createElement('canvas'); t.width = t.height = 224;
    t.getContext('2d')!.drawImage(c, 0, 0, 224, 224);
    const d = t.getContext('2d')!.getImageData(0, 0, 224, 224).data;
    const x = new Float32Array(3 * 224 * 224);
    for (let i = 0; i < 224 * 224; i++) for (let k = 0; k < 3; k++) x[k * 224 * 224 + i] = d[i * 4 + k] / 127.5 - 1;
    const out = await sessionMode!.run({ pixel_values: new ort.Tensor('float32', x, [1, 3, 224, 224]) });
    v = out.image_embeds.data as Float32Array;
  } else {
    const entrees = await processeur(RawImage.fromCanvas(c));
    const { image_embeds } = await vision(entrees);
    v = image_embeds.data as Float32Array;
  }
  const n = Math.hypot(...v);
  return v.map((x) => x / n);
}
const scalaire = (a: Float32Array, b: number[]) => { let s = 0; for (let i = 0; i < b.length; i++) s += a[i] * b[i]; return s; };
const meilleur = (v: Float32Array, liste: number[][]) => {
  const sc = liste.map((t) => scalaire(v, t)); const tri = sc.map((s, i) => [s, i]).sort((a, b) => b[0] - a[0]);
  return { i: tri[0][1], ecart: tri[0][0] - (tri[1]?.[0] ?? -1) };
};

// Teintes dominantes (k-moyennes dans l'espace Lab, sur un échantillon de pixels).
type Teinte = { rgb: [number, number, number]; part: number };
function teintes(c: HTMLCanvasElement, cats: Uint8Array, garder: (cat: number) => boolean, nb = 3, alpha?: Uint8Array): Teinte[] {
  const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
  const px: [number, number, number][] = [];
  const ok = (i: number) => garder(cats[i]) && (!alpha || alpha[i] > 220);
  let total = 0; for (let i = 0; i < cats.length; i++) if (ok(i)) total++;
  const pas = Math.max(1, Math.floor(total / 15000));
  let k = 0;
  for (let i = 0; i < cats.length; i++) if (ok(i) && k++ % pas === 0) px.push([d[i * 4], d[i * 4 + 1], d[i * 4 + 2]]);
  if (!px.length) return [];
  const labs = px.map((p) => rgbVersLab(...p));
  const K = Math.min(6, labs.length);
  let centres: Lab[] = Array.from({ length: K }, (_, i) => labs[Math.floor((i + 0.5) * labs.length / K)]);
  const groupe = new Int32Array(labs.length);
  for (let it = 0; it < 10; it++) {
    labs.forEach((l, i) => { let b = 0, dm = Infinity; centres.forEach((ce, j) => { const x = distance(l, ce); if (x < dm) { dm = x; b = j; } }); groupe[i] = b; });
    centres = centres.map((ce, j) => {
      let n = 0; const s: Lab = [0, 0, 0];
      labs.forEach((l, i) => { if (groupe[i] === j) { n++; s[0] += l[0]; s[1] += l[1]; s[2] += l[2]; } });
      return n ? [s[0] / n, s[1] / n, s[2] / n] : ce;
    });
  }
  // Couleur de chaque groupe = moyenne de sa moitié la plus claire : les plis et les ombres assombrissent moins le résultat.
  const groupes = centres.map((_, j) => {
    const membres = px.map((p, i) => ({ p, L: labs[i][0], g: groupe[i] })).filter((m) => m.g === j).sort((a, b) => b.L - a.L);
    const clairs = membres.slice(0, Math.max(1, Math.ceil(membres.length / 2)));
    const s = [0, 0, 0]; clairs.forEach(({ p }) => { s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; });
    return { rgb: s.map((v) => v / Math.max(1, clairs.length)) as [number, number, number], part: membres.length / px.length, lab: centres[j] };
  }).filter((g) => g.part > 0).sort((a, b) => b.part - a.part);
  const fusion: typeof groupes = [];
  for (const g of groupes) { const p = fusion.find((f) => distance(f.lab, g.lab) < 10); if (p) p.part += g.part; else fusion.push(g); }
  return fusion.sort((a, b) => b.part - a.part).slice(0, nb).map(({ rgb, part }) => ({ rgb, part }));
}

type Piece = { image: HTMLCanvasElement; categorie: string; description: string; certitude: number };
// Garde les plus gros blocs d'une pièce et efface les petits bouts isolés (souvent des erreurs).
function nettoyer(masque: Uint8Array, W: number, H: number, morceaux: number): number {
  const lab = new Int32Array(masque.length); const tailles: number[] = [0];
  const pile: number[] = [];
  for (let i = 0; i < masque.length; i++) {
    if (!masque[i] || lab[i]) continue;
    const id = tailles.length; let n = 0; lab[i] = id; pile.push(i);
    while (pile.length) {
      const k = pile.pop()!; n++; const x = k % W, y = (k / W) | 0;
      if (x > 0 && masque[k - 1] && !lab[k - 1]) { lab[k - 1] = id; pile.push(k - 1); }
      if (x < W - 1 && masque[k + 1] && !lab[k + 1]) { lab[k + 1] = id; pile.push(k + 1); }
      if (y > 0 && masque[k - W] && !lab[k - W]) { lab[k - W] = id; pile.push(k - W); }
      if (y < H - 1 && masque[k + W] && !lab[k + W]) { lab[k + W] = id; pile.push(k + W); }
    }
    tailles.push(n);
  }
  const ordre = tailles.map((t, i) => [t, i]).slice(1).sort((a, b) => b[0] - a[0]);
  const plusGros = ordre[0]?.[0] ?? 0;
  const gardes = new Set(ordre.slice(0, morceaux).filter(([t]) => t >= plusGros * 0.25).map(([, i]) => i));
  let total = 0;
  for (let i = 0; i < masque.length; i++) { if (masque[i] && !gardes.has(lab[i])) masque[i] = 0; total += masque[i] ? 1 : 0; }
  return total;
}

async function detecterPieces(c: HTMLCanvasElement, cats: Uint8Array, alpha: Uint8Array): Promise<Piece[]> {
  const W = c.width, H = c.height;
  const personne = alpha.reduce((n, a) => n + (a > 127 ? 1 : 0), 0) || 1;
  const masques = new Map<number, { m: Uint8Array; n: number }>();
  for (const p of PIECES) {
    const m = new Uint8Array(cats.length);
    for (let i = 0; i < m.length; i++) if (p.inclut.includes(cats[i]) && alpha[i] > 127) m[i] = 1;
    const n = nettoyer(m, W, H, p.morceaux);
    if (n / personne >= p.min) masques.set(p.label, { m, n });
  }
  // Conflits fréquents : robe ↔ jupe/pantalon, jupe ↔ pantalon. On garde le plus évident.
  const aire = (l: number) => masques.get(l)?.n ?? 0;
  const bas = aire(5) + aire(6);
  if (aire(7) && bas) { if (aire(7) > bas * 1.5) { masques.delete(5); masques.delete(6); } else if (bas > aire(7)) masques.delete(7); }
  if (aire(5) && aire(6)) masques.delete(aire(5) >= aire(6) ? 6 : 5);

  const pieces: Piece[] = [];
  for (const p of PIECES) {
    const mm = masques.get(p.label);
    if (!mm) continue;
    const garder = (v: number) => p.inclut.includes(v);
    const a = new Uint8Array(alpha.length); for (let i = 0; i < a.length; i++) a[i] = mm.m[i] ? alpha[i] : 0;
    const image = decouper(c, a);
    if (!image) continue;
    const v = await vecteurImage(carre(image, FOND_CARTE));
    const types = (voc.types as Record<string, { fr: string; cat: string; g: string }[]>)[String(p.label)];
    const t = meilleur(v, (vecteursActifs().types as Record<string, number[][]>)[String(p.label)]);
    const type = types[t.i]; const g = type.g as Genre;
    // Motif seulement s'il bat nettement « uni » (indice 0) : mieux vaut ne rien dire que se tromper.
    const scMotifs = vecteursActifs().motifs.map((m) => scalaire(v, m));
    const couleurs = teintes(c, cats, (v) => garder(v), 3, a);
    const unie = (couleurs[0]?.part ?? 1) > 0.8; // une couleur couvre 80 % de la pièce : pas de dessin possible
    let im = 0; scMotifs.forEach((s, i) => {
      const dessin = !voc.motifs[i].fr.startsWith('en '); // carreaux, rayures… (≠ matières : jean, cuir, maille)
      if (i > 0 && !(dessin && unie) && s > scMotifs[im] + (dessin ? SEUIL_MOTIF : SEUIL_MATIERE)) im = i;
    });
    const mot = voc.motifs[im] as { fr: string; formes?: string[] };
    const motif = im > 0 && !type.fr.toLowerCase().includes(mot.fr.replace(/^en /, '')) ? accorderMotif(mot.fr, mot.formes, g) : '';
    const couleur = couleurs[0];
    const nomCouleur = couleur ? accorderCouleur(nommer(...couleur.rgb).nom, g) : '';
    if (DEBUG) console.table(voc.motifs.map((m, i) => ({ piece: type.fr, motif: m.fr || 'uni', score: scMotifs[i].toFixed(3) })));
    pieces.push({ image, categorie: type.cat, description: [type.fr, motif, nomCouleur].filter(Boolean).join(' '), certitude: t.ecart });
  }
  return pieces;
}

// Composition esthétique : ressemblance du look avec chaque style, transformée en parts.
// + indices tirés des pièces repérées (un jogging et des baskets pèsent vers streetwear/sporty, etc.)
async function composition(detoure: HTMLCanvasElement, pieces: Piece[]) {
  const v = await vecteurImage(carre(detoure, '#ffffff'));
  const sc = vecteursActifs().styles.map((t) => scalaire(v, t) * 100);
  const indices = voc.indices as Record<string, Record<string, number>>;
  for (const p of pieces) for (const [mot, poids] of Object.entries(indices)) {
    if (!p.description.toLowerCase().startsWith(mot.toLowerCase()) && !p.description.toLowerCase().includes(` ${mot.toLowerCase()}`)) continue;
    for (const [style, bonus] of Object.entries(poids)) { const i = voc.styles.findIndex((s) => s.fr === style); if (i >= 0) sc[i] += bonus; }
  }
  const max = Math.max(...sc);
  const ex = sc.map((s) => Math.exp(s - max));
  const somme = ex.reduce((a, b) => a + b, 0);
  const tri = ex.map((e, i) => ({ nom: voc.styles[i].fr, part: e / somme })).sort((a, b) => b.part - a.part).slice(0, 4);
  const s4 = tri.reduce((a, b) => a + b.part, 0);
  return tri.map((t) => ({ ...t, part: t.part / s4 }));
}

function afficher(detoure: HTMLCanvasElement, ts: Teinte[], styles: { nom: string; part: number }[], pieces: Piece[]) {
  $('date').textContent = new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
  $<HTMLImageElement>('detoure').src = detoure.toDataURL('image/png');

  const cercles = $('cercles'), noms = $('noms');
  cercles.replaceChildren(); noms.replaceChildren();
  const tailles = [100, 80, 64];
  let gauche = 0;
  ts.forEach((t, i) => {
    const s = document.createElement('span'); const hex = rgbVersHex(...t.rgb);
    Object.assign(s.style, { width: `${tailles[i]}px`, height: `${tailles[i]}px`, left: `${gauche}px`, background: hex, zIndex: String(3 - i) });
    gauche += tailles[i] * 0.5; cercles.append(s);
    const li = document.createElement('li'); const a = document.createElement('span'); const b = document.createElement('small');
    a.textContent = nommer(...t.rgb).nom; b.textContent = hex; li.append(a, b); noms.append(li);
  });

  const barre = $('barre'), legende = $('legende');
  barre.replaceChildren(); legende.replaceChildren();
  styles.forEach((s, i) => {
    const part = document.createElement('span'); part.style.flexGrow = String(s.part); part.className = `p${i}`; barre.append(part);
    const li = document.createElement('li'); li.textContent = s.nom; const pc = document.createElement('small'); pc.textContent = ` ${Math.round(s.part * 100)} %`;
    li.append(pc); legende.append(li);
  });

  $('pieces').replaceChildren(...pieces.map((p) => {
    const carte = document.createElement('article'); carte.className = 'carte';
    const fig = document.createElement('div'); fig.className = 'vignette';
    const img = document.createElement('img'); img.src = p.image.toDataURL('image/png'); img.alt = p.description; fig.append(img);
    const cat = document.createElement('p'); cat.className = 'cat'; cat.textContent = p.categorie;
    const desc = document.createElement('p'); desc.className = 'desc'; desc.textContent = p.description;
    carte.append(fig, cat, desc); return carte;
  }));
  $('aucune').hidden = pieces.length > 0;

  $('temps').replaceChildren(...[...temps.map(([e, ms]) => `${e} : ${(ms / 1000).toFixed(2)} s`), `Moteur : ${moteur}`]
    .map((t) => { const li = document.createElement('li'); li.textContent = t; return li; }));
  $('fiche').hidden = false;
}

let derniere: { c: HTMLCanvasElement; cats: Uint8Array; alpha: Uint8Array; detoure: HTMLCanvasElement; ts: Teinte[] } | null = null;

async function chargerIaMode() {
  if (sessionMode) return;
  statut.textContent = "Chargement de l'IA mode (90 Mo la première fois)…";
  const t0 = performance.now();
  sessionMode = await ort.InferenceSession.create(`${BASE}modeles/Marqo/marqo-fashionSigLIP/onnx/vision_model_int8.onnx`, { executionProviders: ['wasm'] });
  statut.textContent = `IA mode prête en ${((performance.now() - t0) / 1000).toFixed(1)} s.`;
}

// Refait seulement les étapes de l'IA 2 (pièces + styles) sur la même photo, avec l'IA choisie.
async function reanalyser() {
  if (!derniere) return;
  const { c, cats, alpha, detoure, ts } = derniere;
  temps.length = 0;
  const pieces = await chrono(`Pièces détectées (IA ${iaChoisie})`, () => detecterPieces(c, cats, alpha));
  const styles = await chrono(`Composition esthétique (IA ${iaChoisie})`, () => composition(detoure, pieces));
  afficher(detoure, ts, styles, pieces);
}

async function analyser(f: File) {
  temps.length = 0;
  const bouton = $<HTMLInputElement>('photo'); bouton.disabled = true;
  try {
    statut.textContent = 'Analyse en cours… (quelques secondes)';
    const { c, alphaOrigine } = await chrono('Lecture de la photo', () => charger(f));
    const cats = await chrono('Repérage des vêtements (IA 1)', () => segmenter(c));
    const alpha = await chrono('Détourage (IA 3)', () => silhouette(c, cats, alphaOrigine));
    const detoure = decouper(c, alpha);
    if (!detoure || alpha.reduce((n, a) => n + (a > 127 ? 1 : 0), 0) < alpha.length * 0.02) throw new Error('personne non trouvée');
    const ts = await chrono('Teintes', () => teintes(c, cats, (v) => VETEMENTS.includes(v), 3, alpha));
    derniere = { c, cats, alpha, detoure, ts };
    const pieces = await chrono(`Pièces détectées (IA ${iaChoisie})`, () => detecterPieces(c, cats, alpha));
    const styles = await chrono(`Composition esthétique (IA ${iaChoisie})`, () => composition(detoure, pieces));
    afficher(detoure, ts, styles, pieces);
    statut.textContent = '';
  } catch (e) {
    console.error(e);
    statut.textContent = e instanceof Error && e.message === 'personne non trouvée'
      ? "Je n'ai trouvé personne sur cette photo. Essaie une photo où l'on te voit en entier."
      : "Cette photo n'a pas pu être analysée. Essaie une autre photo.";
  } finally { bouton.disabled = false; bouton.value = ''; }
}

const t0 = performance.now();
preparer().then(() => {
  statut.textContent = `IA prête en ${((performance.now() - t0) / 1000).toFixed(1)} s. Choisis une photo.`;
  (window as unknown as { __pret: boolean }).__pret = true;
}).catch((e) => { console.error(e); statut.textContent = "L'IA n'a pas pu démarrer sur ce téléphone."; (window as unknown as { __erreur: string }).__erreur = String(e); });

$<HTMLInputElement>('photo').addEventListener('change', (e) => {
  const f = (e.target as HTMLInputElement).files?.[0];
  if (f) analyser(f);
});

// Interrupteur Standard / Mode
document.querySelectorAll<HTMLButtonElement>('#choix-ia button').forEach((b) => b.addEventListener('click', async () => {
  const choix = b.dataset.ia as 'standard' | 'mode';
  if (choix === iaChoisie) return;
  document.querySelectorAll<HTMLButtonElement>('#choix-ia button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  try {
    if (choix === 'mode') await chargerIaMode();
    iaChoisie = choix;
    await reanalyser();
    if (!derniere) statut.textContent = `IA ${choix === 'mode' ? 'mode' : 'standard'} choisie. Choisis une photo.`;
  } catch (e) {
    console.error(e); statut.textContent = "L'IA mode n'a pas pu démarrer sur ce téléphone.";
    (window as unknown as { __erreur: string }).__erreur = String(e);
  }
}));

