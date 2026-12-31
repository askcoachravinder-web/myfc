// Deploys the build in .open-next, keeping recent versions' files available.
//
// Every build names its scripts and styles differently, and a Cloudflare deploy
// removes files that are not in it. Pages from the previous version (served for a
// short while after a deploy, or already open in a tab) then break. So the files of
// the last few deployed versions are added to each new one.
//
//   npm run deploy        build, then deploy
//   npm run deploy:built  deploy the build already tested
//   node scripts/deploy.mjs --prepare   only add the older files
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";

const KEEP = 5;
const LIVE = ".open-next/assets/_next/static";
const STORE = ".deployed-assets";
const FRESH = ".open-next/own-static"; // this build's own files, without older ones

if (!existsSync(LIVE)) {
  console.error("No build found. Run: npx opennextjs-cloudflare build");
  process.exit(1);
}
mkdirSync(STORE, { recursive: true });
if (!existsSync(FRESH)) cpSync(LIVE, FRESH, { recursive: true });

const versions = () => readdirSync(STORE).sort();
for (const v of versions().slice(-KEEP)) {
  // File names contain a hash of their content, so an existing file is never replaced.
  cpSync(join(STORE, v), LIVE, { recursive: true, force: false });
}
console.log(`Kept files from ${Math.min(KEEP, versions().length)} earlier version(s).`);
if (process.argv.includes("--prepare")) process.exit(0);

// Node gives up on each address after 250 ms by default, too short on a slow connection:
// the deploy then fails with "fetch failed" or "timed out". Wait up to 5 s instead.
const NODE_OPTIONS = `${process.env.NODE_OPTIONS ?? ""} --network-family-autoselection-attempt-timeout=5000`.trim();
const r = spawnSync("npx", ["opennextjs-cloudflare", "deploy"], {
  stdio: "inherit",
  env: { ...process.env, NODE_OPTIONS },
});
if (r.status !== 0) process.exit(r.status ?? 1);

const stamp = new Date().toISOString().replace(/\D/g, "").slice(0, 14);
cpSync(FRESH, join(STORE, stamp), { recursive: true });
for (const v of versions().slice(0, -KEEP)) rmSync(join(STORE, v), { recursive: true });
