import { fileURLToPath } from "node:url";

/** @type {import('next').NextConfig} */
export default {
  devIndicators: false,
  experimental: { agentUpgrade: false },
  turbopack: { root: fileURLToPath(new URL(".", import.meta.url)) },
};
