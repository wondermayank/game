const genreNames = ["Arcade", "Puzzle", "Racing", "Sports", "Strategy", "Action", "Adventure", "Board"];
const titleSeeds = [
  "Sky", "Neon", "Turbo", "Crystal", "Pixel", "Rocket", "Ocean", "Storm",
  "Metro", "Galaxy", "Frost", "Solar", "Jungle", "Cyber", "Desert", "Aqua",
  "Shadow", "Cloud", "Laser", "Moon", "River", "Comet", "Arena", "Vector",
  "Quest", "Drift", "Dash", "Tower"
];
const titleEnds = [
  "Runner", "Blitz", "Match", "Rally", "League", "Tactics", "Clash", "Maze",
  "Strike", "Jump", "Cards", "Quest", "Rush", "Circuit", "Blocks", "Guard",
  "Racer", "Bowl", "Defense", "Raid", "Pong", "Questline", "Sprint", "Duel",
  "Voyage", "Arcade", "Legends", "Break"
];
const controls = {
  mobile: ["Touch", "Portrait", "Landscape"],
  pc: ["Keyboard", "Mouse", "Controller"],
  both: ["Touch", "Keyboard", "Mouse"]
};
const gradients = [
  "linear-gradient(135deg, #28a8ed, #86ddff)",
  "linear-gradient(135deg, #23b2c6, #b2f4ff)",
  "linear-gradient(135deg, #4787ee, #8bd8ff)",
  "linear-gradient(135deg, #1193d4, #d9f7ff)",
  "linear-gradient(135deg, #2cc6ef, #f7fdff)",
  "linear-gradient(135deg, #0873b4, #7bd2fb)"
];

const state = {
  query: "",
  platform: "all",
  genre: "all",
  favorites: new Set(JSON.parse(localStorage.getItem("cloudplay-favorites") || "[]"))
};

const games = Array.from({ length: 224 }, (_, index) => {
  const genre = genreNames[index % genreNames.length];
  const platform = index % 5 === 0 ? "mobile" : index % 4 === 0 ? "pc" : "both";
  const name = `${titleSeeds[index % titleSeeds.length]} ${titleEnds[(index * 7) % titleEnds.length]}`;
  const id = `${name}-${index + 1}`.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const support = platform === "both" ? ["Mobile", "PC", ...controls.both] : platform === "mobile" ? ["Mobile", ...controls.mobile] : ["PC", ...controls.pc];

  return {
    id,
    name: `${name} ${index + 1}`,
    genre,
    platform,
    support,
    players: index % 7 === 0 ? "1-4 players" : index % 3 === 0 ? "2 players" : "1 player",
    rating: (4 + ((index * 13) % 10) / 10).toFixed(1),
    minutes: 3 + (index % 18),
    gradient: gradients[index % gradients.length],
    icon: iconForGenre(genre)
  };
});

const gameGrid = document.querySelector("#gameGrid");
const searchInput = document.querySelector("#searchInput");
const genreSelect = document.querySelector("#genreSelect");
const visibleCount = document.querySelector("#visibleCount");
const totalGames = document.querySelector("#totalGames");
const supportSummary = document.querySelector("#supportSummary");
const dialog = document.querySelector("#gameDialog");
const dialogContent = document.querySelector("#dialogContent");
const installButton = document.querySelector("#installButton");
let installPrompt;

totalGames.textContent = games.length;
genreNames.forEach((genre) => {
  const option = document.createElement("option");
  option.value = genre;
  option.textContent = genre;
  genreSelect.appendChild(option);
});

searchInput.addEventListener("input", (event) => {
  state.query = event.target.value.trim().toLowerCase();
  render();
});

genreSelect.addEventListener("change", (event) => {
  state.genre = event.target.value;
  render();
});

document.querySelectorAll("[data-platform]").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll("[data-platform]").forEach((item) => item.classList.remove("is-active"));
    button.classList.add("is-active");
    state.platform = button.dataset.platform;
    render();
  });
});

document.querySelector("#randomButton").addEventListener("click", () => {
  const pool = filteredGames();
  const game = pool[Math.floor(Math.random() * pool.length)] || games[0];
  openGame(game);
});

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  installPrompt = event;
  installButton.hidden = false;
});

installButton.addEventListener("click", async () => {
  if (!installPrompt) return;
  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = null;
  installButton.hidden = true;
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js");
  });
}

function filteredGames() {
  return games.filter((game) => {
    const matchesSearch = !state.query || `${game.name} ${game.genre} ${game.support.join(" ")}`.toLowerCase().includes(state.query);
    const matchesGenre = state.genre === "all" || game.genre === state.genre;
    const matchesPlatform = state.platform === "all" || game.platform === state.platform || (state.platform !== "both" && game.platform === "both");
    return matchesSearch && matchesGenre && matchesPlatform;
  });
}

