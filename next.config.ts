import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  // Keeps the build rooted here even if a parent folder has its own lockfile.
  turbopack: { root: import.meta.dirname },
};

export default config;
