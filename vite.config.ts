import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// La interfaz vive en cliente/ y se compila a dist/cliente, que el servidor sirve en producción.
export default defineConfig({
  root: "cliente",
  plugins: [react()],
  build: { outDir: "../dist/cliente", emptyOutDir: true },
  server: {
    port: 5173,
    // changeOrigin: false conserva el Host del navegador, para que el control de origen (RT-10) funcione igual que en producción.
    // API_PUERTO permite apuntar a otra API local (p. ej. una copia de verificación); por defecto 3000.
    proxy: { "/api": { target: `http://localhost:${process.env.API_PUERTO ?? 3000}`, changeOrigin: false } },
  },
});
