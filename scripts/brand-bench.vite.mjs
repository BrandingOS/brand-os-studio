/** Minimal Vite config for brand-bench: the app's own config builds the landing page on start. */
import { defineConfig } from 'vite';
import path from 'node:path';
export default defineConfig({ root: process.cwd(), resolve: { alias: { '@': path.resolve(process.cwd(), 'src') } }, publicDir: false, logLevel: 'error' });
