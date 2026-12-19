import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `npm run build` – build רגיל לתיקיית dist
// `npm run build:single` – קובץ HTML יחיד (dist-single/index.html) שאפשר לפתוח ישירות מהמחשב
const editionTitle = {
  name: 'edition-title',
  transformIndexHtml: (html: string) =>
    html.replace(/<title>.*<\/title>/, `<title>${'מסלול – מתכנן השנה'}</title>`),
};

export default defineConfig(({ mode }) => ({
  plugins: [react(), editionTitle, ...(mode === 'single' ? [viteSingleFile()] : [])],
  base: './',
  build: mode === 'single'
    ? { outDir: 'dist-single', assetsInlineLimit: 100_000_000 }
    : { outDir: 'dist' },
  test: { environment: 'node' },
}));
