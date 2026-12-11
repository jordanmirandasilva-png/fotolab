import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  webpack: (config) => {
    // transformers.js roda só no navegador; ignora as dependências de Node
    config.resolve.alias = { ...config.resolve.alias, sharp$: false, "onnxruntime-node$": false };
    return config;
  },
  images: { unoptimized: true },
};

export default nextConfig;
