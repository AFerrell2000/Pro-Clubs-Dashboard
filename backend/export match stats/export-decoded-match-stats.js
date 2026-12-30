
import { readFile, writeFile } from "node:fs/promises";

// Load the original match data
const raw = JSON.parse(
    await readFile("match-data.json", "utf8")
);

const matches = Array.isArray(raw)
    ? raw
    : raw.matches ?? [raw];

// Read all 4 EA event aggregate fields
function getEvents(player) {
    const events = {};

    for (let i = 0; i < 4; i++) {
        const field = player[`match_event_aggregate_${i}`] || "";

        for (const item of field.split(",")) {
            if (!item.trim()) continue;

            const [id, count] = item.split(":").map(Number);

            events[id] = (events[id] || 0) + count;
        }
    }

    return events;
}

// Event lookup helper
const e = (events, id) => events[id] || 0;

// Decode EA event stats
function decodeEvents(events) {
    return {
        // PASSING
        passesCompleted: e(events, 215),
        passesFailed: e(events, 216),

        passesCompletedForward: e(events, 30),
        passesCompletedBackward: e(events, 32),
        passesCompletedSideways: e(events, 34),

        passesCompletedDirectionUnknown: Math.max(
            0,
            e(events, 215) - e(events, 30) - e(events, 32) - e(events, 34)
        ),

        passesCompletedShort: e(events, 24),
        passesCompletedMedium: e(events, 26),
        passesCompletedLong: e(events, 28),
        passesCompletedCross: e(events, 36),

        passesCompletedLengthUnknown: Math.max(
            0,
            e(events, 215) - e(events, 24) - e(events, 26) - e(events, 28) - e(events, 36)
        ),

        passesFailedForward: e(events, 31),
        passesFailedBackward: e(events, 33),
        passesFailedSideways: e(events, 35),

        passesFailedDirectionUnknown: Math.max(
            0,
            e(events, 216) - e(events, 31) - e(events, 33) - e(events, 35)
        ),

        passesFailedShort: e(events, 25),
        passesFailedMedium: e(events, 27),
        passesFailedLong: e(events, 29),
        passesFailedCross: e(events, 37),

        passesFailedLengthUnknown: Math.max(
            0,
            e(events, 216) - e(events, 25) - e(events, 27) - e(events, 29) - e(events, 37)
        ),

        firstTimePasses: e(events, 143),
        switchesOfPlay: e(events, 144),
        flairPasses: e(events, 147),
        throughPasses: e(events, 152),
        offsidePasses: e(events, 153),

        // SHOOTING
        shots: e(events, 217) + e(events, 218),
        shotsOnTarget: e(events, 217),
        shotsOnTargetInsideBox: e(events, 13),
        shotsOnTargetOutsideBox: e(events, 18),

        shotsOffTarget: e(events, 218),
        shotsOffTargetInsideBox: e(events, 14),
        shotsOffTargetOutsideBox: e(events, 19),

        shotsSaved: e(events, 202),

        // GOALS AND ASSISTS
        goals: e(events, 214),
        goalsFirstTime: e(events, 128),
        goalsWeakFoot: e(events, 131),
        goalsOffPost: e(events, 136),

        assists: e(events, 11),
        secondAssists: e(events, 115),
        throughBallAssists: e(events, 118),

        // DRIBBLING
        dribblesCompleted: e(events, 174),
        dribblesCarried: e(events, 97),

        dribblesBeat: Math.max(0, e(events, 112) - e(events, 38)),
        dribblesSkillMoveBeat: e(events, 38),

        // DEFENDING
        tacklesWon: e(events, 0),
        tacklesLost: e(events, 1),

        standingTacklesWon: e(events, 229),
        slidingTacklesWon: e(events, 230),

        cleanTackles: e(events, 164),
        dangerousTackles: e(events, 163),

        interceptions: e(events, 6),
        opponentsDispossessed: e(events, 158),
        crossesBlocked: e(events, 156),

        aerialDuelsWonAttacking: e(events, 265),
        aerialDuelsWonDefending: e(events, 266),

        // GOALKEEPING
        goodDirectionSaves: e(events, 267),

        // POSSESSION
        possessionLostDefensiveThird: e(events, 105),
        possessionLostMiddleThird: e(events, 106),
        possessionLostAttackingThird: e(events, 107),

        possessionWonDefensiveThird: e(events, 108),
        possessionWonMiddleThird: e(events, 109),
        possessionWonAttackingThird: e(events, 110),

        // DISCIPLINE
        foulsConceded: e(events, 2) + e(events, 3),
        foulsConcededDefensiveThird: e(events, 3),
        foulsWon: e(events, 4),

        yellowCards: e(events, 95) + e(events, 213),
        yellowCardsImmediate: e(events, 95),
        yellowCardsDelayed: e(events, 213),

        penaltiesConceded: e(events, 94),
        cornersConceded: e(events, 10),
        cornersTaken: e(events, 145),

        // POSITIONING
        inPosition: e(events, 111),
        outOfPosition: e(events, 219),

        outOfPositionSeverity1: e(events, 99),
        outOfPositionSeverity2: e(events, 100),
        outOfPositionSeverity3: e(events, 101),
        outOfPositionSeverity4: e(events, 102),
        outOfPositionSeverity5: e(events, 103),

        // MATCH FEEDBACK
        feedbackUseTheBall: e(events, 212),
        feedbackPickYourPass: e(events, 207),
        feedbackNoGoodOption: e(events, 175),
        feedbackGoodOptionTaken: e(events, 176),
        feedbackBestOptionTaken: e(events, 177),
        feedbackShouldHavePassedElsewhere: e(events, 182),
        feedbackChoseToPass: e(events, 183)
    };
}

