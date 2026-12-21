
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

        // Official club statistics
        const games = Number(club.gamesPlayed) || 0;
        const wins = Number(club.wins) || 0;
        const goals = Number(club.goals) || 0;
        const goalsAgainst = Number(club.goalsAgainst ?? club.goalsConceded) || 0;
        const promotions = Number(club.promotions) || 0;
        const relegations = Number(club.relegations) || 0;

        // Calculated statistics
        const winRate = games > 0
            ? ((wins / games) * 100).toFixed(1)
            : "0.0";

        const goalsPerGame = games > 0
            ? (goals / games).toFixed(2)
            : "0.00";

        const goalDifference = goals - goalsAgainst;

        // Left-side cards
        document.getElementById("gamesPlayed").textContent = games;
        document.getElementById("winPercentage").textContent = `${winRate}%`;
        document.getElementById("goalsPerGame").textContent = goalsPerGame;

        // Bottom cards
        document.getElementById("bottomGamesPlayed").textContent = games;
        document.getElementById("goalDifference").textContent =
            goalDifference > 0 ? `+${goalDifference}` : goalDifference;

        document.getElementById("promotionRelegation").textContent =
            `${promotions} / ${relegations}`;

        // Load weekly chart data
        await loadWeeklyChart();

    } catch (error) {
        console.error("Dashboard error:", error);
    }
}

// =========================================
// WEEKLY PERFORMANCE CHART
// =========================================

let weeklyChart = null;

async function loadWeeklyChart() {
    const chartCanvas = document.getElementById("weeklyPerformanceChart");

    if (!chartCanvas) {
        return;
    }

    let labels = [];
    let goalsScored = [];
    let goalsConceded = [];
    let wins = [];

    try {
        // Expected weekly data from backend
        const response = await fetch(`${API_URL}/api/club/weekly-stats`);

        if (response.ok) {
            const result = await response.json();

            if (result.success && result.data) {
                labels = result.data.labels || [];
                goalsScored = result.data.goalsScored || [];
                goalsConceded = result.data.goalsConceded || [];
                wins = result.data.wins || [];
            }
        }
    } catch (error) {
        console.warn("Weekly chart data is not available yet.", error);
    }

    // Remove previous chart before creating a new one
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
                    borderColor: "#ff3038",
                    backgroundColor: "rgba(255, 48, 56, 0.15)",
                    borderWidth: 3,
                    tension: 0.3,
                    pointRadius: 4,
                    pointBackgroundColor: "#ff3038"
                },

                {
                    label: "Goals Conceded",
                    data: goalsConceded,
                    borderColor: "#aaaaaa",
                    backgroundColor: "rgba(170, 170, 170, 0.1)",
                    borderWidth: 3,
                    tension: 0.3,
                    pointRadius: 4,
                    pointBackgroundColor: "#aaaaaa"
                },

                {
                    label: "Wins",
                    data: wins,
                    borderColor: "#ffffff",
                    backgroundColor: "rgba(255, 255, 255, 0.1)",
                    borderWidth: 3,
                    tension: 0.3,
                    pointRadius: 4,
                    pointBackgroundColor: "#ffffff"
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
// START DASHBOARD
// =========================================

loadClub();
