#!/usr/bin/env node
/**
 * Starts WorkPulse on the first FREE port, so it never clashes with other apps.
 *   npm run dev            -> development mode (hot reload)
 *   npm run start          -> production mode (after `npm run build`)
 *   npm run share          -> production mode + a public https link via Cloudflare Tunnel
 * Choose a starting port with PORT, e.g.  PORT=4500 npm run dev   (Windows PowerShell: $env:PORT=4500; npm run dev)
 */
import { spawn } from "node:child_process";
import net from "node:net";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const mode = process.argv[2] || "dev"; // dev | start | share
const startPort = Number(process.env.PORT) || 3000;

/** A port counts as free only if BOTH IPv6 (::) and IPv4 (0.0.0.0) are free: Windows apps often hold just one of them. */
function canListen(port, host) {
  return new Promise((resolve) => {
    const srv = net.createServer();
    srv.once("error", (e) => resolve(e.code === "EAFNOSUPPORT" || e.code === "EADDRNOTAVAIL")); // no IPv6 on this PC: ignore
    srv.once("listening", () => srv.close(() => resolve(true)));
    srv.listen({ port, host, exclusive: true });
  });
}
async function isFree(port) {
  return (await canListen(port, "::")) && (await canListen(port, "0.0.0.0")) && (await canListen(port, "127.0.0.1"));
}

async function freePort(from) {
  for (let p = from; p < from + 200; p++) if (await isFree(p)) return p;
  throw new Error(`No free port found between ${from} and ${from + 199}`);
}

const port = await freePort(startPort);
const nextBin = require.resolve("next/dist/bin/next");
const nextMode = mode === "dev" ? "dev" : "start";
console.log(`\n  Command Centre -> http://localhost:${port}  (${nextMode} mode)\n`);

const app = spawn(process.execPath, [nextBin, nextMode, "-p", String(port)], {
  stdio: "inherit",
  env: { ...process.env, PORT: String(port), NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL || `http://localhost:${port}` },
});

let tunnel;
if (mode === "share") {
  // Needs cloudflared installed: https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/
  setTimeout(() => {
    tunnel = spawn("cloudflared", ["tunnel", "--url", `http://localhost:${port}`], { stdio: "inherit", shell: process.platform === "win32" });
    tunnel.on("error", () => console.error("\n  cloudflared is not installed. Install it, then run `npm run share` again.\n"));
  }, 4000);
}

const stop = () => {
  tunnel?.kill();
  app.kill();
  process.exit();
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
app.on("exit", (code) => {
  tunnel?.kill();
  process.exit(code ?? 0);
});
