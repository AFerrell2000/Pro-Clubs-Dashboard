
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

    message.textContent = "Loading club statistics...";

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

        // Convert statistics into numbers
        const wins = Number(club.wins) || 0;
        const losses = Number(club.losses) || 0;
        const draws = Number(club.ties) || 0;
        const games = Number(club.gamesPlayed) || 0;
        const goals = Number(club.goals) || 0;

        // Calculate win percentage
        const winPercentage = games > 0
            ? ((wins / games) * 100).toFixed(1)
            : "0.0";

        // Update dashboard
        document.getElementById("wins").textContent = wins;
        document.getElementById("losses").textContent = losses;
        document.getElementById("draws").textContent = draws;
        document.getElementById("gamesPlayed").textContent = games;
        document.getElementById("goals").textContent = goals;

        document.getElementById("winPercentage").textContent =
            `${winPercentage}%`;

        message.textContent =
            `Successfully loaded official statistics for ${DEFAULT_CLUB}.`;

    } catch (error) {
        console.error("Club loading error:", error);
        message.textContent = `Error: ${error.message}`;
    }
}

// Automatically load club when website opens
loadClub();
