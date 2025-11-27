import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 5173,
  },
  plugins: [
    react(),
    mode === "development" && componentTagger()
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    // Optimisations de build
    target: 'es2015',
    minify: 'esbuild',
    cssCodeSplit: true,
    sourcemap: false,

    // Retirer tous console.* en production (optimisation taille + performance)
    // Note: Retire aussi error/warn. Pour logs production, utiliser service monitoring (Sentry, etc.)
    esbuildOptions: {
      drop: mode === 'production' ? ['console', 'debugger'] : [],
    },

    rollupOptions: {
      output: {
        manualChunks: {
          // Split vendor chunks pour meilleur caching
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          'ui-vendor': ['@radix-ui/react-dialog', '@radix-ui/react-select', '@radix-ui/react-tabs'],
          'query-vendor': ['@tanstack/react-query'],
          'chart-vendor': ['recharts'],
          'pdf-vendor': ['jspdf', 'html2canvas'],
        },
      },
    },

    // Chunk size warnings
    chunkSizeWarningLimit: 600,
  },
}));
