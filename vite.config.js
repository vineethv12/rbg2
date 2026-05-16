import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { "@": path.resolve(process.cwd(), "src") },
  },
  server: {
    port: 5000,
    proxy: {
      "/api": {
        target: "http://localhost",
        changeOrigin: true,
      },
      "/uploads": {
        target: "http://localhost",
        changeOrigin: true,
      },
    },
  },
});