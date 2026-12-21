import './style.css';
import { env, pipeline, RawImage, AutoImageProcessor, CLIPVisionModelWithProjection, type ImageSegmentationPipeline } from '@huggingface/transformers';
import { nommer, rgbVersLab, distance, rgbVersHex, type Lab } from './noms-couleurs';
import voc from './vocabulaire.json';
import { accorderCouleur, accorderMotif, type Genre } from './accords';
import vecteurs from './vecteurs-textes.json';

// --- Réglages : tout est servi par l'appli elle-même, jamais par internet ---
const BASE = import.meta.env.BASE_URL;
env.allowRemoteModels = false;
env.allowLocalModels = true;
env.localModelPath = `${BASE}modeles/`;
env.useBrowserCache = false; // le service worker s'en chargera dans la vraie appli
const wasm = env.backends.onnx.wasm!;
wasm.wasmPaths = new URL(`${BASE}ort/`, location.href).href;
wasm.numThreads = 1; // plus fiable sur iPhone

// Étiquettes du modèle de vêtements
const NOMS_LABELS: Record<string, number> = { Background: 0, Hat: 1, Hair: 2, Sunglasses: 3, 'Upper-clothes': 4, Skirt: 5, Pants: 6, Dress: 7, Belt: 8,
  'Left-shoe': 9, 'Right-shoe': 10, Face: 11, 'Left-leg': 12, 'Right-leg': 13, 'Left-arm': 14, 'Right-arm': 15, Bag: 16, Scarf: 17 };
const VETEMENTS = [1, 3, 4, 5, 6, 7, 8, 9, 10, 16, 17];
// Pièces : chaussure gauche + droite = une seule pièce
const PIECES: { label: number; inclut: number[]; min: number }[] = [
  { label: 4, inclut: [4], min: 0.01 }, { label: 7, inclut: [7], min: 0.01 }, { label: 5, inclut: [5], min: 0.008 },
  { label: 6, inclut: [6], min: 0.008 }, { label: 9, inclut: [9, 10], min: 0.002 }, { label: 16, inclut: [16], min: 0.003 },
  { label: 17, inclut: [17], min: 0.003 }, { label: 1, inclut: [1], min: 0.003 }, { label: 8, inclut: [8], min: 0.002 }, { label: 3, inclut: [3], min: 0.001 },
];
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
let processeur: Awaited<ReturnType<typeof AutoImageProcessor.from_pretrained>>;
let vision: Awaited<ReturnType<typeof CLIPVisionModelWithProjection.from_pretrained>>;
let moteur = '';

