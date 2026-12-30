
import { readFile, writeFile } from "node:fs/promises";

async function exportMatchStats() {
    try {
        const raw = JSON.parse(
            await readFile("match-data.json", "utf8")
        );

        const matches = Array.isArray(raw)
            ? raw
            : raw.matches ?? [raw];

        const rows = [];

        matches.forEach((match, matchIndex) => {
            const teams = match.players ?? {};

            for (const [teamId, teamPlayers] of Object.entries(teams)) {
                for (const [playerId, stats] of Object.entries(teamPlayers)) {
                    rows.push({
                        matchIndex: matchIndex + 1,
                        matchId: match.matchId ?? match.id ?? "",
                        teamId,
                        playerId,
                        ...stats
                    });
                }
            }
        });

        if (rows.length === 0) {
            console.log("No player match records found.");
            return;
        }

        const headers = [
            ...new Set(rows.flatMap(row => Object.keys(row)))
        ];

        function escapeCSV(value) {
            if (value === null || value === undefined) {
                return "";
            }

            const text = typeof value === "object"
                ? JSON.stringify(value)
                : String(value);

            return `"${text.replace(/"/g, '""')}"`;
        }

        const csv = [
            headers.join(","),
            ...rows.map(row =>
                headers.map(header => escapeCSV(row[header])).join(",")
            )
        ].join("\n");

        await writeFile("player-match-stats.csv", csv, "utf8");

        console.log("Player match database exported!");
        console.log(`Matches processed: ${matches.length}`);
        console.log(`Player records: ${rows.length}`);
        console.log("File: backend/player-match-stats.csv");

    } catch (error) {
        console.error("Export failed:", error.message);
    }
}

exportMatchStats();