function render() {
  const list = filteredGames();
  visibleCount.textContent = list.length;
  supportSummary.textContent = state.platform === "all"
    ? "Every game lists mobile and PC support."
    : `Showing games that support ${state.platform}.`;

  gameGrid.innerHTML = list.map((game) => `
    <article class="game-card" style="--thumb: ${game.gradient}">
      <div class="thumb" aria-hidden="true">${game.icon}</div>
      <div class="game-card-body">
        <div class="game-title-row">
          <h2>${game.name}</h2>
          <button class="favorite-button ${state.favorites.has(game.id) ? "is-on" : ""}" type="button" data-favorite="${game.id}" title="Favorite ${game.name}">★</button>
        </div>
        <p class="meta">${game.genre} · ${game.players} · ${game.minutes} min · ${game.rating}/5</p>
        <div class="badges">
          ${game.support.map((item) => `<span class="badge">${item}</span>`).join("")}
        </div>
        <div class="card-actions">
          <button class="play-button" type="button" data-open="${game.id}">Open Game</button>
          <span class="badge">${game.platform === "both" ? "Mobile + PC" : game.platform.toUpperCase()}</span>
        </div>
      </div>
    </article>
  `).join("");

  gameGrid.querySelectorAll("[data-open]").forEach((button) => {
    button.addEventListener("click", () => openGame(games.find((game) => game.id === button.dataset.open)));
  });

  gameGrid.querySelectorAll("[data-favorite]").forEach((button) => {
    button.addEventListener("click", () => {
      const id = button.dataset.favorite;
      state.favorites.has(id) ? state.favorites.delete(id) : state.favorites.add(id);
      localStorage.setItem("cloudplay-favorites", JSON.stringify([...state.favorites]));
      render();
    });
  });
}

function openGame(game) {
  dialogContent.innerHTML = `
    <div class="dialog-hero" style="--thumb: ${game.gradient}">
      <h2>${game.name}</h2>
    </div>
    <div class="dialog-body">
      <div class="badges">${game.support.map((item) => `<span class="badge">${item}</span>`).join("")}</div>
      <p>${game.name} is listed as a ${game.genre.toLowerCase()} game with ${game.players}, an average session of ${game.minutes} minutes, and support tuned for ${game.platform === "both" ? "mobile and PC" : game.platform} players.</p>
      <div class="demo-stage" aria-label="Playable tap demo">
        <button class="demo-target" type="button" autofocus aria-label="Collect point">+1</button>
      </div>
      <div class="demo-score">
        <span>Tap, click, or press Space to score.</span>
        <strong>Score: <span id="demoScore">0</span></strong>
      </div>
    </div>
  `;
  dialog.showModal();
  startDemo();
}

function startDemo() {
  const stage = dialogContent.querySelector(".demo-stage");
  const target = dialogContent.querySelector(".demo-target");
  const score = dialogContent.querySelector("#demoScore");
  let points = 0;

  const moveTarget = () => {
    const maxX = Math.max(stage.clientWidth - target.clientWidth - 8, 8);
    const maxY = Math.max(stage.clientHeight - target.clientHeight - 8, 8);
    target.style.left = `${8 + Math.random() * maxX}px`;
    target.style.top = `${8 + Math.random() * maxY}px`;
  };

  const collect = () => {
    points += 1;
    score.textContent = points;
    moveTarget();
  };

  target.addEventListener("click", collect);
  target.addEventListener("keydown", (event) => {
    if (event.code === "Space" || event.code === "Enter") {
      event.preventDefault();
      collect();
    }
  });
}

function iconForGenre(genre) {
  const common = 'viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg"';
  const icons = {
    Arcade: `<svg ${common}><rect x="29" y="20" width="62" height="82" rx="12" fill="white"/><rect x="39" y="32" width="42" height="28" rx="5" fill="#58bff5"/><circle cx="48" cy="77" r="7" fill="#189ce0"/><path d="M68 73h18M77 64v18" stroke="#189ce0" stroke-width="7" stroke-linecap="round"/></svg>`,
    Puzzle: `<svg ${common}><path d="M33 27h24v18a9 9 0 1 0 8 0V27h22v66H33V71h18a9 9 0 1 0 0-8H33V27Z" fill="white"/></svg>`,
    Racing: `<svg ${common}><path d="M22 70c8-25 16-36 38-36s30 11 38 36l5 1v17H17V71l5-1Z" fill="white"/><circle cx="40" cy="88" r="9" fill="#189ce0"/><circle cx="80" cy="88" r="9" fill="#189ce0"/><path d="M43 57h34" stroke="#58bff5" stroke-width="8" stroke-linecap="round"/></svg>`,
    Sports: `<svg ${common}><circle cx="60" cy="60" r="38" fill="white"/><path d="M25 62c23-9 45-9 70 0M60 22c11 22 11 52 0 76M35 35c16 18 35 36 50 50" stroke="#189ce0" stroke-width="6" stroke-linecap="round"/></svg>`,
    Strategy: `<svg ${common}><path d="M34 91h52l-9-45H43l-9 45Z" fill="white"/><path d="M49 46V26h22v20M42 91h36" stroke="#189ce0" stroke-width="7" stroke-linecap="round"/></svg>`,
    Action: `<svg ${common}><path d="M60 18l9 29 31-1-25 18 10 30-25-18-25 18 10-30-25-18 31 1 9-29Z" fill="white"/></svg>`,
    Adventure: `<svg ${common}><path d="M22 91l25-62 19 38 12-20 20 44H22Z" fill="white"/><circle cx="82" cy="31" r="10" fill="#dff5ff"/></svg>`,
    Board: `<svg ${common}><rect x="27" y="27" width="66" height="66" rx="8" fill="white"/><path d="M49 27v66M71 27v66M27 49h66M27 71h66" stroke="#189ce0" stroke-width="5"/></svg>`
  };
  return icons[genre];
}

render();
