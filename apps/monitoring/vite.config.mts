import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      "/v1": {
        target: "http://localhost:8001",
        // target: "https://api.opsway.eu",
        changeOrigin: true,
      },
    },
  },
});
