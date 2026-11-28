import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base './' — работает на GitHub Pages в любой подпапке репозитория
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 1600,
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
          r3f: ['@react-three/fiber', '@react-three/drei', '@react-three/postprocessing'],
          gsap: ['gsap', 'lenis'],
        },
      },
    },
  },
})
