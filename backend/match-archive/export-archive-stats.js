
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const folder = "C:/Users/Ferre/OneDrive/VS Code Folder/Pro Clubs Project/backend/match-archive";
const archivePath = path.join(folder, "match-archive.json");
const exportFolder = path.join(folder, "exports");

const matches = JSON.parse(fs.readFileSync(archivePath, "utf8"));
const CLUB_ID = "1334391";

fs.mkdirSync(exportFolder, { recursive: true });

const players = {};

for (const match of matches) {
    const clubPlayers = match.players?.[CLUB_ID] || {};

    for (const [playerId, data] of Object.entries(clubPlayers)) {
        if (!players[playerId]) {
            players[playerId] = {
                playerId,
                playername: data.playername || playerId,
                matches: 0,
                goals: 0,
                assists: 0,
                passesmade: 0,
                shots: 0,
                tacklesmade: 0,
                saves: 0,
                ratingTotal: 0,
                ratingCount: 0
            };
        }

        const p = players[playerId];

        p.matches++;
        p.goals += Number(data.goals || 0);
        p.assists += Number(data.assists || 0);
        p.passesmade += Number(data.passesmade || 0);
        p.shots += Number(data.shots || 0);
        p.tacklesmade += Number(data.tacklesmade || 0);
        p.saves += Number(data.saves || 0);

        const rating = Number(data.rating);
        if (Number.isFinite(rating)) {
            p.ratingTotal += rating;
            p.ratingCount++;
        }
    }
}

const playerStats = Object.values(players).map(p => ({
    ...p,
    averageRating: p.ratingCount
        ? Number((p.ratingTotal / p.ratingCount).toFixed(2))
        : 0
}));

const headers = [
    "playerId", "playername", "matches", "goals", "assists",
    "passesmade", "shots", "tacklesmade", "saves", "averageRating"
];

const rows = playerStats.map(p =>
    headers.map(key =>
        `"${String(p[key] ?? "").replace(/"/g, '""')}"`
    ).join(",")
);

fs.writeFileSync(
    path.join(exportFolder, "player-career-stats.csv"),
    [headers.join(","), ...rows].join("\n"),
    "utf8"
);

fs.writeFileSync(
    path.join(exportFolder, "player-career-stats.json"),
    JSON.stringify(playerStats, null, 2),
    "utf8"
);

console.log("ARCHIVE EXPORT COMPLETE");
console.log("Matches in archive:", matches.length);
console.log("Unique players:", playerStats.length);
console.log("Export folder:", exportFolder);

console.table(playerStats.map(p => ({
    Player: p.playername,
    Matches: p.matches,
    Goals: p.goals,
    Assists: p.assists,
    Passes: p.passesmade,
    AverageRating: p.averageRating
})));
