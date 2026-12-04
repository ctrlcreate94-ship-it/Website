import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const children = [];
let shuttingDown = false;

function stopAll(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  process.exitCode = exitCode;
  for (const child of children) {
    if (child.exitCode === null && !child.killed) child.kill();
  }
}

function start(name, args) {
  const child = spawn(process.execPath, args, {
    cwd: projectRoot,
    env: process.env,
    stdio: "inherit",
    windowsHide: true,
  });
  children.push(child);
  child.once("error", (error) => {
    console.error(`[${name}] failed to start: ${error.message}`);
    stopAll(1);
  });
  child.once("exit", (code, signal) => {
    if (!shuttingDown) {
      console.error(`[${name}] stopped${signal ? ` (${signal})` : ` with exit code ${code}`}; stopping the other service.`);
      stopAll(code ?? 1);
    }
  });
}

process.on("SIGINT", () => stopAll(0));
process.on("SIGTERM", () => stopAll(0));

console.log("Starting the local API and Vite together. Press Ctrl+C to stop both.");
console.log("Email delivery uses Hozit SMTP; the API must have valid SMTP credentials.");
start("API", ["server/index.js"]);
start("Vite", ["node_modules/vite/bin/vite.js"]);
