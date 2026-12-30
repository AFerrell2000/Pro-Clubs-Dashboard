
import { readFile, writeFile } from "node:fs/promises";

// Read the original EA match data and decoded CSV
const raw = JSON.parse(
    await readFile("match-data.json", "utf8")
);

const matches = Array.isArray(raw)
    ? raw
    : raw.matches ?? [raw];

const csvText = await readFile(
    "player-match-stats-decoded.csv",
    "utf8"
);

// CSV parser that handles quoted fields and commas
function parseCSV(text) {
    const rows = [];
    let row = [];
    let value = "";
    let quoted = false;

    for (let i = 0; i < text.length; i++) {
        const char = text[i];

        if (char === '"') {
            if (quoted && text[i + 1] === '"') {
                value += '"';
                i++;
            } else {
                quoted = !quoted;
            }
        } else if (char === "," && !quoted) {
            row.push(value);
            value = "";
        } else if (char === "\n" && !quoted) {
            row.push(value);
            rows.push(row);
            row = [];
            value = "";
        } else if (char !== "\r") {
            value += char;
        }
    }

    if (value || row.length) {
        row.push(value);
        rows.push(row);
    }

    const headers = rows.shift();

    return rows.map(values =>
        Object.fromEntries(
            headers.map((header, i) => [
                header,
                values[i] ?? ""
            ])
        )
    );
}

function num(value) {
    const result = Number(value);
    return Number.isFinite(result) ? result : 0;
}

function key(matchIndex, teamId, playerId) {
    return `${matchIndex}|${teamId}|${playerId}`;
}

const decodedRows = parseCSV(csvText);

const decodedLookup = new Map(
    decodedRows.map(row => [
        key(row.matchIndex, row.teamId, row.playerId),
        row
    ])
);

const results = [];

let totalPlayers = 0;
let totalChecks = 0;
let totalMatches = 0;
let totalMismatches = 0;

// Compare original EA values with decoded values
function compare(matchIndex, teamId, playerId, player, stat, original, decoded) {
    totalChecks++;

    const difference = num(decoded) - num(original);
    const matches = difference === 0;

    if (matches) {
        totalMatches++;
    } else {
        totalMismatches++;
    }

    results.push({
        matchIndex,
        teamId,
        playerId,
        playername: player.playername ?? "",
        stat,
        originalEA: num(original),
        decodedValue: num(decoded),
        difference,
        status: matches ? "MATCH" : "MISMATCH"
    });
}

// Go through original match data
for (let matchIndex = 0; matchIndex < matches.length; matchIndex++) {
    const match = matches[matchIndex];

    for (const [teamId, players] of Object.entries(match.players || {})) {
        for (const [playerId, player] of Object.entries(players || {})) {
            totalPlayers++;

            const decoded = decodedLookup.get(
                key(matchIndex, teamId, playerId)
            );

            if (!decoded) {
                console.log(
                    `Missing decoded row: Match ${matchIndex}, Player ${player.playername}`
                );
                continue;
            }

            // Goals
            compare(
                matchIndex,
                teamId,
                playerId,
                player,
                "Goals",
                player.goals,
                decoded.goals
            );

            // Assists
            compare(
                matchIndex,
                teamId,
                playerId,
                player,
                "Assists",
                player.assists,
                decoded.assists
            );

            // Passes
            compare(
                matchIndex,
                teamId,
                playerId,
                player,
                "Passes",
                player.passesmade,
                decoded.passesCompleted
            );

            // Tackles
            compare(
                matchIndex,
                teamId,
                playerId,
                player,
                "Tackles",
                player.tacklesmade,
                decoded.tacklesWon
            );

            // Shots
            const decodedShots =
                num(decoded.shotsOnTarget) +
                num(decoded.shotsOffTarget);

            compare(
                matchIndex,
                teamId,
                playerId,
                player,
                "Shots",
                player.shots,
                decodedShots
            );
        }
    }
}

// Export mismatch report
const mismatches = results.filter(
    row => row.status === "MISMATCH"
);

function escapeCSV(value) {
    const text = String(value ?? "");

    return text.includes(",") || text.includes('"') || text.includes("\n")
        ? `"${text.replaceAll('"', '""')}"`
        : text;
}

const headers = Object.keys(results[0] || {});

const csv = [
    headers.join(","),
    ...results.map(row =>
        headers.map(header => escapeCSV(row[header])).join(",")
    )
].join("\n");

await writeFile(
    "match-stat-validation-report.csv",
    csv,
    "utf8"
);

console.log("\n===== MATCH STAT VALIDATION =====");
console.log("Player-match rows:", totalPlayers);
console.log("Total comparisons:", totalChecks);
console.log("Matches:", totalMatches);
console.log("Mismatches:", totalMismatches);
console.log(
    "Match rate:",
    totalChecks
        ? `${((totalMatches / totalChecks) * 100).toFixed(2)}%`
        : "N/A"
);

console.log("\nFull report saved to:");
console.log("match-stat-validation-report.csv");
