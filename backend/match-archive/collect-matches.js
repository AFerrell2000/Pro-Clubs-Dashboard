
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ProClubsClient } from "proclubs-sdk";

// =========================================
// LOWER TABLE MEN FC - MATCH ARCHIVE COLLECTOR
// =========================================

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CLUB_ID = 1334391;
const CLUB_NAME = "LowerTableMenFC";
const PLATFORM = "common-gen5";
const MATCH_TYPE = "leagueMatch";
const MATCH_LIMIT = 10;

// Permanent archive file
const ARCHIVE_FILE = path.join(__dirname, "match-archive.json");

// Initialize EA API client
const proclubs = new ProClubsClient();

async function collectMatches() {
    console.log("========================================");
    console.log("LOWER TABLE MEN FC MATCH ARCHIVER");
    console.log("========================================");
    console.log(`Club: ${CLUB_NAME}`);
    console.log(`Club ID: ${CLUB_ID}`);
    console.log(`Platform: ${PLATFORM}`);
    console.log("");

    try {
        console.log("Fetching recent matches from EA...");

        const response = await proclubs.matches.list({
            clubId: CLUB_ID,
            platform: PLATFORM,
            type: MATCH_TYPE,
            limit: MATCH_LIMIT
        });

        // Handle the API response
        const fetchedMatches = Array.isArray(response)
            ? response
            : response?.matches ?? response?.data ?? [];

        if (!Array.isArray(fetchedMatches)) {
            throw new Error("EA returned an unexpected match-data format.");
        }

        console.log(`Matches received: ${fetchedMatches.length}`);

        // Load existing archive, if it exists
        let archivedMatches = [];

        if (fs.existsSync(ARCHIVE_FILE)) {
            archivedMatches = JSON.parse(
                fs.readFileSync(ARCHIVE_FILE, "utf8")
            );

            if (!Array.isArray(archivedMatches)) {
                throw new Error("Archive file is not an array.");
            }
        }

        // Index existing matches by matchId
        const matchMap = new Map();

        for (const match of archivedMatches) {
            if (match.matchId) {
                matchMap.set(String(match.matchId), match);
            }
        }

        let added = 0;

        // Add only matches we have not archived before
        for (const match of fetchedMatches) {
            if (!match.matchId) {
                console.warn("Skipping match without matchId.");
                continue;
            }

            const matchId = String(match.matchId);

            if (!matchMap.has(matchId)) {
                matchMap.set(matchId, match);
                added++;
            }
        }

        // Sort oldest to newest
        const finalArchive = Array.from(matchMap.values())
            .sort((a, b) => Number(a.timestamp) - Number(b.timestamp));

        // Save archive
        fs.writeFileSync(
            ARCHIVE_FILE,
            JSON.stringify(finalArchive, null, 2),
            "utf8"
        );

        console.log("");
        console.log("ARCHIVE UPDATE COMPLETE");
        console.log("----------------------------------------");
        console.log(`New matches added: ${added}`);
        console.log(`Total archived matches: ${finalArchive.length}`);
        console.log(`Archive location: ${ARCHIVE_FILE}`);
        console.log("----------------------------------------");

    } catch (error) {
        console.error("");
        console.error("MATCH ARCHIVER FAILED");
        console.error(error.message);
        process.exitCode = 1;
    }
}

collectMatches();

