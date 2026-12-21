
const API_URL = "https://pro-clubs-dashboard.onrender.com";

let weeklyChart = null;
let weeklyData = [];
let officialClubStats = {
    promotions: 0,
    relegations: 0
};

// =========================================
// LOAD OFFICIAL ALL-TIME CLUB TOTALS
// =========================================

async function loadOfficialClubStats() {
    const response = await fetch(`${API_URL}/api/club/stats`);

    if (!response.ok) {
        throw new Error("Could not load club statistics.");
    }

    const result = await response.json();

    if (!result.success || !result.data) {
        throw new Error("Invalid club statistics response.");
    }

    officialClubStats.promotions = Number(result.data.promotions) || 0;
    officialClubStats.relegations = Number(result.data.relegations) || 0;

    document.getElementById("promotionRelegation").textContent =
        `${officialClubStats.promotions} / ${officialClubStats.relegations}`;
}

// =========================================
// LOAD WEEKLY MATCH DATA
// =========================================

async function loadWeeklyData() {
    const response = await fetch(`${API_URL}/api/club/weekly-stats`);

    if (!response.ok) {
        throw new Error("Could not load weekly statistics.");
    }

    const result = await response.json();

    if (!result.success || !result.data) {
        throw new Error("Invalid weekly statistics response.");
    }

    weeklyData = result.data.weeks || [];

    populateDateSelectors();
    updateDashboard();
}

// =========================================
// POPULATE START AND END DROPDOWNS
// =========================================

function populateDateSelectors() {
    const startSelect = document.getElementById("startWeek");
    const endSelect = document.getElementById("endWeek");

    [startSelect, endSelect].forEach(select => {
        select.innerHTML = "";

        const allOption = document.createElement("option");
        allOption.value = "all";
        allOption.textContent = "All Weeks";

        select.appendChild(allOption);

        weeklyData.forEach((week, index) => {
            const option = document.createElement("option");

            option.value = String(index);
            option.textContent = week.label;

            select.appendChild(option);
        });
    });

    startSelect.value = "all";
    endSelect.value = "all";
}

// =========================================
// GET WEEKS WITHIN FILTER RANGE
// =========================================

function getSelectedWeeks() {
    const startValue = document.getElementById("startWeek").value;
    const endValue = document.getElementById("endWeek").value;

    if (weeklyData.length === 0) {
        return [];
    }

    // No filters: show all weeks
    if (startValue === "all" && endValue === "all") {
        return weeklyData.slice();
    }

    // If Start Week is All Weeks, begin with the first week
    let startIndex = startValue === "all"
        ? 0
        : Number(startValue);

    // If End Week is All Weeks, finish with the last week
    let endIndex = endValue === "all"
        ? weeklyData.length - 1
        : Number(endValue);

    // Swap the boundaries if the user selects them backwards
    if (startIndex > endIndex) {
        [startIndex, endIndex] = [endIndex, startIndex];
    }

    return weeklyData.filter((week, index) => {
        return index >= startIndex && index <= endIndex;
    });
}

// =========================================
// UPDATE ALL DASHBOARD STATS
// =========================================

function updateDashboard() {
    const selectedWeeks = getSelectedWeeks();

    const games = selectedWeeks.reduce(
        (sum, week) => sum + (Number(week.gamesPlayed) || 0),
        0
    );

    const wins = selectedWeeks.reduce(
        (sum, week) => sum + (Number(week.wins) || 0),
        0
    );

    const goalsScored = selectedWeeks.reduce(
        (sum, week) => sum + (Number(week.goalsScored) || 0),
        0
    );

    const goalsConceded = selectedWeeks.reduce(
        (sum, week) => sum + (Number(week.goalsConceded) || 0),
        0
    );

    const winRate = games > 0
        ? ((wins / games) * 100).toFixed(1)
        : "0.0";

    const goalsPerGame = games > 0
        ? (goalsScored / games).toFixed(2)
        : "0.00";

    const goalDifference = goalsScored - goalsConceded;

    // Left-side cards
    document.getElementById("gamesPlayed").textContent = games;
    document.getElementById("winPercentage").textContent = `${winRate}%`;
    document.getElementById("goalsPerGame").textContent = goalsPerGame;

    // Bottom cards
    document.getElementById("bottomGamesPlayed").textContent = games;

    document.getElementById("goalDifference").textContent =
        goalDifference > 0
            ? `+${goalDifference}`
            : String(goalDifference);

    // Promotions and relegations remain official all-time totals
    document.getElementById("promotionRelegation").textContent =
        `${officialClubStats.promotions} / ${officialClubStats.relegations}`;

    // Filter status text
    const startValue = document.getElementById("startWeek").value;
    const endValue = document.getElementById("endWeek").value;
    const status = document.getElementById("filterStatus");

    if (startValue === "all" && endValue === "all") {
        status.textContent =
            `Showing all available weeks (${games} matches in loaded match data)`;
    } else if (selectedWeeks.length > 0) {
        status.textContent =
            `Showing ${selectedWeeks[0].label} through ${selectedWeeks[selectedWeeks.length - 1].label} (${games} matches)`;
    } else {
        status.textContent = "No weeks selected";
    }

    createChart(selectedWeeks);
}

