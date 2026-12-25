import { defineConfig, PluginOption } from "vite";
import solidPlugin from "vite-plugin-solid";
import { VitePWA } from "vite-plugin-pwa";
import autoprefixer from "autoprefixer";
import postcssJitProps from "postcss-jit-props";
import OpenProps from "open-props";
import { resolve } from "path";
import { readdirSync, readFileSync } from "fs";
import path from "path";

const pkg = JSON.parse(
  readFileSync(resolve(import.meta.dirname, "./package.json"), "utf-8"),
);
const buildInfo = JSON.parse(
  readFileSync(resolve(import.meta.dirname, "./src/ytsongx/buildInfo.json"), "utf-8"),
);

export default defineConfig(({ command }) => ({
  base: process.env.VITE_BASE_PATH || "/",
  define: {
    Locales: readdirSync(resolve(import.meta.dirname, "./src/locales")).map(
      (file) => file.slice(0, 2),
    ),
    Build: JSON.stringify("v" + pkg.version),
    __APP_VERSION__: JSON.stringify(buildInfo.version || "1.0.0"),
    __APP_UPDATED__: JSON.stringify(buildInfo.updatedAt || new Date().toISOString()),
  },
  build: {
    target: "esnext",
  },
  server: {
    host: "0.0.0.0",
    port: 3000,
    allowedHosts: true,
  },
  resolve: {
    alias: {
      "@stores": path.resolve(import.meta.dirname, "./src/store.ts"),
      "@config": path.resolve(import.meta.dirname, "./src/config.ts"),
      "@modules": path.resolve(import.meta.dirname, "./src/modules"),
      "@utils": path.resolve(import.meta.dirname, "./src/utils.ts"),
      "@components": path.resolve(import.meta.dirname, "./src/components"),
      "@features": path.resolve(import.meta.dirname, "./src/features"),
    },
  },
  plugins: [
    solidPlugin(),
    apiMiddleware(command === "serve"),
    VitePWA({
      manifest: {
        short_name: "YTSongX",
        name: "YTSongX — Pure Audio. Every Beat of India.",
        description:
          "Pure Audio. Every Beat of India. Instant audio-only streaming for Trending, Hindi, Kannada, Telugu, Tamil, Punjabi, and Malayalam songs.",
        icons: [
          {
            src: "favicon.svg",
            type: "image/svg+xml",
            sizes: "any",
            purpose: "any",
          },
          {
            src: "logo192.png",
            type: "image/png",
            sizes: "192x192",
            purpose: "any",
          },
          {
            src: "logo512.png",
            type: "image/png",
            sizes: "512x512",
            purpose: "any maskable",
          },
        ],
        scope: "/",
        start_url: "/",
        display: "standalone",
        launch_handler: {
          client_mode: "focus-existing",
        },
        theme_color: "#f2f1f8",
        background_color: "#f2f1f8",
      },
      disable: command !== "build",
      includeAssets: [
        "*.woff2",
        "favicon.svg",
        "favicon-32x32.png",
        "apple-touch-icon.png",
        "logo192.png",
        "logo512.png",
        "og-image.jpg",
        "ytsongx-logo.jpg",
        "ytify_banner.webp",
        "robots.txt",
        "sitemap.xml",
        "sitemap-index.xml",
        "llms.txt",
        "humans.txt",
        "browserconfig.xml",
        "opensearch.xml",
      ],
      workbox: {
        navigateFallbackDenylist: [
          /^\/api\//,
          /^\/robots\.txt$/,
          /^\/sitemap\.xml$/,
          /^\/sitemap-index\.xml$/,
          /^\/llms\.txt$/,
          /^\/humans\.txt$/,
          /^\/browserconfig\.xml$/,
          /^\/opensearch\.xml$/,
        ],
        cleanupOutdatedCaches: true,
        skipWaiting: true,
        clientsClaim: true,
      },
    }),
  ],
  css: {
    postcss: {
      plugins: [autoprefixer(), postcssJitProps(OpenProps)],
    },
  },
}));

const apiMiddleware = (serve: boolean): PluginOption =>
  serve
    ? {
        name: "api-middleware",
        configureServer(server) {
          const endpoints = [
            "album",
            "artist",
            "audio",
            "catalog",
            "channel",
            "cron",
            "featured",
            "gallery",
            "india",
            "india-search",
            "india-collection",
            "music-channels",
            "playlist",
            "podcasts",
            "recommend",
            "yt-podcasts",
            "saavn",
            "search",
            "search-suggestions",
            "similar",
            "songdata",
            "stream",
            "stream-gate",
            "subfeed",
            "sync",
            "syncHash",
            "hash",
            "library",
            "trending",
          ];
          server.middlewares.use(async (req, res, next) => {
            const url = new URL(req.url || "", "http://localhost");
            const path = url.pathname
              .replace(/^\/api\//, "")
              .replace(/^\//, "");

            const isApiPrefix = req.url?.startsWith("/api/") ?? false;
            const acceptsHtml = (req.headers.accept || "").includes("text/html");
            const isKnownEndpoint =
              isApiPrefix ||
              (!acceptsHtml &&
                endpoints.some(
                  (ep) => path === ep || path.startsWith(`${ep}/`),
                ));

            if (isKnownEndpoint) {
              const { createLocalAdapter } = await server.ssrLoadModule(
                "./src/backend/localAdapter.ts",
              );
              const adapter = createLocalAdapter();
              return adapter(req, res);
            } else {
              next();
            }
          });
        },
      }
    : [];
