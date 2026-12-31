
import express from "express";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { ProClubsClient } from "proclubs-sdk";

const app = express();

// CORS
app.use((req, res, next) => {
    res.header("Access-Control-Allow-Origin", "*");
    res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
    res.header("Access-Control-Allow-Headers", "Content-Type");

    if (req.method === "OPTIONS") {
        return res.sendStatus(204);
    }

    next();
});

const PORT = process.env.PORT || 3000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "..");

// Club information
const CLUB_ID = 1334391;
const CLUB_NAME = "LowerTableMenFC";
const PLATFORM = "common-gen5";

// Historical match archive
const MATCH_DATA_FILE = path.resolve(
    __dirname,
    "match-archive",
    "match-archive.json"
);

// Initialize SDK
const proclubs = new ProClubsClient();

app.use(express.json());
app.use(express.static(projectRoot));

// =========================================
// 1. BACKEND STATUS
// =========================================

app.get("/api/status", (req, res) => {
    res.json({
        status: "Connected",
        message: "Pro Clubs backend is running!"
    });
});

// =========================================
// 2. CLUB INFORMATION
// =========================================

app.get("/api/club/info", async (req, res) => {
    try {
        const data = await proclubs.clubs.get({
            clubId: CLUB_ID,
            platform: PLATFORM
        });

        res.json({ success: true, data });

    } catch (error) {
        console.error("Club info error:", error);

        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// =========================================
// 3. OVERALL CLUB STATISTICS
// =========================================


app.get("/api/club/stats", async (req, res) => {
    try {
        // Get official all-time club statistics
        const data = await proclubs.clubs.overallStats({
            clubId: CLUB_ID,
            platform: PLATFORM
        });

        // Get current-season leaderboard information
        const currentSeasonData = await proclubs.rankings.searchCurrentSeason(
            {
                name: CLUB_NAME,
                platform: PLATFORM
            },
            { cache: "bypass" }
        );

        // Find our exact club record
        const currentSeasonClub = currentSeasonData.find(
            club => String(club.clubId) === String(CLUB_ID)
        );

        // Translate EA's division ID into its actual division name
        const divisionLabels = {
            "2": "Division 1",
            "3": "Division 2",
            "4": "Division 3",
            "5": "Division 4",
            "6": "Division 5",
            "7": "Division 6"
        };

        const divisionId = currentSeasonClub?.currentDivision ?? null;

        res.json({
            success: true,
            data: {
                ...data,
                currentDivisionId: divisionId,
                currentDivision: divisionLabels[String(divisionId)] ?? "Unknown"
            }
        });

    } catch (error) {
        console.error("Club stats error:", error);

        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});


// =========================================
// 4. CLUB ROSTER / PLAYER STATISTICS
// =========================================

app.get("/api/club/members", async (req, res) => {
    try {
        const data = await proclubs.members.stats({
            clubId: CLUB_ID,
            platform: PLATFORM
        });

        res.json({
            success: true,
            club: CLUB_NAME,
            clubId: CLUB_ID,
            data
        });

    } catch (error) {
        console.error("Members error:", error);

        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// =========================================
// 5. PLAYER CAREER STATISTICS
// =========================================

app.get("/api/club/career", async (req, res) => {
    try {
        const data = await proclubs.members.careerStats({
            clubId: CLUB_ID,
            platform: PLATFORM
        });

        res.json({ success: true, data });

    } catch (error) {
        console.error("Career stats error:", error);

        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// =========================================
// 6. RECENT CLUB MATCHES
// =========================================

app.get("/api/club/matches", async (req, res) => {
    try {
        const data = await proclubs.matches.list({
            clubId: CLUB_ID,
            platform: PLATFORM,
            type: "leagueMatch",
            limit: 10
        });

        res.json({ success: true, data });

    } catch (error) {
        console.error("Matches error:", error);

        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});


 // =========================================
 // 7. WEEKLY PERFORMANCE STATISTICS
 // Uses the full historical match archive
 // =========================================

app.get("/api/club/weekly-stats", (req, res) => {
    try {
        if (!fs.existsSync(MATCH_DATA_FILE)) {
            return res.status(404).json({
                success: false,
                error: "Historical match archive was not found."
            });
        }

        const matches = JSON.parse(
            fs.readFileSync(MATCH_DATA_FILE, "utf8")
        );

        if (!Array.isArray(matches)) {
            return res.status(500).json({
                success: false,
                error: "Historical match data is not an array."
            });
        }

        // Remove duplicate matches
        const uniqueMatches = [
            ...new Map(
                matches.map(match => [match.matchId, match])
            ).values()
        ];

        // Extract LowerTableMenFC match statistics
        const clubMatches = uniqueMatches
            .map(match => {
                const club = match.clubs?.[String(CLUB_ID)];

                if (!club) return null;

                const timestamp = Number(
                    match.timestamp ?? club.date
                );

                if (!Number.isFinite(timestamp) || timestamp <= 0) {
                    return null;
                }

                return {
                    matchId: match.matchId,
                    timestamp,
                    goalsScored: Number(club.goals) || 0,
                    goalsConceded: Number(club.goalsAgainst) || 0,
                    wins: Number(club.wins) || 0,
                    losses: Number(club.losses) || 0,
                    ties: Number(club.ties) || 0
                };
            })
            .filter(Boolean)
            .sort((a, b) => a.timestamp - b.timestamp);

        // Group matches by Monday-Sunday calendar week
        const grouped = {};

        clubMatches.forEach(match => {
            const date = new Date(match.timestamp * 1000);

            const day = date.getUTCDay();
            const daysSinceMonday = (day + 6) % 7;

            const monday = new Date(date);
            monday.setUTCDate(
                date.getUTCDate() - daysSinceMonday
            );
            monday.setUTCHours(0, 0, 0, 0);

            const weekKey = monday.toISOString().slice(0, 10);

            if (!grouped[weekKey]) {
                grouped[weekKey] = {
                    gamesPlayed: 0,
                    goalsScored: 0,
                    goalsConceded: 0,
                    wins: 0,
                    losses: 0,
                    ties: 0
                };
            }

            grouped[weekKey].gamesPlayed++;
            grouped[weekKey].goalsScored += match.goalsScored;
            grouped[weekKey].goalsConceded += match.goalsConceded;
            grouped[weekKey].wins += match.wins;
            grouped[weekKey].losses += match.losses;
            grouped[weekKey].ties += match.ties;
        });

        // Generate weekly date labels
        const weekKeys = Object.keys(grouped).sort();

        const weeks = weekKeys.map(weekKey => {
            const monday = new Date(`${weekKey}T00:00:00Z`);

            const sunday = new Date(monday);
            sunday.setUTCDate(monday.getUTCDate() + 6);

            const startLabel = monday.toLocaleDateString(
                "en-US",
                {
                    month: "short",
                    day: "numeric",
                    timeZone: "UTC"
                }
            );

            const endLabel = sunday.toLocaleDateString(
                "en-US",
                {
                    month: "short",
                    day: "numeric",
                    timeZone: "UTC"
                }
            );

            return {
                weekKey,
                label: `${startLabel} - ${endLabel}`,
                ...grouped[weekKey]
            };
        });

        // Calculate all-time statistics from archive
        const totals = clubMatches.reduce((acc, match) => {
            acc.gamesPlayed++;
            acc.goalsScored += match.goalsScored;
            acc.goalsConceded += match.goalsConceded;
            acc.wins += match.wins;
            acc.losses += match.losses;
            acc.ties += match.ties;

            return acc;
        }, {
            gamesPlayed: 0,
            goalsScored: 0,
            goalsConceded: 0,
            wins: 0,
            losses: 0,
            ties: 0
        });

        res.json({
            success: true,
            matchesIncluded: clubMatches.length,

            totals,

            data: {
                weeks,
                labels: weeks.map(week => week.label),
                gamesPlayed: weeks.map(week => week.gamesPlayed),
                goalsScored: weeks.map(week => week.goalsScored),
                goalsConceded: weeks.map(week => week.goalsConceded),
                wins: weeks.map(week => week.wins),
                losses: weeks.map(week => week.losses),
                ties: weeks.map(week => week.ties)
            }
        });

    } catch (error) {
        console.error("Weekly stats error:", error);

        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// =========================================
// 8. CLUB NAME SEARCH
// =========================================

app.get("/api/club/:name", async (req, res) => {
    try {
        const data = await proclubs.clubs.search({
            name: req.params.name,
            platform: PLATFORM
        });

        res.json({
            success: true,
            results: data
        });

    } catch (error) {
        console.error("Club search error:", error);

        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// =========================================
// START SERVER
// =========================================

app.listen(PORT, () => {
    console.log("--------------------------------");
    console.log("PRO CLUBS BACKEND RUNNING");
    console.log("--------------------------------");
    console.log(`Website: http://localhost:${PORT}`);
    console.log(`Club: ${CLUB_NAME}`);
    console.log(`Club ID: ${CLUB_ID}`);
    console.log(`Platform: ${PLATFORM}`);
    console.log("--------------------------------");
});
