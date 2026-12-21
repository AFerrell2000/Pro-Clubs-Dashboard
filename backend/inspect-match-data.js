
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

        console.log("\nRAW MATCH DATA:\n");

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
