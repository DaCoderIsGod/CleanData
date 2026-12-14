import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  // const env = loadEnv(mode, process.cwd(), "");
  // const backendUrl = env.VITE_BACKEND_URL || process.env.VITE_BACKEND_URL;

  return {
    plugins: [react()],
    // ...(backendUrl
    //   ? {
    //       server: {
    //         proxy: {
    //           "/api": backendUrl,
    //         },
    //       },
    //     }
    //   : {}),
  };
});