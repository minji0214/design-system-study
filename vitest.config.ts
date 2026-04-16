import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  test: {
    css: true,
    environment: 'happy-dom',
    globals: true,
    passWithNoTests: true,
    watch: false,
  },
})
