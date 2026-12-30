
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const databaseFolder = path.dirname(fileURLToPath(import.meta.url));

const backendFolder = path.resolve(databaseFolder, "..");

const databaseCSV = path.join(
    databaseFolder,
    "historical-player-match-stats.csv"
);

const archiveJSON = path.join(
    backendFolder,
    "match-archive",
    "match-archive.json"
);

function parseCSV(content) {
    const lines = content.trim().split(/\r?\n/);

    function parseLine(line) {
        const values = [];
        let value = "";
        let insideQuotes = false;

        for (let i = 0; i < line.length; i++) {
            const char = line[i];

            if (char === '"') {
                if (insideQuotes && line[i + 1] === '"') {
                    value += '"';
                    i++;
                } else {
                    insideQuotes = !insideQuotes;
                }
            } else if (char === "," && !insideQuotes) {
                values.push(value);
                value = "";
            } else {
                value += char;
            }
        }

        values.push(value);
        return values;
    }

    const headers = parseLine(lines[0]);

    return lines.slice(1).filter(Boolean).map(line => {
        const values = parseLine(line);
        const row = {};

        headers.forEach((header, index) => {
            row[header] = values[index] ?? "";
        });

        return row;
    });
}

function csvEscape(value) {
    if (value === null || value === undefined) return "";

    const text = typeof value === "object"
        ? JSON.stringify(value)
        : String(value);

    return '"' + text.replace(/"/g, '""') + '"';
}

async function updateDatabase() {
    console.log("UPDATING HISTORICAL PLAYER DATABASE");

    if (!fs.existsSync(databaseCSV)) {
        throw new Error("Historical database CSV not found.");
    }

    if (!fs.existsSync(archiveJSON)) {
        throw new Error("Match archive JSON not found.");
    }

    const existingContent = fs.readFileSync(databaseCSV, "utf8");
    const existingRows = parseCSV(existingContent);

    const archive = JSON.parse(
        fs.readFileSync(archiveJSON, "utf8")
    );

    const matches = Array.isArray(archive)
        ? archive
        : archive.matches ?? [archive];

    const existingMatchIDs = new Set(
        existingRows.map(row => String(row.matchId))
    );

    const headers = [...new Set([
        ...existingContent.trim().split(/\r?\n/)[0].split(","),
        "matchIndex"
    ])];

    let addedMatches = 0;
    let addedPlayers = 0;

    const newRows = [];

    for (const match of matches) {
        const matchID = String(match.matchId ?? match.id ?? "");

        if (!matchID || existingMatchIDs.has(matchID)) {
            continue;
        }

        addedMatches++;

        for (const [teamId, teamPlayers] of Object.entries(match.players ?? {})) {
            for (const [playerId, stats] of Object.entries(teamPlayers ?? {})) {
                newRows.push({
                    matchId: matchID,
                    teamId,
                    playerId,
                    ...stats
                });

                addedPlayers++;
            }
        }

        existingMatchIDs.add(matchID);
    }

    const allRows = [...existingRows, ...newRows];

    const output = [
        headers.join(","),
        ...allRows.map(row =>
            headers.map(header => csvEscape(row[header])).join(",")
        )
    ].join("\n");

    fs.writeFileSync(databaseCSV, output, "utf8");

    console.log("--------------------------------");
    console.log("Existing player records:", existingRows.length);
    console.log("New matches added:", addedMatches);
    console.log("New player records:", addedPlayers);
    console.log("Total player records:", allRows.length);
    console.log("Total unique matches:", existingMatchIDs.size);
    console.log("Database updated successfully!");
}

updateDatabase().catch(error => {
    console.error("DATABASE UPDATE FAILED:", error);
});
