import { ProClubsClient } from "proclubs-sdk";
import { writeFile } from "node:fs/promises";

const CLUB_ID = 1334391;
const PLATFORM = "common-gen5";

const client = new ProClubsClient();

async function inspectMatchData() {
    try {
        console.log("Fetching LowerTableMenFC match history...");

        const matches = await client.listMatches({
            clubId: CLUB_ID,
            platform: PLATFORM,
            type: "leagueMatch",
            limit: 10
        });

        // Find match array
        const matchList = Array.isArray(matches)
            ? matches
            : matches.matches ?? matches.data ?? [];

        console.log("\n========== MATCH HISTORY AUDIT ==========");
        console.log("Matches returned:", matchList.length);

        if (matchList.length > 0) {
            const dates = matchList
                .map(match => match.timestamp)
                .filter(Boolean)
                .sort((a, b) => a - b);

            console.log(
                "Oldest match:",
                dates.length
                    ? new Date(dates[0] * 1000).toLocaleString()
                    : "Unknown"
            );

            console.log(
                "Newest match:",
                dates.length
                    ? new Date(dates[dates.length - 1] * 1000).toLocaleString()
                    : "Unknown"
            );
        }

        console.log("========================================\n");

        console.dir(matches, {
            depth: null,
            colors: true
        });

        await writeFile(
            "match-data.json",
            JSON.stringify(matches, null, 2),
            "utf8"
        );

        console.log("\nMatch data saved to backend/match-data.json");

    } catch (error) {
        console.error("Failed to retrieve match data:");
        console.error(error);
    }
}

inspectMatchData();