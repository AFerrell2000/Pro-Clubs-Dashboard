
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const COLLECTOR = path.join(__dirname, "collect-matches.js");

const DATABASE_UPDATER = path.join(
    __dirname,
    "..",
    "historical-database",
    "update-historical-database.js"
);

const INTERVAL = 15 * 60 * 1000;

let running = false;

function collect() {
    if (running) {
        console.log("Previous collection or database update still running. Skipping.");
        return;
    }

    running = true;

    console.log(`\n[${new Date().toLocaleString()}] Starting EA match collection...`);

    const collector = spawn(process.execPath, [COLLECTOR], {
        stdio: "inherit",
        cwd: path.resolve(__dirname, "..")
    });

    collector.on("error", error => {
        console.error("Collector launch failed:", error.message);
        running = false;
    });

    collector.on("close", code => {
        console.log(
            `[${new Date().toLocaleString()}] Collection finished. Exit code: ${code}`
        );

        if (code !== 0) {
            console.error("Collection failed. Historical database was not updated.");
            running = false;
            return;
        }

        console.log("\nStarting historical database update...");

        const updater = spawn(process.execPath, [DATABASE_UPDATER], {
            stdio: "inherit",
            cwd: path.resolve(__dirname, "..")
        });

        updater.on("error", error => {
            console.error("Database updater launch failed:", error.message);
            running = false;
        });

        updater.on("close", updaterCode => {
            if (updaterCode === 0) {
                console.log("Historical database updated successfully.");
            } else {
                console.error(
                    `Historical database update failed. Exit code: ${updaterCode}`
                );
            }

            running = false;

            console.log(
                `[${new Date().toLocaleString()}] Complete.`
            );
        });
    });
}

console.log("LOWER TABLE MEN FC AUTOMATIC MATCH ARCHIVER");
console.log("Collection interval: 15 minutes");
console.log("Historical database updates: Enabled");
console.log("Keep this process running to continue collecting.");

collect();

setInterval(collect, INTERVAL);
