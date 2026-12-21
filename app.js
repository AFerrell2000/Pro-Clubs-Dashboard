
const API_URL = "https://pro-clubs-dashboard.onrender.com";

// =========================================
// LOAD CLUB OVERVIEW
// =========================================

async function loadClub() {
    try {
        const response = await fetch(`${API_URL}/api/club/stats`);

        if (!response.ok) {
            throw new Error("Could not load club statistics.");
        }

        const result = await response.json();

        if (!result.success || !result.data) {
            throw new Error("Invalid club statistics response.");
        }

        const club = result.data;

        const games = Number(club.gamesPlayed) || 0;
        const wins = Number(club.wins) || 0;
        const goals = Number(club.goals) || 0;
        const goalsAgainst = Number(club.goalsAgainst ?? club.goalsConceded) || 0;
        const promotions = Number(club.promotions) || 0;
        const relegations = Number(club.relegations) || 0;

        const winRate = games > 0
            ? ((wins / games) * 100).toFixed(1)
            : "0.0";

        const goalsPerGame = games > 0
            ? (goals / games).toFixed(2)
            : "0.00";

        const goalDifference = goals - goalsAgainst;

        document.getElementById("gamesPlayed").textContent = games;
        document.getElementById("winPercentage").textContent = `${winRate}%`;
        document.getElementById("goalsPerGame").textContent = goalsPerGame;

        document.getElementById("bottomGamesPlayed").textContent = games;

        document.getElementById("goalDifference").textContent =
            goalDifference > 0 ? `+${goalDifference}` : goalDifference;

        document.getElementById("promotionRelegation").textContent =
            `${promotions} / ${relegations}`;

        await loadWeeklyChart();

    } catch (error) {
        console.error("Dashboard error:", error);
    }
}

// =========================================
// WEEKLY PERFORMANCE CHART
// =========================================

let weeklyChart = null;

let weeklyData = {
    labels: [],
    goalsScored: [],
    goalsConceded: [],
    wins: []
};

let selectedWeek = "all";

async function loadWeeklyChart() {
    const chartCanvas = document.getElementById("weeklyPerformanceChart");

    if (!chartCanvas) {
        return;
    }

    try {
        const response = await fetch(`${API_URL}/api/club/weekly-stats`);

        if (!response.ok) {
            throw new Error("Could not load weekly statistics.");
        }

        const result = await response.json();

        if (!result.success || !result.data) {
            throw new Error("Invalid weekly statistics response.");
        }

        weeklyData.labels = result.data.labels || [];
        weeklyData.goalsScored = result.data.goalsScored || [];
        weeklyData.goalsConceded = result.data.goalsConceded || [];
        weeklyData.wins = result.data.wins || [];

        populateWeekSelector();
        createWeeklyChart();

    } catch (error) {
        console.error("Weekly chart error:", error);
    }
}

// =========================================
// POPULATE WEEK SELECTOR
// =========================================

function populateWeekSelector() {
    const weekSelector = document.getElementById("weekSelector");

    if (!weekSelector) {
        return;
    }

    weekSelector.innerHTML = "";

    const allWeeksOption = document.createElement("option");
    allWeeksOption.value = "all";
    allWeeksOption.textContent = "All Weeks";

    weekSelector.appendChild(allWeeksOption);

    weeklyData.labels.forEach((label, index) => {
        const option = document.createElement("option");

        option.value = index;
        option.textContent = label;

        weekSelector.appendChild(option);
    });

    weekSelector.value = selectedWeek;
}

// =========================================
// CREATE / UPDATE CHART
// =========================================

function createWeeklyChart() {
    const chartCanvas = document.getElementById("weeklyPerformanceChart");

    if (!chartCanvas) {
        return;
    }

    let labels = weeklyData.labels;
    let goalsScored = weeklyData.goalsScored;
    let goalsConceded = weeklyData.goalsConceded;
    let wins = weeklyData.wins;

    // Filter chart to selected week
    if (selectedWeek !== "all") {
        const index = Number(selectedWeek);

        labels = [weeklyData.labels[index]];
        goalsScored = [weeklyData.goalsScored[index]];
        goalsConceded = [weeklyData.goalsConceded[index]];
        wins = [weeklyData.wins[index]];
    }

    if (weeklyChart) {
        weeklyChart.destroy();
    }

    weeklyChart = new Chart(chartCanvas, {
        type: "line",

        data: {
            labels: labels,

            datasets: [
                {
                    label: "Goals Scored",
                    data: goalsScored,
                    borderColor: "#3498ff",
                    backgroundColor: "rgba(52, 152, 255, 0.15)",
                    borderWidth: 3,
                    tension: 0.3,
                    pointRadius: 4,
                    pointBackgroundColor: "#3498ff"
                },

                {
                    label: "Goals Conceded",
                    data: goalsConceded,
                    borderColor: "#ff3038",
                    backgroundColor: "rgba(255, 48, 56, 0.15)",
                    borderWidth: 3,
                    tension: 0.3,
                    pointRadius: 4,
                    pointBackgroundColor: "#ff3038"
                },

                {
                    label: "Wins",
                    data: wins,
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
// DATE FILTER BUTTON
// =========================================

const dateFilterButton = document.getElementById("dateFilterButton");
const dateFilterPanel = document.getElementById("dateFilterPanel");
const weekSelector = document.getElementById("weekSelector");
const resetWeekFilter = document.getElementById("resetWeekFilter");

dateFilterButton.addEventListener("click", () => {
    dateFilterPanel.hidden = !dateFilterPanel.hidden;

    dateFilterButton.classList.toggle("active", !dateFilterPanel.hidden);
});

weekSelector.addEventListener("change", () => {
    selectedWeek = weekSelector.value;
    createWeeklyChart();
});

resetWeekFilter.addEventListener("click", () => {
    selectedWeek = "all";
    weekSelector.value = "all";
    createWeeklyChart();
});

// =========================================
// START DASHBOARD
// =========================================

loadClub();
