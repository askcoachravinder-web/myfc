import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

const nextConfig: NextConfig = {
  // Single build worker keeps memory footprint low on small/heat-guarded machines.
  experimental: { cpus: 1 },
  eslint: { ignoreDuringBuilds: true },
};

export default nextConfig;

initOpenNextCloudflareForDev();
