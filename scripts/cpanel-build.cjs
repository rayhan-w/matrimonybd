/* eslint-disable @typescript-eslint/no-require-imports */
const { execFileSync, execSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const nmPath = path.resolve(process.cwd(), "node_modules");

// CloudLinux Node.js Selector symlinks node_modules -> ../nodevenv/.../lib/node_modules,
// which Turbopack rejects because the symlink target lies outside the project root.
if (fs.existsSync(nmPath)) {
  const stat = fs.lstatSync(nmPath);
  if (stat.isSymbolicLink()) {
    const target = fs.realpathSync(nmPath);
    console.log(`[cpanel:build] Materializing symlinked node_modules from ${target}`);
    fs.unlinkSync(nmPath);
    try {
      execFileSync("cp", ["-al", target, nmPath], { stdio: "inherit" });
    } catch {
      fs.cpSync(target, nmPath, { recursive: true });
    }
  }
}

const nextBin = path.join(nmPath, "next", "dist", "bin", "next");
const env = {
  ...process.env,
  CPANEL_BUILD: "1",
  NEXT_TELEMETRY_DISABLED: "1",
  RAYON_NUM_THREADS: "1",
  UV_THREADPOOL_SIZE: "2",
  NODE_OPTIONS: "--max-old-space-size=640",
};

console.log("[cpanel:build] Running low-memory Next.js build...");
execSync(`"${process.execPath}" "${nextBin}" build`, {
  stdio: "inherit",
  env,
});
