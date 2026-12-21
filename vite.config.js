import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import devtools from '@vitejs/devtools-vite'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    devtools({
      apply: 'serve',
      embeddedVisibility: 'passive',
    }),
  ],
})
