import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { adminViteProxy } from "./admin-vite-proxy.mjs";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const localApiOrigin = env.VITE_LOCAL_API_ORIGIN || "http://127.0.0.1:4000";
  return {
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
          target: localApiOrigin,
          changeOrigin: true,
          secure: localApiOrigin.startsWith("https://"),
        },
      },
      warmup: {
        clientFiles: ["./src/main.jsx"],
      },
    },
    plugins: [react(), adminViteProxy()],
  };
});
