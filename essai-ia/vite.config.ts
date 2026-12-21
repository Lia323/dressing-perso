import { defineConfig } from 'vite';
// appType 'mpa' : un fichier absent renvoie une vraie erreur 404 (comme sur l'hébergement), pas la page d'accueil.
export default defineConfig({ base: './', appType: 'mpa', build: { target: 'es2022', chunkSizeWarningLimit: 2000 } });
