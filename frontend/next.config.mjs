import { resolve } from "node:path";

const config = {
  output: "export",
  trailingSlash: true,
  poweredByHeader: false,
  devIndicators: false,
  turbopack: { root: resolve(import.meta.dirname, "..") },
};
export default config;
