import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Application privée : jamais indexée par les moteurs de recherche.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          // Interdit d'afficher l'application dans une page d'un autre site (protection contre le « clickjacking »).
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'" },
          // Le navigateur ne devine pas le type des fichiers.
          { key: "X-Content-Type-Options", value: "nosniff" },
          // Les sites visités depuis l'application ne voient pas l'adresse de la page d'origine.
          { key: "Referrer-Policy", value: "same-origin" },
          // Pas d'accès à la caméra, au micro ni à la position.
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
