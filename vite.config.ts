import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Le frontend (port 5173) appelle l'API (port 4000) via le proxy /api.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": "http://localhost:4000",
    },
  },
});
