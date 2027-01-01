
const API_URL = "https://pro-clubs-dashboard.onrender.com";

let players = [];

function number(value) {
    const result = Number(value);
    return Number.isFinite(result) ? result : 0;
}

function formatNumber(value) {
    return number(value).toLocaleString();
}

function getProName(player) {
    return player.proName || player.name || "Unknown Player";
}

function getOverall(player) {
    return number(player.proOverall ?? player.overall);
}

function getMatchRating(player) {
    return number(player.ratingAve);
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

function getInitials(name) {
    return String(name || "LT")
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map(part => part.charAt(0))
        .join("")
        .toUpperCase();
}

async function loadPlayerStats() {
    const tableBody = document.getElementById("playerTableBody");

    try {
        const response = await fetch(`${API_URL}/api/club/members`);
        if (!response.ok) throw new Error(`API returned status ${response.status}`);

        const result = await response.json();
        if (!result.success || !result.data?.members) {
            throw new Error("Player data was not returned correctly.");
        }

        players = result.data.members;
        if (!players.length) throw new Error("No club players were found.");

        populateLeaderboard(players);
        populatePlayerDropdown(players);
    } catch (error) {
        console.error("Error loading player statistics:", error);
        tableBody.innerHTML = `
            <tr><td colspan="14">
                Unable to load player statistics. Please refresh the page or try again later.
            </td></tr>`;
    }
}

// LEADERBOARD
function populateLeaderboard(playerList) {
    const tableBody = document.getElementById("playerTableBody");

    if (!playerList.length) {
        tableBody.innerHTML = `<tr><td colspan="14">No players found.</td></tr>`;
        return;
    }

    const sortedPlayers = [...playerList].sort(
        (a, b) => number(b.goals) - number(a.goals)
    );

    tableBody.innerHTML = sortedPlayers.map(player => `
        <tr>
            <td class="player-name-cell">${escapeHTML(getProName(player))}</td>
            <td>${escapeHTML(player.favoritePosition || "Unknown")}</td>
            <td>${formatNumber(player.gamesPlayed)}</td>
            <td>${formatNumber(player.manOfTheMatch)}</td>
            <td>${formatNumber(player.goals)}</td>
            <td>${formatNumber(player.assists)}</td>
            <td>${getOverall(player)}</td>
            <td>${getMatchRating(player).toFixed(1)}</td>
            <td>${formatNumber(player.passesMade)}</td>
            <td>${number(player.passSuccessRate)}%</td>
            <td>${formatNumber(player.tacklesMade)}</td>
            <td>${number(player.tackleSuccessRate)}%</td>
            <td>${number(player.shotSuccessRate)}%</td>
            <td>${formatNumber(player.redCards)}</td>
        </tr>
    `).join("");
}

// PLAYER SELECTOR
function populatePlayerDropdown(playerList) {
    const dropdown = document.getElementById("playerSelect");

    dropdown.innerHTML = `
        <option value="">Select a player...</option>
        ${playerList
            .slice()
            .sort((a, b) => getProName(a).localeCompare(getProName(b)))
            .map(player => `
                <option value="${escapeHTML(player.name)}">
                    ${escapeHTML(getProName(player))}
                </option>
            `).join("")}
    `;

    dropdown.addEventListener("change", function () {
        const selectedPlayer = players.find(player => player.name === this.value);

        if (selectedPlayer) {
            displayIndividualPlayer(selectedPlayer);
        } else {
            showPlayerPlaceholder();
        }
    });
}

function showPlayerPlaceholder() {
    document.getElementById("individualPlayerContent").innerHTML = `
        <div class="player-placeholder">
            <div class="placeholder-mark">LT</div>
            <h3>SELECT A PLAYER</h3>
            <p>Choose a player from the dropdown to view their statistics.</p>
        </div>`;
}

// INDIVIDUAL PLAYER DASHBOARD
function displayIndividualPlayer(player) {
    const content = document.getElementById("individualPlayerContent");

    const name = getProName(player);
    const position = player.favoritePosition || "Unknown";
    const nationality = player.nationality?.label || "Unknown";
    const overall = getOverall(player);
    const rating = getMatchRating(player);
    const apps = number(player.gamesPlayed);
    const winRate = number(player.winRate);
    const goals = number(player.goals);
    const assists = number(player.assists);
    const motm = number(player.manOfTheMatch);
    const goalContributions = goals + assists;

    content.innerHTML = `
        <div class="individual-player-content">

            <section class="player-profile-card">
                <div class="profile-identity">
                    <div class="player-avatar">${escapeHTML(getInitials(name))}</div>
                    <div class="profile-copy">
                        <span class="profile-eyebrow">LOWERTABLE MEN FC · PLAYER PROFILE</span>
                        <h2>${escapeHTML(name)}</h2>
                        <div class="profile-tags">
                            <span>${escapeHTML(position)}</span>
                            <span>${escapeHTML(nationality)}</span>
                            ${player.proHeight ? `<span>${escapeHTML(player.proHeight)}</span>` : ""}
                        </div>
                        <p class="profile-gamertag">Club account: ${escapeHTML(player.name || "Unknown")}</p>
                    </div>
                </div>
                <div class="profile-rating">
                    <span>PRO OVERALL</span>
                    <strong>${overall}</strong>
                    <small>EA Pro rating</small>
                </div>
            </section>

            <section class="player-quick-stats">
                ${createFeatureCard("APPEARANCES", formatNumber(apps), "Matches played", "apps")}
                ${createFeatureCard("GOALS", formatNumber(goals), "Total goals", "goals")}
                ${createFeatureCard("ASSISTS", formatNumber(assists), "Total assists", "assists")}
                ${createFeatureCard("MOTM", formatNumber(motm), "Man of the Match", "motm")}
            </section>

            <section class="individual-stat-section">
                <div class="stat-section-title">
                    <div><span class="section-kicker">ON THE PITCH</span><h3>PERFORMANCE OVERVIEW</h3></div>
                    <span class="section-index">01</span>
                </div>
                <div class="individual-stat-grid overview-stat-grid">
                    ${createStatCard("Win Rate", `${winRate}%`, "Matches won")}
                    ${createStatCard("Goal Contributions", formatNumber(goalContributions), "Goals + assists")}
                    ${createStatCard("Avg Match Rating", rating.toFixed(1), "Average player match rating")}
                    ${createStatCard("Red Cards", formatNumber(player.redCards), "Disciplinary record")}
                </div>
            </section>

            <section class="individual-stat-section">
                <div class="stat-section-title">
                    <div><span class="section-kicker">FINAL THIRD</span><h3>ATTACKING</h3></div>
                    <span class="section-index">02</span>
                </div>
                <div class="individual-stat-grid">
                    ${createStatCard("Goals", formatNumber(goals), "Career total")}
                    ${createStatCard("Assists", formatNumber(assists), "Career total")}
                    ${createStatCard("Shot Accuracy", `${number(player.shotSuccessRate)}%`, "Shots on target / accuracy", "progress")}
                    ${createStatCard("MOTM Awards", formatNumber(motm), "Man of the Match awards")}
                </div>
            </section>

            <section class="individual-stat-section">
                <div class="stat-section-title">
                    <div><span class="section-kicker">BUILD-UP PLAY</span><h3>PASSING</h3></div>
                    <span class="section-index">03</span>
                </div>
                <div class="individual-stat-grid">
                    ${createStatCard("Passes Made", formatNumber(player.passesMade), "Total completed passes")}
                    ${createStatCard("Pass Accuracy", `${number(player.passSuccessRate)}%`, "Passing success rate", "progress")}
                </div>
            </section>

            <section class="individual-stat-section">
                <div class="stat-section-title">
                    <div><span class="section-kicker">WITHOUT THE BALL</span><h3>DEFENDING</h3></div>
                    <span class="section-index">04</span>
                </div>
                <div class="individual-stat-grid">
                    ${createStatCard("Tackles Made", formatNumber(player.tacklesMade), "Total tackles")}
                    ${createStatCard("Tackle Accuracy", `${number(player.tackleSuccessRate)}%`, "Tackle success rate", "progress")}
                </div>
            </section>

            <section class="individual-stat-section pro-details-section">
                <div class="stat-section-title">
                    <div><span class="section-kicker">PLAYER DETAILS</span><h3>PRO INFORMATION</h3></div>
                    <span class="section-index">05</span>
                </div>
                <div class="individual-stat-grid">
                    ${createStatCard("Pro Overall", overall, "EA Pro rating")}
                    ${createStatCard("Height", player.proHeight || "Unknown", "Player build")}
                    ${createStatCard("Playing Style", player.proStyle || "Unknown", "Pro style")}
                </div>
            </section>

            <p class="player-data-note">Statistics reflect the player data currently returned by the club database.</p>
        </div>
    `;
}

function createFeatureCard(label, value, description, type) {
    return `
        <div class="player-feature-card feature-${type}">
            <span>${escapeHTML(label)}</span>
            <strong>${escapeHTML(value)}</strong>
            <small>${escapeHTML(description)}</small>
        </div>`;
}

function createStatCard(label, value, description = "", type = "") {
    const numericValue = number(String(value).replace("%", ""));
    const isProgress = type === "progress" && String(value).includes("%");
    const width = Math.max(0, Math.min(100, numericValue));

    return `
        <div class="individual-stat-card ${isProgress ? "has-progress" : ""}">
            <span>${escapeHTML(label)}</span>
            <strong>${escapeHTML(value ?? 0)}</strong>
            ${description ? `<small>${escapeHTML(description)}</small>` : ""}
            ${isProgress ? `<div class="stat-progress-track"><div class="stat-progress-fill" style="width:${width}%"></div></div>` : ""}
        </div>`;
}

// SWITCH BETWEEN VIEWS
function showPlayerView(view) {
    const leaderboardView = document.getElementById("leaderboardView");
    const individualView = document.getElementById("individualView");
    const leaderboardTab = document.getElementById("leaderboardTab");
    const individualTab = document.getElementById("individualTab");

    const isIndividual = view === "individual";
    leaderboardView.style.display = isIndividual ? "none" : "block";
    individualView.style.display = isIndividual ? "block" : "none";
    leaderboardTab.classList.toggle("active", !isIndividual);
    individualTab.classList.toggle("active", isIndividual);
}

// LEADERBOARD SEARCH
document.getElementById("playerSearch").addEventListener("input", function () {
    const searchTerm = this.value.toLowerCase().trim();
    const filteredPlayers = players.filter(player =>
        getProName(player).toLowerCase().includes(searchTerm) ||
        String(player.name || "").toLowerCase().includes(searchTerm)
    );
    populateLeaderboard(filteredPlayers);
});

document.addEventListener("DOMContentLoaded", loadPlayerStats);
