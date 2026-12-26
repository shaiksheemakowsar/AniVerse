
const API_URL = "https://graphql.anilist.co";

let animeList = [];

let watchlist = JSON.parse(
    localStorage.getItem("aniverseWatchlist") || "[]"
);

// SAVE WATCHLIST
function saveWatchlist() {
    localStorage.setItem(
        "aniverseWatchlist",
        JSON.stringify(watchlist)
    );
}

// FETCH ANIME
async function loadAnime(search = "") {
    const container = document.getElementById("animeContainer");
    const loading = document.getElementById("loadingMessage");

    loading.textContent = "Finding cute anime for you... 🌸";
    container.innerHTML = "";

    const query = `
    query ($search: String) {
        Page(page: 1, perPage: 12) {
            media(
                search: $search,
                type: ANIME,
                sort: POPULARITY_DESC,
                isAdult: false
            ) {
                id
                title { romaji english }
                coverImage { large }
                episodes
                averageScore
                genres
                description(asHtml: false)
            }
        }
    }`;

    try {
        const response = await fetch(API_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                query,
                variables: { search: search || null }
            })
        });

        if (!response.ok) {
            throw new Error("Anime service unavailable");
        }

        const result = await response.json();
        animeList = result.data.Page.media;

        loading.textContent = animeList.length
            ? "Choose your next adventure! ✨"
            : "No anime found. Try another title!";

        animeList.forEach(anime => {
            const card = document.createElement("div");
            card.className = "anime-card";

            const info = document.createElement("div");
            info.className = "anime-info";

            const title = document.createElement("h3");
            title.textContent =
                anime.title.english || anime.title.romaji;

            const score = document.createElement("p");
            score.className = "anime-score";
            score.textContent = anime.averageScore
                ? `⭐ ${anime.averageScore / 10}/10`
                : "⭐ Not rated";

            const episodes = document.createElement("p");
            episodes.textContent =
                `Episodes: ${anime.episodes ?? "Unknown"}`;

            const addButton = document.createElement("button");
            addButton.className = "add-btn";
            addButton.textContent = "♡ Add to Watchlist";

            addButton.onclick = event => {
                event.stopPropagation();
                addToWatchlist(anime);
            };

            const poster = document.createElement("img");
            poster.src = anime.coverImage.large;
            poster.alt = title.textContent;
            poster.loading = "lazy";

            info.append(title, score, episodes, addButton);
            card.append(poster, info);

            card.onclick = () => showAnimeDetails(anime);

            container.appendChild(card);
        });

    } catch (error) {
        loading.textContent =
            "Couldn't load anime. Check your internet and try again.";
        console.error(error);
    }
}

// SEARCH
function searchAnime() {
    const search = document
        .getElementById("animeSearch")
        .value.trim();

    loadAnime(search);
}

// ADD ANIME
function addToWatchlist(anime) {
    const exists = watchlist.some(item => item.id === anime.id);

    if (exists) {
        alert("This anime is already in your watchlist! 💗");
        return;
    }

    watchlist.push({
        id: anime.id,
        title: anime.title.english || anime.title.romaji,
        image: anime.coverImage.large,
        episodes: anime.episodes || 0,
        progress: 0,
        status: "Plan to Watch"
    });

    saveWatchlist();
    renderWatchlist();
    updateStats();

    alert("Anime added to your watchlist! 🌸");
}

// DISPLAY WATCHLIST
function renderWatchlist() {
    const container =
        document.getElementById("watchlistContainer");

    container.innerHTML = "";

    if (watchlist.length === 0) {
        container.textContent = "Your watchlist is waiting for anime! ♡";
    }

    watchlist.forEach(item => {
        const card = document.createElement("div");
        card.className = "anime-card";

        const image = document.createElement("img");
        image.src = item.image;
        image.alt = item.title;

        const info = document.createElement("div");
        info.className = "anime-info";

        const title = document.createElement("h3");
        title.textContent = item.title;

        const status = document.createElement("select");
        status.className = "watch-status";

        ["Plan to Watch", "Watching", "Completed", "Dropped"]
            .forEach(value => {
                const option = document.createElement("option");
                option.value = value;
                option.textContent = value;
                option.selected = item.status === value;
                status.appendChild(option);
            });

        status.onchange = () => {
            item.status = status.value;
            saveWatchlist();
            renderWatchlist();
            updateStats();
        };

        const progress = document.createElement("input");
        progress.type = "number";
        progress.min = "0";
        progress.max = String(item.episodes || 9999);
        progress.value = item.progress;
        progress.placeholder = "Episodes watched";

        progress.onchange = () => {
            let value = Number(progress.value) || 0;
            value = Math.max(0, value);

            if (item.episodes) {
                value = Math.min(value, item.episodes);
            }

            item.progress = value;

            if (item.episodes && value >= item.episodes) {
                item.status = "Completed";
            } else if (value > 0 && item.status === "Plan to Watch") {
                item.status = "Watching";
            }

            saveWatchlist();
            renderWatchlist();
            updateStats();
        };

        const remove = document.createElement("button");
        remove.className = "add-btn";
        remove.textContent = "Remove ✕";

        remove.onclick = () => {
            watchlist = watchlist.filter(
                anime => anime.id !== item.id
            );

            saveWatchlist();
            renderWatchlist();
            updateStats();
        };

        info.append(title, status, progress, remove);
        card.append(image, info);
        container.appendChild(card);
    });
}

