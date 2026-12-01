import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import postcss from "postcss";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    plugins: [tailwindcss(), postcss(), react()],
    define: {
      "process.env.FRONTEND": JSON.stringify(env.FRONTEND),
      "process.env.BACKEND": JSON.stringify(env.BACKEND),
      "process.env.CLIENT_ID": JSON.stringify(env.CLIENT_ID),
      "process.env.GOOGLE_CLIENT_ID": JSON.stringify(env.GOOGLE_CLIENT_ID || ""),
      "process.env.SUPABASE_URL": JSON.stringify(
        env.SUPABASE_URL || env.VITE_SUPABASE_URL || ""
      ),
      "process.env.SUPABASE_ANON_KEY": JSON.stringify(
        env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY || ""
      ),
    },
    server: {
      proxy: {
        "/api": {
          target: env.BACKEND || "http://localhost:5000",
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api/, ""),
        },
      },
    },
  };
});
