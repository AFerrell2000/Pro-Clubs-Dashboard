
import fs from "fs";
import path from "path";

const folder =
    "C:/Users/Ferre/OneDrive/VS Code Folder/Pro Clubs Project/backend/match-archive";

const archivePath = path.join(folder, "match-archive.json");
const exportFolder = path.join(folder, "exports");

async function exportMatchStats() {
    const raw = JSON.parse(fs.readFileSync(archivePath, "utf8"));

    const matches = Array.isArray(raw)
        ? raw
        : raw.matches ?? [raw];

    const rows = [];

    for (let matchIndex = 0; matchIndex < matches.length; matchIndex++) {
        const match = matches[matchIndex];

        // Original extraction method: every team, every player
        for (const [teamId, teamPlayers] of Object.entries(match.players ?? {})) {
            for (const [playerId, stats] of Object.entries(teamPlayers ?? {})) {
                rows.push({
                    matchIndex: matchIndex + 1,
                    matchId: match.matchId ?? match.id ?? "",
                    teamId,
                    playerId,
                    ...stats
                });
            }
        }
    }

    // Dynamically preserve every field from the EA player records
    const headers = [
        ...new Set(rows.flatMap(row => Object.keys(row)))
    ];

    function csvEscape(value) {
        if (value === null || value === undefined) return "";

        const text = typeof value === "object"
            ? JSON.stringify(value)
            : String(value);

        return '"' + text.replace(/"/g, '""') + '"';
    }

    const csv = [
        headers.join(","),
        ...rows.map(row =>
            headers.map(header => csvEscape(row[header])).join(",")
        )
    ].join("\n");

    fs.mkdirSync(exportFolder, { recursive: true });

    const outputPath = path.join(
        exportFolder,
        "player-match-stats.csv"
    );

    fs.writeFileSync(outputPath, csv, "utf8");

    console.log("PLAYER MATCH STATS EXPORT COMPLETE");
    console.log("Matches:", matches.length);
    console.log("Player records:", rows.length);
    console.log("Columns:", headers.length);
    console.log("Output:", outputPath);
}

exportMatchStats().catch(error => {
    console.error("Export failed:", error);
});