// =========================================
// CREATE CHART
// =========================================

function createChart(selectedWeeks) {
    const canvas = document.getElementById("weeklyPerformanceChart");

    if (weeklyChart) {
        weeklyChart.destroy();
    }

    weeklyChart = new Chart(canvas, {
        type: "line",

        data: {
            labels: selectedWeeks.map(week => week.label),

            datasets: [
                {
                    label: "Goals Scored",
                    data: selectedWeeks.map(week => week.goalsScored),
                    borderColor: "#3498ff",
                    backgroundColor: "rgba(52, 152, 255, 0.15)",
                    borderWidth: 3,
                    tension: 0.3,
                    pointRadius: 4,
                    pointBackgroundColor: "#3498ff"
                },

                {
                    label: "Goals Conceded",
                    data: selectedWeeks.map(week => week.goalsConceded),
                    borderColor: "#ff3038",
                    backgroundColor: "rgba(255, 48, 56, 0.15)",
                    borderWidth: 3,
                    tension: 0.3,
                    pointRadius: 4,
                    pointBackgroundColor: "#ff3038"
                },

                {
                    label: "Wins",
                    data: selectedWeeks.map(week => week.wins),
                    borderColor: "#39d98a",
                    backgroundColor: "rgba(57, 217, 138, 0.15)",
                    borderWidth: 3,
                    tension: 0.3,
                    pointRadius: 4,
                    pointBackgroundColor: "#39d98a"
                }
            ]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            plugins: {
                legend: {
                    display: true,
                    labels: {
                        color: "#f5f5f5",
                        padding: 20,
                        usePointStyle: true
                    }
                },

                tooltip: {
                    backgroundColor: "#141414",
                    titleColor: "#ff3038",
                    bodyColor: "#ffffff",
                    borderColor: "#303030",
                    borderWidth: 1
                }
            },

            scales: {
                x: {
                    title: {
                        display: true,
                        text: "Date / Week",
                        color: "#aaaaaa"
                    },

                    ticks: {
                        color: "#aaaaaa"
                    },

                    grid: {
                        color: "rgba(255,255,255,0.05)"
                    }
                },

                y: {
                    beginAtZero: true,

                    title: {
                        display: true,
                        text: "Number",
                        color: "#aaaaaa"
                    },

                    ticks: {
                        color: "#aaaaaa",
                        precision: 0
                    },

                    grid: {
                        color: "rgba(255,255,255,0.08)"
                    }
                }
            }
        }
    });
}

// =========================================
// FILTER EVENTS
// =========================================

document.getElementById("startWeek").addEventListener("change", updateDashboard);
document.getElementById("endWeek").addEventListener("change", updateDashboard);

// Reset to all available weeks
document.getElementById("resetDateFilter").addEventListener("click", () => {
    document.getElementById("startWeek").value = "all";
    document.getElementById("endWeek").value = "all";

    updateDashboard();
});

// =========================================
// START DASHBOARD
// =========================================

async function startDashboard() {
    try {
        await loadOfficialClubStats();
        await loadWeeklyData();
    } catch (error) {
        console.error("Dashboard loading error:", error);

        document.getElementById("filterStatus").textContent =
            "Could not load dashboard data. Check the backend/API.";
    }
}

startDashboard();
