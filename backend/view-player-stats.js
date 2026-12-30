
import { writeFile } from "node:fs/promises";

const API_URL = "https://pro-clubs-dashboard.onrender.com";

async function exportPlayerStats() {
    try {
        const response = await fetch(`${API_URL}/api/club/members`);

        if (!response.ok) {
            throw new Error(`API error: ${response.status}`);
        }

        const result = await response.json();
        const players = result.data?.members ?? result.members;

        if (!players || players.length === 0) {
            console.log("No player data found.");
            return;
        }

        function toNumber(value) {
            if (value === null || value === undefined || value === "") {
                return 0;
            }

            const number = Number(value);
            return Number.isNaN(number) ? value : number;
        }

        function formatNationality(value) {
            if (value === null || value === undefined) return "";

            if (typeof value === "object") {
                return JSON.stringify(value);
            }

            return value;
        }

        const playerDatabase = players.map(player => ({
            username: player.name,
            proName: player.proName,
            position: player.favoritePosition,
            overall: toNumber(player.proOverall),
            height: toNumber(player.proHeight),
            nationality: formatNationality(player.nationality),
            games: toNumber(player.gamesPlayed),
            winRate: toNumber(player.winRate),
            goals: toNumber(player.goals),
            assists: toNumber(player.assists),
            MOTM: toNumber(player.manOfTheMatch),
            rating: toNumber(player.ratingAve),
            passes: toNumber(player.passesMade),
            passAccuracy: toNumber(player.passSuccessRate),
            tackles: toNumber(player.tacklesMade),
            tackleAccuracy: toNumber(player.tackleSuccessRate),
            shotsAccuracy: toNumber(player.shotSuccessRate),
            GKCleanSheets: toNumber(player.cleanSheetsGK),
            redCards: toNumber(player.redCards),
            recentGoals: Array.from(
                { length: 10 },
                (_, i) => toNumber(player[`prevGoals${i + 1}`])
            ).join(", ")
        }));

        // Get column names
        const headers = Object.keys(playerDatabase[0]);

        // Escape CSV values properly
        function escapeCSV(value) {
            if (value === null || value === undefined) {
                return "";
            }

            const text = String(value);

            if (text.includes(",") || text.includes('"') || text.includes("\n")) {
                return `"${text.replace(/"/g, '""')}"`;
            }

            return text;
        }

        // Build CSV content
        const csv = [
            headers.join(","),
            ...playerDatabase.map(player =>
                headers.map(header => escapeCSV(player[header])).join(",")
            )
        ].join("\n");

        // Save CSV file in backend folder
        await writeFile("overall-player-stats.csv", csv, "utf8");

        console.log("\nPlayer database exported successfully!");
        console.log("File: backend/overall-player-stats.csv");
        console.log(`Players exported: ${playerDatabase.length}`);

    } catch (error) {
        console.error("Export failed:", error.message);
    }
}

exportPlayerStats();
