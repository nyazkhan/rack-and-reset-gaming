import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import { fileURLToPath, URL } from "node:url";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.svg", "favicon-32.png", "apple-touch-icon.png", "robots.txt", "sitemap.xml"],
      manifest: {
        name: "Rack & Reset Gaming",
        short_name: "Rack & Reset",
        description:
          "Book snooker, pool, PlayStation and Bowlman kitchen in Sector 86, Faridabad.",
        start_url: "/",
        scope: "/",
        display: "standalone",
        background_color: "#0C271E",
        theme_color: "#0C271E",
        lang: "en-IN",
        icons: [
          { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any maskable" },
          { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any maskable" },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,png,svg,woff2}"],
        // /r/** is a Cloud Function, not a route in this app. Without it here
        // the service worker answers the navigation from cache with the SPA
        // shell, and the customer's bill link renders a blank React page.
        navigateFallbackDenylist: [/^\/__/, /^\/r\//],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\/.*/i,
            handler: "CacheFirst",
            options: {
              cacheName: "google-fonts",
              expiration: { maxEntries: 24, maxAgeSeconds: 60 * 60 * 24 * 365 },
            },
          },
        ],
      },
    }),
  ],
  build: {
    target: "es2020",
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          "firebase-app": ["firebase/app", "firebase/auth"],
          "firebase-db": ["firebase/firestore"],
          react: ["react", "react-dom", "react-router-dom"],
        },
      },
    },
  },
});
