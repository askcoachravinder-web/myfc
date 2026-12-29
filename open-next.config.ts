import { defineCloudflareConfig } from "@opennextjs/cloudflare";

export default defineCloudflareConfig({
  // No R2 incremental-cache binding in MVP (pages are static/client-driven);
  // add r2IncrementalCache + NEXT_INC_CACHE_R2_BUCKET when ISR is needed.
});
