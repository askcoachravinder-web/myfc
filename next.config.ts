import { execSync } from "node:child_process";
import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

/** The saved version (git commit) being built; open tabs use it to notice an update. */
const version = () => {
  try {
    return execSync("git rev-parse --short HEAD").toString().trim();
  } catch {
    return "dev";
  }
};

const nextConfig: NextConfig = {
  env: { NEXT_PUBLIC_VERSION: process.env.MYFC_VERSION ?? version() },
  // Pages must be checked for a newer copy every time; their scripts and styles are kept for good.
  headers: async () => [
    { source: "/((?!_next/|api/).*)", headers: [{ key: "Cache-Control", value: "no-cache, must-revalidate" }] },
  ],
  // Single build worker keeps memory footprint low on small/heat-guarded machines.
  experimental: { cpus: 1 },
  eslint: { ignoreDuringBuilds: true },
};

export default nextConfig;

initOpenNextCloudflareForDev();
