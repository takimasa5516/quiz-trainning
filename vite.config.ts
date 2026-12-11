import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  // GitHub Pages サブパス配下（https://<user>.github.io/<repo>/）でもそのまま動作するよう相対パスを指定
  base: './',
  plugins: [react()],
})
