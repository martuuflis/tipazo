import { defineConfig } from 'vite'

// Se publica en https://martuuflis.github.io/tipazo/, así que la ruta base es /tipazo/.
// Si se usa un dominio propio (public/CNAME), cambiar a '/'.
export default defineConfig({
  base: '/tipazo/',
})
