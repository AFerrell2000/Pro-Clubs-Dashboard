import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const COLLECTOR = path.join(__dirname, "collect-matches.js");
const INTERVAL = 15 * 60 * 1000;

let running = false;

async function collect() {
    if (running) {
        console.log("Previous collection still running. Skipping.");
        return;
    }

    running = true;
    console.log(`\n[${new Date().toLocaleString()}] Starting EA match collection...`);

    const child = spawn(process.execPath, [COLLECTOR], {
        stdio: "inherit",
        cwd: path.resolve(__dirname, "..")
    });

    child.on("close", code => {
        running = false;
        console.log(`[${new Date().toLocaleString()}] Collection finished. Exit code: ${code}`);
    });

    child.on("error", error => {
        running = false;
        console.error("Collector launch failed:", error.message);
    });
}

console.log("LOWER TABLE MEN FC AUTOMATIC MATCH ARCHIVER");
console.log("Collection interval: 15 minutes");
console.log("Keep this process running to continue collecting.");
collect();
setInterval(collect, INTERVAL);
