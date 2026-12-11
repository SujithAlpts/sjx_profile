import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { adminViteProxy } from "./admin-vite-proxy.mjs";

export default defineConfig({
  build: {
    outDir: "dist/client",
  },
  optimizeDeps: {
    include: ["react", "react-dom/client"],
  },
  server: {
    host: "0.0.0.0",
    allowedHosts: ["terminal.local"],
    proxy: {
      "/api/v1": {
        target: "https://sjxtec.online",
        changeOrigin: true,
        secure: true,
      },
    },
    warmup: {
      clientFiles: ["./src/main.jsx"],
    },
  },
  plugins: [react(), adminViteProxy()],
});
