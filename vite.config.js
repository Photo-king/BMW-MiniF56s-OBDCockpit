import { defineConfig } from 'vite'
import { fileURLToPath } from 'node:url'

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        studio: fileURLToPath(new URL('./index.html', import.meta.url)),
        cockpit: fileURLToPath(new URL('./cockpit.html', import.meta.url))
      }
    }
  }
})
