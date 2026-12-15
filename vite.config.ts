import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig({
  plugins: [react(), viteSingleFile()],
  build: {
    // Отключаем code-splitting, чтобы всё попало в один бандл
    cssCodeSplit: false,
    // Инлайним все ассеты (картинки, шрифты), чтобы не было внешних файлов
    assetsInlineLimit: 100_000_000,
  },
});