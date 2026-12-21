
const API_URL = "https://pro-clubs-dashboard.onrender.com";
const DEFAULT_CLUB = "LowerTableMenFC";

// Search button
document.getElementById("searchButton").addEventListener("click", loadClub);

// Allow Enter key to reload
document.getElementById("clubName").addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
        loadClub();
    }
});

// Read a statistic safely from the API
function readStat(data, ...keys) {
    for (const key of keys) {
        if (data[key] !== undefined && data[key] !== null && data[key] !== "") {
            const value = Number(data[key]);

            if (Number.isFinite(value)) {
                return value;
            }
        }
    }

    return null;
}

// Display a statistic on the dashboard
function displayStat(elementId, value, suffix = "") {
    document.getElementById(elementId).textContent =
        value === null ? "--" : `${value}${suffix}`;
}

// Load official club statistics
async function loadClub() {
    const clubName = document.getElementById("clubName").value.trim();
    const message = document.getElementById("message");

    if (!clubName) {
        message.textContent = "Please enter a club name.";
        return;
    }

    if (clubName.toLowerCase() !== DEFAULT_CLUB.toLowerCase()) {
        message.textContent =
            `This dashboard is currently configured for ${DEFAULT_CLUB}.`;
        return;
    }

    message.textContent = "Loading official club statistics...";

    try {
        // Get official club statistics
        const response = await fetch(`${API_URL}/api/club/stats`);

        if (!response.ok) {
            throw new Error("Unable to retrieve club statistics.");
        }

        const result = await response.json();

        if (!result.success || !result.data) {
            throw new Error("Invalid club statistics response.");
        }

        const club = result.data;

        // Club header
        document.getElementById("clubTitle").textContent = DEFAULT_CLUB;

        document.getElementById("clubPlatform").textContent =
            "Platform: Common Gen 5";

        // Official club statistics
        const wins = readStat(club, "wins");
        const losses = readStat(club, "losses");
        const draws = readStat(club, "ties", "draws");
        const games = readStat(club, "gamesPlayed");
        const goals = readStat(club, "goals");
        const goalsAgainst = readStat(club, "goalsAgainst", "goalsConceded");
        const cleanSheets = readStat(club, "cleanSheets");
        const promotions = readStat(club, "promotions");
        const relegations = readStat(club, "relegations");

        // Calculated statistics
        const winPercentage =
            games !== null && games > 0 && wins !== null
                ? Number(((wins / games) * 100).toFixed(1))
                : null;

        const goalDifference =
            goals !== null && goalsAgainst !== null
                ? goals - goalsAgainst
                : null;

        const goalsPerGame =
            games !== null && games > 0 && goals !== null
                ? Number((goals / games).toFixed(2))
                : null;

        // Update dashboard cards
        displayStat("gamesPlayed", games);
        displayStat("winPercentage", winPercentage, "%");

        displayStat("wins", wins);
        displayStat("losses", losses);
        displayStat("draws", draws);

        displayStat("goals", goals);
        displayStat("goalsAgainst", goalsAgainst);
        displayStat("goalDifference", goalDifference);

        displayStat("goalsPerGame", goalsPerGame);
        displayStat("cleanSheets", cleanSheets);

        displayStat("promotions", promotions);
        displayStat("relegations", relegations);

        // Success message
        message.textContent =
            `Successfully loaded official statistics for ${DEFAULT_CLUB}.`;

    } catch (error) {
        console.error("Club loading error:", error);

        message.textContent = `Error: ${error.message}`;
    }
}

// Automatically load club when website opens
loadClub();
