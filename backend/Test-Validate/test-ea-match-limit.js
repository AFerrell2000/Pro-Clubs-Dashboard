
const url = new URL(
    "https://proclubs.ea.com/api/fc/clubs/matches"
);

url.search = new URLSearchParams({
    clubIds: "1334391",
    platform: "common-gen5",
    matchType: "leagueMatch",
    maxResultCount: "50"
}).toString();

async function testMatchLimit() {
    try {
        console.log("Testing EA match history directly...");
        console.log("Requested matches: 50");

        const response = await fetch(url);

        console.log("HTTP Status:", response.status);

        if (!response.ok) {
            console.log("EA rejected the request.");
            console.log(await response.text());
            return;
        }

        const data = await response.json();

        const matches = Array.isArray(data)
            ? data
            : data.matches ?? data.data ?? [];

        console.log("Matches returned:", matches.length);

        if (matches.length > 0) {
            const dates = matches
                .map(match => match.timestamp)
                .filter(Boolean)
                .sort((a, b) => a - b);

            console.log(
                "Oldest match:",
                new Date(dates[0] * 1000).toLocaleString()
            );

            console.log(
                "Newest match:",
                new Date(dates[dates.length - 1] * 1000).toLocaleString()
            );
        }

    } catch (error) {
        console.error("Test failed:", error.message);
    }
}

testMatchLimit();