// Flatten all player records
const rows = [];

for (let matchIndex = 0; matchIndex < matches.length; matchIndex++) {
    const match = matches[matchIndex];
    const teams = match.players || {};

    for (const [teamId, players] of Object.entries(teams)) {
        if (!players || typeof players !== "object") continue;

        for (const [playerId, player] of Object.entries(players)) {
            const events = getEvents(player);
            const decoded = decodeEvents(events);

            rows.push({
                matchIndex,
                matchId: match.matchId ?? match.id ?? "",
                teamId,
                playerId,
                ...player,
                ...decoded
            });
        }
    }
}

// AUDIT
const auditStats = [
    { ea: "passesmade", decoded: "passesCompleted", label: "Passes Made vs Event 215" },
    { ea: "tacklesmade", decoded: "tacklesWon", label: "Tackles Made vs Event 0" },
    { ea: "goals", decoded: "goals", label: "Goals vs Event 214" },
    { ea: "assists", decoded: "assists", label: "Assists vs Event 11" }
];

const auditRows = [];

for (const row of rows) {
    for (const stat of auditStats) {
        const eaValue = Number(row[stat.ea] ?? 0);
        const decodedValue = Number(row[stat.decoded] ?? 0);
        const difference = decodedValue - eaValue;

        auditRows.push({
            matchId: row.matchId,
            playerName: row.playername ?? row.playerId,
            stat: stat.label,
            eaValue,
            decodedValue,
            difference,
            exactMatch: difference === 0
        });
    }
}

console.log("\n========== STAT AUDIT ==========");

for (const stat of auditStats) {
    const checks = auditRows.filter(row => row.stat === stat.label);
    const exact = checks.filter(row => row.exactMatch).length;
    const mismatches = checks.length - exact;

    const eaTotal = checks.reduce((sum, row) => sum + row.eaValue, 0);
    const decodedTotal = checks.reduce((sum, row) => sum + row.decodedValue, 0);

    console.log(`\n${stat.label}`);
    console.log(`Rows checked: ${checks.length}`);
    console.log(`Exact matches: ${exact}`);
    console.log(`Mismatches: ${mismatches}`);
    console.log(`EA total: ${eaTotal}`);
    console.log(`Decoded total: ${decodedTotal}`);
}

console.log("\n================================\n");

// CSV escaping
function csvEscape(value) {
    if (value === null || value === undefined) return "";

    if (typeof value === "object") {
        value = JSON.stringify(value);
    }

    const text = String(value);

    if (text.includes(",") || text.includes('"') || text.includes("\n")) {
        return `"${text.replaceAll('"', '""')}"`;
    }

    return text;
}

// Export decoded stats CSV
const columns = [...new Set(rows.flatMap(row => Object.keys(row)))];

const csv = [
    columns.join(","),
    ...rows.map(row =>
        columns.map(column => csvEscape(row[column])).join(",")
    )
].join("\n");

await writeFile("player-match-stats-decoded.csv", csv, "utf8");

// Export audit CSV
const auditColumns = Object.keys(auditRows[0] || {});

const auditCsv = [
    auditColumns.join(","),
    ...auditRows.map(row =>
        auditColumns.map(column => csvEscape(row[column])).join(",")
    )
].join("\n");

await writeFile("match-stat-audit.csv", auditCsv, "utf8");

console.log("Decoded match stats exported!");
console.log("Matches:", matches.length);
console.log("Player rows:", rows.length);
console.log("Columns:", columns.length);
console.log("File: player-match-stats-decoded.csv");
console.log("Audit file: match-stat-audit.csv");