async function preparer() {
  const essayer = async (device: 'webgpu' | 'wasm') => {
    segmenteur = await pipeline('image-segmentation', 'Xenova/segformer_b2_clothes', { dtype: 'q8', device }) as ImageSegmentationPipeline;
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
async function charger(fichier: File): Promise<HTMLCanvasElement> {
  const img = await createImageBitmap(fichier, { imageOrientation: 'from-image' });
  const k = Math.min(1, TAILLE_ANALYSE / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
  img.close();
  return c;
}

// Pour chaque pixel : son étiquette (fond, haut, jupe…).
async function segmenter(c: HTMLCanvasElement): Promise<Uint8Array> {
  const res = await segmenteur(RawImage.fromCanvas(c));
  const cats = new Uint8Array(c.width * c.height);
  for (const { label, mask } of res) {
    const id = NOMS_LABELS[label ?? ''];
    if (!id) continue;
    if (mask.width !== c.width || mask.height !== c.height) throw new Error('taille de masque inattendue');
    const d = mask.data, ch = mask.channels;
    for (let i = 0; i < cats.length; i++) if (d[i * ch] > 127) cats[i] = id;
  }
  return cats;
}

// Découpe les pixels choisis (fond transparent) et recadre au plus juste, avec une petite marge.
function decouper(c: HTMLCanvasElement, cats: Uint8Array, garder: (cat: number) => boolean): HTMLCanvasElement | null {
  const im = c.getContext('2d')!.getImageData(0, 0, c.width, c.height);
  let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
  for (let i = 0; i < cats.length; i++) {
    if (!garder(cats[i])) { im.data[i * 4 + 3] = 0; continue; }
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
  const entrees = await processeur(RawImage.fromCanvas(c));
  const { image_embeds } = await vision(entrees);
  const v = image_embeds.data as Float32Array;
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
function teintes(c: HTMLCanvasElement, cats: Uint8Array, garder: (cat: number) => boolean, nb = 3): Teinte[] {
  const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
  const px: [number, number, number][] = [];
  const total = cats.reduce((n, v) => n + (garder(v) ? 1 : 0), 0);
  const pas = Math.max(1, Math.floor(total / 15000));
  let k = 0;
  for (let i = 0; i < cats.length; i++) if (garder(cats[i]) && k++ % pas === 0) px.push([d[i * 4], d[i * 4 + 1], d[i * 4 + 2]]);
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
  const groupes = centres.map((_, j) => {
    let n = 0; const s = [0, 0, 0];
    px.forEach((p, i) => { if (groupe[i] === j) { n++; s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; } });
    return { rgb: s.map((v) => v / Math.max(1, n)) as [number, number, number], part: n / px.length, lab: centres[j] };
  }).filter((g) => g.part > 0).sort((a, b) => b.part - a.part);
  const fusion: typeof groupes = [];
  for (const g of groupes) { const p = fusion.find((f) => distance(f.lab, g.lab) < 10); if (p) p.part += g.part; else fusion.push(g); }
  return fusion.sort((a, b) => b.part - a.part).slice(0, nb).map(({ rgb, part }) => ({ rgb, part }));
}

type Piece = { image: HTMLCanvasElement; categorie: string; description: string; certitude: number };
async function detecterPieces(c: HTMLCanvasElement, cats: Uint8Array): Promise<Piece[]> {
  const pieces: Piece[] = [];
  for (const p of PIECES) {
    const n = cats.reduce((s, v) => s + (p.inclut.includes(v) ? 1 : 0), 0);
    if (n / cats.length < p.min) continue;
    const garder = (v: number) => p.inclut.includes(v);
    const image = decouper(c, cats, garder);
    if (!image) continue;
    const v = await vecteurImage(carre(image, FOND_CARTE));
    const types = (voc.types as Record<string, { fr: string; cat: string; g: string }[]>)[String(p.label)];
    const t = meilleur(v, (vecteurs.types as Record<string, number[][]>)[String(p.label)]);
    const type = types[t.i]; const g = type.g as Genre;
    // Motif seulement s'il bat nettement « uni » (indice 0) : mieux vaut ne rien dire que se tromper.
    const scMotifs = vecteurs.motifs.map((m) => scalaire(v, m));
    const couleurs = teintes(c, cats, garder, 3);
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
async function composition(detoure: HTMLCanvasElement) {
  const v = await vecteurImage(carre(detoure, '#ffffff'));
  const sc = vecteurs.styles.map((t) => scalaire(v, t) * 100);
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

async function analyser(f: File) {
  temps.length = 0;
  const bouton = $<HTMLInputElement>('photo'); bouton.disabled = true;
  try {
    statut.textContent = 'Analyse en cours… (quelques secondes)';
    const c = await chrono('Lecture de la photo', () => charger(f));
    const cats = await chrono('Repérage des vêtements (IA 1)', () => segmenter(c));
    const detoure = decouper(c, cats, (v) => v !== 0);
    if (!detoure) throw new Error('personne non trouvée');
    const ts = await chrono('Teintes', () => teintes(c, cats, (v) => VETEMENTS.includes(v)));
    const styles = await chrono('Composition esthétique (IA 2)', () => composition(detoure));
    const pieces = await chrono('Pièces détectées (IA 2)', () => detecterPieces(c, cats));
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