// DASHBOARD STATISTICS
function updateStats() {
    document.getElementById("watchingCount").textContent =
        watchlist.filter(a => a.status === "Watching").length;

    document.getElementById("completedCount").textContent =
        watchlist.filter(a => a.status === "Completed").length;

    document.getElementById("plannedCount").textContent =
        watchlist.filter(a => a.status === "Plan to Watch").length;

    document.getElementById("episodeCount").textContent =
        watchlist.reduce((total, a) => total + a.progress, 0);
}

// ANIME DETAILS POPUP
function showAnimeDetails(anime) {
    document.getElementById("modalImage").src =
        anime.coverImage.large;

    document.getElementById("modalTitle").textContent =
        anime.title.english || anime.title.romaji;

    document.getElementById("modalScore").textContent =
        `⭐ Score: ${anime.averageScore ? anime.averageScore / 10 : "Not rated"}`;

    document.getElementById("modalEpisodes").textContent =
        `Episodes: ${anime.episodes ?? "Unknown"}`;

    document.getElementById("modalGenres").textContent =
        `Genres: ${anime.genres.join(", ")}`;

    document.getElementById("modalDescription").textContent =
        anime.description
            ? anime.description.replace(/<[^>]*>/g, "")
            : "No description available.";

    const button = document.getElementById("modalAddButton");

    button.onclick = () => {
        addToWatchlist(anime);
        closeAnimeModal();
    };

    document.getElementById("animeModal").classList.add("active");
}

function closeAnimeModal() {
    document.getElementById("animeModal").classList.remove("active");
}

// CALENDAR
async function loadAnimeCalendar() {
    const container =
        document.getElementById("calendarContainer");

    container.innerHTML = "Loading upcoming anime... 🌸";

    const query = `
    query {
        Page(page: 1, perPage: 12) {
            media(
                type: ANIME,
                status: NOT_YET_RELEASED,
                sort: START_DATE,
                isAdult: false
            ) {
                title { romaji english }
                coverImage { large }
                startDate { year month day }
                episodes
            }
        }
    }`;

    try {
        const response = await fetch(API_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ query })
        });

        if (!response.ok) {
            throw new Error("Calendar unavailable");
        }

        const result = await response.json();
        const releases = result.data.Page.media;

        container.innerHTML = "";

        if (!releases.length) {
            container.textContent =
                "No upcoming releases found right now.";
            return;
        }

        releases.forEach(anime => {
            const card = document.createElement("div");
            card.className = "anime-card";

            const image = document.createElement("img");
            image.src = anime.coverImage.large;
            image.alt = anime.title.english || anime.title.romaji;

            const info = document.createElement("div");
            info.className = "anime-info";

            const title = document.createElement("h3");
            title.textContent =
                anime.title.english || anime.title.romaji;

            const date = document.createElement("p");
            const d = anime.startDate;

            date.textContent = d.year && d.month && d.day
                ? `Release: ${d.day}/${d.month}/${d.year}`
                : "Release date not announced";

            info.append(title, date);
            card.append(image, info);
            container.appendChild(card);
        });

    } catch (error) {
        container.textContent =
            "Couldn't load releases. Please try again later.";
        console.error(error);
    }
}

// EXPLORE BUTTON
function exploreAnime() {
    document.getElementById("discover").scrollIntoView({
        behavior: "smooth"
    });
}

// INITIALIZE
document.addEventListener("DOMContentLoaded", () => {
    renderWatchlist();
    updateStats();
    loadAnime();

    const modal = document.getElementById("animeModal");

    modal.addEventListener("click", event => {
        if (event.target === modal) {
            closeAnimeModal();
        }
    });

    document.getElementById("animeSearch").addEventListener(
        "keydown",
        event => {
            if (event.key === "Enter") {
                searchAnime();
            }
        }
    );
});
