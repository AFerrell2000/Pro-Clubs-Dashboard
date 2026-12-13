
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ProClubsClient } from "proclubs-sdk";

const app = express();
// Allow frontend to communicate with backend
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

// Resolve project directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "..");

// Club information
const CLUB_ID = 1334391;
const CLUB_NAME = "LowerTableMenFC";
const PLATFORM = "common-gen5";

// Initialize SDK
const proclubs = new ProClubsClient();

app.use(express.json());
app.use(express.static(projectRoot));

// -----------------------------------------
// 1. BACKEND STATUS
// -----------------------------------------
app.get("/api/status", (req, res) => {
    res.json({
        status: "Connected",
        message: "Pro Clubs backend is running!"
    });
});

// -----------------------------------------
// 2. CLUB INFORMATION
// -----------------------------------------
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

// -----------------------------------------
// 3. OVERALL CLUB STATISTICS
// CONFIRMED: USES overallStats()
// -----------------------------------------
app.get("/api/club/stats", async (req, res) => {
    try {
        const data = await proclubs.clubs.overallStats({
            clubId: CLUB_ID,
            platform: PLATFORM
        });

        res.json({
            success: true,
            data
        });
    } catch (error) {
        console.error("Club stats error:", error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// -----------------------------------------
// 4. CLUB ROSTER / PLAYER STATISTICS
// -----------------------------------------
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

// -----------------------------------------
// 5. PLAYER CAREER STATISTICS
// -----------------------------------------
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

// -----------------------------------------
// 6. RECENT CLUB MATCHES
// -----------------------------------------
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

// -----------------------------------------
// 7. CLUB NAME SEARCH
// -----------------------------------------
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

// -----------------------------------------
// START SERVER
// -----------------------------------------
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
