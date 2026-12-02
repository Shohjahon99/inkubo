import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Sessiya cookie'lari har so'rovda o'qiladi, shuning uchun MVP klassik
  // dinamik render rejimida ishlaydi (cacheComponents o'chiq).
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
