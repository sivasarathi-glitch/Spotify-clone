/* ==========================================
   SPOTIFY RED CLONE - ENGINE & STATE LOGIC
   ========================================== */

// 1. Song Database (incorporates provided Cloudinary links)
const songs = [
  {
    id: "song-1",
    title: "Silu Silu",
    artist: "S. P. Balasubrahmanyam",
    album: "Silu Silu Single",
    cover: "assets/cover_silu_silu.png",
    url: "https://res.cloudinary.com/dusxzk4re/video/upload/v1781244468/03_Silu_Silu_uztd4k.wav",
    duration: "5:19" // approximate length based on bitrate/size
  },
  {
    id: "song-2",
    title: "Muzhumathy",
    artist: "S. P. Balasubrahmanyam",
    album: "Muzhumathy Soundtrack",
    cover: "assets/cover_muzhumathy.png",
    url: "https://res.cloudinary.com/dusxzk4re/video/upload/v1781244351/02_-_Muzhumathy_kch5yy.wav",
    duration: "5:16"
  },
  {
    id: "song-3",
    title: "Muzhumathy (Flute)",
    artist: "Flute Instrumental",
    album: "Muzhumathy Instrumentals",
    cover: "assets/cover_muzhumathy_flute.png",
    url: "https://res.cloudinary.com/dusxzk4re/video/upload/v1781244369/06_-_Muzhumathy_Flute_ogvldo.wav",
    duration: "5:16"
  }
];

// Predefined Playlists Data
const playlists = {
  "liked": {
    id: "liked",
    name: "Liked Songs",
    desc: "Your personal library of favorite tunes.",
    cover: "assets/cover_muzhumathy.png", // fallback or heart gradient icon
    isLikedPlaylist: true,
    songs: [] // populated dynamically from state
  },
  "tamil-hits": {
    id: "tamil-hits",
    name: "Tamil Hits 2026",
    desc: "The ultimate selection of vocal gems featuring S. P. Balasubrahmanyam.",
    cover: "assets/cover_silu_silu.png",
    songs: ["song-1", "song-2"]
  },
  "flute-classics": {
    id: "flute-classics",
    name: "Relaxing Flute Classics",
    desc: "Serene bamboo flute instrumentals for focus and relaxation.",
    cover: "assets/cover_muzhumathy_flute.png",
    songs: ["song-3"]
  },
  "daily-mix": {
    id: "daily-mix",
    name: "Daily Mix 1",
    desc: "A custom mix of vocals and instrumentals crafted just for you.",
    cover: "assets/cover_muzhumathy.png",
    songs: ["song-1", "song-2", "song-3"]
  }
};

// 2. Application State Variables
let currentPlaylist = [...songs];
let currentPlaylistId = "all";
let viewedPlaylistId = "home";
let currentTrackIndex = -1;
let isPlaying = false;
let isShuffle = false;
let isRepeat = "none"; // "none" | "one" | "all"
let likedSongIds = ["song-2"]; // Muzhumathy liked by default

// Audio Engine Instance
const audio = new Audio();
audio.volume = 0.7; // default volume 70%

// History navigation stacks
let navigationHistory = ["home"];
let historyIndex = 0;

// Initialize Lucide Icons helper
function updateIcons() {
  if (window.lucide) {
    window.lucide.createIcons();
  }
}

// 3. Document Ready Initialization
document.addEventListener("DOMContentLoaded", () => {
  setGreeting();
  populateHomeGrids();
  setupNavigation();
  setupSearch();
  setupAudioListeners();
  setupPlayerControls();
  
  // Register click handlers for sidebar buttons
  document.querySelector(".create-playlist-btn").addEventListener("click", () => {
    alert("Spotify Premium required to create new playlists. Enjoy our pre-curated Red playlists!");
  });
  
  // Click handler for sidebar Liked Songs
  document.getElementById("liked-songs-sidebar-btn").addEventListener("click", () => {
    loadPlaylistView("liked");
  });
  
  // Bind sidebar playlists
  document.querySelectorAll(".sidebar-playlist-item").forEach(item => {
    item.addEventListener("click", (e) => {
      const playlistId = e.currentTarget.getAttribute("data-playlist-id");
      loadPlaylistView(playlistId);
    });
  });
  
  // Setup back/forward history buttons
  document.getElementById("back-nav-btn").addEventListener("click", navigateBack);
  document.getElementById("forward-nav-btn").addEventListener("click", navigateForward);

  // Initial icon render
  updateIcons();
});

// Calculate Greeting based on Hour
function setGreeting() {
  const greetingEl = document.getElementById("greeting-title");
  if (!greetingEl) return;
  
  const hour = new Date().getHours();
  let greeting = "Good evening";
  
  if (hour < 12) {
    greeting = "Good morning";
  } else if (hour < 17) {
    greeting = "Good afternoon";
  }
  greetingEl.textContent = greeting;
}

// 4. Tab Navigation and Content Switching
function setupNavigation() {
  const navItems = document.querySelectorAll(".nav-item");
  navItems.forEach(item => {
    item.addEventListener("click", () => {
      const target = item.getAttribute("data-target");
      navigateToSection(target);
    });
  });
  
  // Logo redirect to Home
  document.getElementById("logo-link").addEventListener("click", (e) => {
    e.preventDefault();
    navigateToSection("home");
  });
}

function navigateToSection(targetSectionId, pushToHistory = true) {
  // Update Active navigation item
  document.querySelectorAll(".nav-item").forEach(item => {
    if (item.getAttribute("data-target") === targetSectionId) {
      item.classList.add("active");
    } else {
      item.classList.remove("active");
    }
  });
  
  // Manage search input header visibility
  const searchInputContainer = document.getElementById("header-search-container");
  if (targetSectionId === "search") {
    searchInputContainer.classList.add("active");
    document.getElementById("search-input").focus();
  } else {
    searchInputContainer.classList.remove("active");
  }

  // Deactivate active sidebar playlists styling
  document.querySelectorAll(".sidebar-playlist-item").forEach(item => {
    item.classList.remove("active");
  });
  
  // Hide all panels, show target
  document.querySelectorAll(".content-pane").forEach(pane => {
    pane.classList.remove("active");
  });
  
  const targetPane = document.getElementById(`${targetSectionId}-section`);
  if (targetPane) {
    targetPane.classList.add("active");
  }
  
  // Populate library if active
  if (targetSectionId === "library") {
    populateLibraryView();
  }

  // Keep history track
  if (pushToHistory) {
    // If we were inside the history stack and navigated, slice off forward history
    navigationHistory = navigationHistory.slice(0, historyIndex + 1);
    navigationHistory.push(targetSectionId);
    historyIndex = navigationHistory.length - 1;
    updateHistoryButtons();
  }
}

// Page history controls
function updateHistoryButtons() {
  const backBtn = document.getElementById("back-nav-btn");
  const forwardBtn = document.getElementById("forward-nav-btn");
  
  backBtn.disabled = historyIndex === 0;
  forwardBtn.disabled = historyIndex === navigationHistory.length - 1;
}

function navigateBack() {
  if (historyIndex > 0) {
    historyIndex--;
    const previousView = navigationHistory[historyIndex];
    if (previousView.startsWith("playlist:")) {
      const playlistId = previousView.split(":")[1];
      loadPlaylistView(playlistId, false);
    } else {
      navigateToSection(previousView, false);
    }
    updateHistoryButtons();
  }
}

function navigateForward() {
  if (historyIndex < navigationHistory.length - 1) {
    historyIndex++;
    const nextView = navigationHistory[historyIndex];
    if (nextView.startsWith("playlist:")) {
      const playlistId = nextView.split(":")[1];
      loadPlaylistView(playlistId, false);
    } else {
      navigateToSection(nextView, false);
    }
    updateHistoryButtons();
  }
}


// 5. Populate Dashboard Content
function populateHomeGrids() {
  const quickGrid = document.getElementById("quick-play-grid");
  const madeForYouGrid = document.getElementById("made-for-you-grid");
  const recentlyPlayedGrid = document.getElementById("recently-played-grid");
  
  if (!quickGrid || !madeForYouGrid || !recentlyPlayedGrid) return;
  
  quickGrid.innerHTML = "";
  madeForYouGrid.innerHTML = "";
  recentlyPlayedGrid.innerHTML = "";
  
  // Render Quick Play cards (6 items)
  // Let's create 6 items using our tracks and playlists
  const quickItems = [
    { type: "song", id: "song-1", name: "Silu Silu", cover: "assets/cover_silu_silu.png" },
    { type: "song", id: "song-2", name: "Muzhumathy", cover: "assets/cover_muzhumathy.png" },
    { type: "song", id: "song-3", name: "Muzhumathy (Flute)", cover: "assets/cover_muzhumathy_flute.png" },
    { type: "playlist", id: "tamil-hits", name: "Tamil Hits 2026", cover: "assets/cover_silu_silu.png" },
    { type: "playlist", id: "flute-classics", name: "Relaxing Flute", cover: "assets/cover_muzhumathy_flute.png" },
    { type: "playlist", id: "daily-mix", name: "Daily Mix 1", cover: "assets/cover_muzhumathy.png" }
  ];
  
  quickItems.forEach(item => {
    const card = document.createElement("div");
    card.className = "quick-card";
    card.innerHTML = `
      <img src="${item.cover}" alt="${item.name}" class="quick-card-img">
      <span class="quick-card-title">${item.name}</span>
      <div class="quick-play-btn-overlay">
        <i data-lucide="play" fill="#000" stroke="none" size="20"></i>
      </div>
    `;
    
    // Play directly on hover play overlay click
    card.querySelector(".quick-play-btn-overlay").addEventListener("click", (e) => {
      e.stopPropagation();
      if (item.type === "song") {
        playSingleSong(item.id);
      } else {
        playPlaylistImmediately(item.id);
      }
    });
    
    // Load detail view on card body click
    card.addEventListener("click", () => {
      if (item.type === "song") {
        playSingleSong(item.id);
      } else {
        loadPlaylistView(item.id);
      }
    });
    
    quickGrid.appendChild(card);
  });
  
  // Made For You Row (Album cards)
  Object.keys(playlists).forEach(key => {
    if (key === "liked") return; // skip liked in this row
    const p = playlists[key];
    const card = document.createElement("div");
    card.className = "album-card";
    card.innerHTML = `
      <div class="album-card-img-wrapper">
        <img src="${p.cover}" alt="${p.name}" class="album-card-img">
        <div class="album-play-btn-overlay">
          <i data-lucide="play" fill="#000" stroke="none" size="20"></i>
        </div>
      </div>
      <div class="album-card-title">${p.name}</div>
      <div class="album-card-desc">${p.desc}</div>
    `;
    
    card.querySelector(".album-play-btn-overlay").addEventListener("click", (e) => {
      e.stopPropagation();
      playPlaylistImmediately(p.id);
    });
    
    card.addEventListener("click", () => {
      loadPlaylistView(p.id);
    });
    
    madeForYouGrid.appendChild(card);
  });
  
  // Recently Played Row (contains standard songs)
  songs.forEach(song => {
    const card = document.createElement("div");
    card.className = "album-card";
    card.innerHTML = `
      <div class="album-card-img-wrapper">
        <img src="${song.cover}" alt="${song.title}" class="album-card-img">
        <div class="album-play-btn-overlay">
          <i data-lucide="play" fill="#000" stroke="none" size="20"></i>
        </div>
      </div>
      <div class="album-card-title">${song.title}</div>
      <div class="album-card-desc">Song • ${song.artist}</div>
    `;
    
    card.querySelector(".album-play-btn-overlay").addEventListener("click", (e) => {
      e.stopPropagation();
      playSingleSong(song.id);
    });
    
    card.addEventListener("click", () => {
      playSingleSong(song.id);
    });
    
    recentlyPlayedGrid.appendChild(card);
  });
  
  updateIcons();
}

// 6. Populate Library Page View
function populateLibraryView() {
  const libGrid = document.getElementById("library-grid");
  if (!libGrid) return;
  libGrid.innerHTML = "";
  
  // Render Liked Songs playlist tile
  const likedCard = document.createElement("div");
  likedCard.className = "album-card";
  likedCard.style.background = "linear-gradient(135deg, #FF1E40, #5c0014)";
  
  // calculate liked song count
  const likedCount = likedSongIds.length;
  likedCard.innerHTML = `
    <div class="album-card-img-wrapper" style="background: none; display: flex; align-items: center; justify-content: center;">
      <i data-lucide="heart" size="64" fill="#fff" stroke="none"></i>
    </div>
    <div class="album-card-title" style="margin-top: 16px;">Liked Songs</div>
    <div class="album-card-desc" style="color: #eee;">${likedCount} song${likedCount === 1 ? '' : 's'}</div>
  `;
  
  likedCard.addEventListener("click", () => {
    loadPlaylistView("liked");
  });
  
  libGrid.appendChild(likedCard);
  
  // Render other playlists
  Object.keys(playlists).forEach(key => {
    if (key === "liked") return;
    const p = playlists[key];
    const card = document.createElement("div");
    card.className = "album-card";
    card.innerHTML = `
      <div class="album-card-img-wrapper">
        <img src="${p.cover}" alt="${p.name}" class="album-card-img">
      </div>
      <div class="album-card-title">${p.name}</div>
      <div class="album-card-desc">Playlist • Spotify</div>
    `;
    card.addEventListener("click", () => {
      loadPlaylistView(p.id);
    });
    libGrid.appendChild(card);
  });
  
  updateIcons();
}


// 7. Load Playlist Detail Viewer
function loadPlaylistView(playlistId, pushToHistory = true) {
  viewedPlaylistId = playlistId;
  
  // Sync sidebar active highlight
  document.querySelectorAll(".sidebar-playlist-item").forEach(item => {
    if (item.getAttribute("data-playlist-id") === playlistId) {
      item.classList.add("active");
    } else {
      item.classList.remove("active");
    }
  });
  
  // Get/Assemble Playlist Details
  let playlistData = null;
  let playlistTracks = [];
  
  if (playlistId === "liked") {
    playlistData = playlists["liked"];
    playlistTracks = songs.filter(s => likedSongIds.includes(s.id));
    playlistData.songs = playlistTracks.map(s => s.id);
    
    // Heart gradient style header
    playlistData.coverStyle = "linear-gradient(135deg, #FF1E40, #5c0014)";
    playlistData.isGradient = true;
  } else {
    playlistData = playlists[playlistId];
    playlistTracks = songs.filter(s => playlistData.songs.includes(s.id));
  }
  
  if (!playlistData) return;
  
  // Deactivate navigation active status
  document.querySelectorAll(".nav-item").forEach(item => item.classList.remove("active"));
  document.getElementById("header-search-container").classList.remove("active");
  
  // Show detail viewer pane
  document.querySelectorAll(".content-pane").forEach(pane => pane.classList.remove("active"));
  const detailPane = document.getElementById("playlist-detail-section");
  detailPane.classList.add("active");
  
  // Render Playlist Header Content
  const headerContainer = document.getElementById("playlist-header-container");
  
  let coverHtml = "";
  if (playlistData.isGradient) {
    coverHtml = `<div class="playlist-header-cover" style="background: ${playlistData.coverStyle}; display: flex; align-items: center; justify-content: center;"><i data-lucide="heart" size="90" fill="#fff" stroke="none"></i></div>`;
  } else {
    coverHtml = `<img src="${playlistData.cover}" class="playlist-header-cover" alt="${playlistData.name}">`;
  }
  
  // calculate duration sum
  let totalMin = 0;
  let totalSec = 0;
  playlistTracks.forEach(s => {
    const [m, sec] = s.duration.split(":").map(Number);
    totalMin += m;
    totalSec += sec;
  });
  totalMin += Math.floor(totalSec / 60);
  totalSec = totalSec % 60;
  
  const statsString = `${playlistTracks.length} song${playlistTracks.length === 1 ? '' : 's'}, about ${totalMin} min ${totalSec} sec`;
  
  headerContainer.innerHTML = `
    ${coverHtml}
    <div class="playlist-header-details">
      <span class="playlist-type">Playlist</span>
      <h1 class="playlist-name">${playlistData.name}</h1>
      <span class="playlist-desc">${playlistData.desc}</span>
      <div class="playlist-metadata">
        <img class="playlist-metadata-owner-img" src="https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=80&h=80&q=80" alt="Owner">
        <span class="playlist-metadata-owner">Sivasarathi</span>
        <span class="playlist-metadata-dot">•</span>
        <span class="playlist-metadata-stats">${statsString}</span>
      </div>
    </div>
  `;
  
  // Render table track listing
  const tableBody = document.getElementById("playlist-tracks-body");
  tableBody.innerHTML = "";
  
  if (playlistTracks.length === 0) {
    tableBody.innerHTML = `
      <tr>
        <td colspan="5" style="text-align: center; padding: 40px 0; color: var(--text-muted);">
          No songs in this playlist yet. Add songs by clicking the heart button on tracks.
        </td>
      </tr>
    `;
  } else {
    playlistTracks.forEach((track, index) => {
      // check if it's currently loaded
      const isCurrentSong = currentPlaylistId === playlistId && currentTrackIndex === index && songs[currentTrackIndex]?.id === track.id;
      
      const tr = document.createElement("tr");
      tr.className = `tracks-table-row ${isCurrentSong ? 'active' : ''}`;
      tr.innerHTML = `
        <td class="col-num">
          <span class="col-num-text">${index + 1}</span>
          <span class="col-num-play-icon">
            <i data-lucide="${isCurrentSong && isPlaying ? 'pause' : 'play'}" size="14" fill="${isCurrentSong ? 'var(--spotify-red)' : '#fff'}" stroke="none"></i>
          </span>
        </td>
        <td class="col-title">
          <img src="${track.cover}" alt="${track.title}" class="col-title-img">
          <div class="col-title-info">
            <span class="col-track-name">${track.title}</span>
            <span class="col-track-artist">${track.artist}</span>
          </div>
        </td>
        <td class="col-album">${track.album}</td>
        <td class="col-date">Jun 12, 2026</td>
        <td class="col-duration">${track.duration}</td>
      `;
      
      tr.addEventListener("click", () => {
        playTrackInPlaylist(playlistId, index);
      });
      
      tableBody.appendChild(tr);
    });
  }
  
  // Sync detail header play button icon
  syncPlaylistHeroPlayButton();
  
  // Sync detail header like status
  const heroLikeBtn = document.getElementById("playlist-hero-like-btn");
  if (playlistId === "liked") {
    heroLikeBtn.style.display = "none";
  } else {
    heroLikeBtn.style.display = "block";
    heroLikeBtn.classList.remove("active");
  }
  
  if (pushToHistory) {
    navigationHistory = navigationHistory.slice(0, historyIndex + 1);
    navigationHistory.push(`playlist:${playlistId}`);
    historyIndex = navigationHistory.length - 1;
    updateHistoryButtons();
  }
  
  updateIcons();
}

// Sync playlist play/pause banner icon
function syncPlaylistHeroPlayButton() {
  const playBtn = document.getElementById("playlist-hero-play-btn");
  if (!playBtn) return;
  
  const isThisPlaylistRunning = (currentPlaylistId === viewedPlaylistId);
  
  if (isThisPlaylistRunning && isPlaying) {
    playBtn.innerHTML = `<i data-lucide="pause" fill="#000" stroke="none" size="24"></i>`;
  } else {
    playBtn.innerHTML = `<i data-lucide="play" fill="#000" stroke="none" size="24"></i>`;
  }
  updateIcons();
}


// 8. Search Input and Results Rendering
function setupSearch() {
  const searchInput = document.getElementById("search-input");
  const clearBtn = document.getElementById("clear-search-btn");
  
  if (!searchInput || !clearBtn) return;
  
  searchInput.addEventListener("input", (e) => {
    const query = e.target.value.trim().toLowerCase();
    
    if (query.length > 0) {
      clearBtn.classList.add("visible");
      renderSearchResults(query);
    } else {
      clearBtn.classList.remove("visible");
      document.getElementById("search-results-view").style.display = "none";
      document.getElementById("search-categories-view").style.display = "block";
    }
  });
  
  clearBtn.addEventListener("click", () => {
    searchInput.value = "";
    clearBtn.classList.remove("visible");
    document.getElementById("search-results-view").style.display = "none";
    document.getElementById("search-categories-view").style.display = "block";
    searchInput.focus();
  });
}

function renderSearchResults(query) {
  const categoriesView = document.getElementById("search-categories-view");
  const resultsView = document.getElementById("search-results-view");
  const songsList = document.getElementById("search-songs-list");
  const topResultCard = document.getElementById("top-result-card");
  
  categoriesView.style.display = "none";
  resultsView.style.display = "block";
  
  // Filter songs array
  const filtered = songs.filter(s => 
    s.title.toLowerCase().includes(query) || 
    s.artist.toLowerCase().includes(query) || 
    s.album.toLowerCase().includes(query)
  );
  
  // Clear lists
  songsList.innerHTML = "";
  topResultCard.innerHTML = "";
  
  if (filtered.length === 0) {
    songsList.innerHTML = `<div style="padding: 20px; color: var(--text-muted);">No songs matched your query.</div>`;
    topResultCard.innerHTML = `<div style="padding: 20px; color: var(--text-muted);">No matching artist or album.</div>`;
    return;
  }
  
  // Render Top Result (first match)
  const top = filtered[0];
  topResultCard.innerHTML = `
    <img src="${top.cover}" alt="${top.title}" class="top-result-img">
    <div class="top-result-title">${top.title}</div>
    <div class="top-result-artist">${top.artist} <span class="top-result-badge">Song</span></div>
    <div class="top-result-play-btn">
      <i data-lucide="play" fill="#000" stroke="none" size="24"></i>
    </div>
  `;
  
  topResultCard.querySelector(".top-result-play-btn").addEventListener("click", (e) => {
    e.stopPropagation();
    playSingleSong(top.id);
  });
  
  topResultCard.addEventListener("click", () => {
    playSingleSong(top.id);
  });
  
  // Render Song List Rows
  filtered.forEach(song => {
    const row = document.createElement("div");
    row.className = "search-row";
    row.innerHTML = `
      <div class="search-row-left">
        <img src="${song.cover}" alt="${song.title}" class="search-row-img">
        <div class="search-row-title-container">
          <span class="search-row-title">${song.title}</span>
          <span class="search-row-artist">${song.artist}</span>
        </div>
      </div>
      <div class="search-row-right">
        <span class="search-row-duration">${song.duration}</span>
      </div>
    `;
    
    row.addEventListener("click", () => {
      playSingleSong(song.id);
    });
    
    songsList.appendChild(row);
  });
  
  updateIcons();
}


// 9. Audio Event Listeners Setup
function setupAudioListeners() {
  const progressBar = document.getElementById("player-progress-slider");
  const progressFill = document.getElementById("player-progress-fill");
  const currentTimeLabel = document.getElementById("player-current-time");
  const totalTimeLabel = document.getElementById("player-total-time");
  
  // Meta loaded - track length obtained
  audio.addEventListener("loadedmetadata", () => {
    progressBar.max = Math.floor(audio.duration);
    progressBar.value = 0;
    progressFill.style.width = "0%";
    totalTimeLabel.textContent = formatTime(audio.duration);
  });
  
  // Time updates during playback
  audio.addEventListener("timeupdate", () => {
    // Only update sliders if user is not actively scrubbing
    if (!isScrubbing) {
      progressBar.value = Math.floor(audio.currentTime);
      const pct = (audio.currentTime / audio.duration) * 100;
      progressFill.style.width = `${pct}%`;
      currentTimeLabel.textContent = formatTime(audio.currentTime);
    }
  });
  
  // Auto next song on end
  audio.addEventListener("ended", () => {
    if (isRepeat === "one") {
      audio.currentTime = 0;
      audio.play();
    } else {
      playNextTrack(true); // auto=true
    }
  });
  
  // Handle scrubbing drag events
  let isScrubbing = false;
  
  progressBar.addEventListener("input", (e) => {
    isScrubbing = true;
    const val = e.target.value;
    const pct = (val / progressBar.max) * 100;
    progressFill.style.width = `${pct}%`;
    currentTimeLabel.textContent = formatTime(val);
  });
  
  progressBar.addEventListener("change", (e) => {
    audio.currentTime = e.target.value;
    isScrubbing = false;
  });
}

// Helper to format track seconds (e.g. 132 -> 2:12)
function formatTime(secs) {
  if (isNaN(secs)) return "0:00";
  const m = Math.floor(secs / 60);
  const s = Math.floor(secs % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}


// 10. Playback Control Methods
function playPlaylistImmediately(playlistId) {
  let trackIds = [];
  if (playlistId === "liked") {
    trackIds = [...likedSongIds];
  } else {
    trackIds = [...playlists[playlistId].songs];
  }
  
  if (trackIds.length === 0) {
    alert("This playlist has no songs!");
    return;
  }
  
  currentPlaylistId = playlistId;
  currentPlaylist = songs.filter(s => trackIds.includes(s.id));
  
  // Play first track
  playTrackInPlaylist(playlistId, 0);
}

function playSingleSong(songId) {
  // Set playlist context to all songs
  currentPlaylist = [...songs];
  currentPlaylistId = "all";
  
  const index = songs.findIndex(s => s.id === songId);
  if (index !== -1) {
    playTrackInPlaylist("all", index);
  }
}

function playTrackInPlaylist(playlistId, trackIndex) {
  // Load playlist context if it changed
  if (currentPlaylistId !== playlistId) {
    currentPlaylistId = playlistId;
    if (playlistId === "liked") {
      currentPlaylist = songs.filter(s => likedSongIds.includes(s.id));
    } else if (playlistId === "all") {
      currentPlaylist = [...songs];
    } else {
      currentPlaylist = songs.filter(s => playlists[playlistId].songs.includes(s.id));
    }
  }
  
  if (currentTrackIndex === trackIndex && audio.src) {
    // Toggling play/pause on current active song
    togglePlayPause();
    return;
  }
  
  currentTrackIndex = trackIndex;
  const track = currentPlaylist[trackIndex];
  
  if (!track) return;
  
  // Set source link
  audio.src = track.url;
  audio.currentTime = 0;
  
  // Update Player UI Panel
  updatePlayerUI(track);
  
  // Play Audio
  audio.play()
    .then(() => {
      isPlaying = true;
      updatePlayButtonUI(true);
      syncPlaylistViewActiveRow();
      syncPlaylistHeroPlayButton();
    })
    .catch(err => {
      console.error("Playback failed:", err);
      isPlaying = false;
      updatePlayButtonUI(false);
    });
}

function togglePlayPause() {
  if (currentTrackIndex === -1) {
    // nothing loaded, play first song of default list
    playTrackInPlaylist("all", 0);
    return;
  }
  
  if (isPlaying) {
    audio.pause();
    isPlaying = false;
  } else {
    audio.play();
    isPlaying = true;
  }
  
  updatePlayButtonUI(isPlaying);
  syncPlaylistViewActiveRow();
  syncPlaylistHeroPlayButton();
}

function updatePlayButtonUI(playing) {
  const playBtn = document.getElementById("player-play-btn");
  const playIcon = document.getElementById("player-play-icon");
  
  if (playing) {
    playIcon.setAttribute("data-lucide", "pause");
    playBtn.title = "Pause";
  } else {
    playIcon.setAttribute("data-lucide", "play");
    playBtn.title = "Play";
  }
  updateIcons();
}

// Sync highlight and play icons on table view
function syncPlaylistViewActiveRow() {
  const rows = document.querySelectorAll(".tracks-table-row");
  rows.forEach((row, idx) => {
    const rowSongId = currentPlaylist[idx]?.id;
    const activeSongId = currentPlaylist[currentTrackIndex]?.id;
    
    if (idx === currentTrackIndex && rowSongId === activeSongId) {
      row.classList.add("active");
      const icon = row.querySelector(".col-num-play-icon i");
      if (icon) {
        icon.setAttribute("data-lucide", isPlaying ? "pause" : "play");
      }
    } else {
      row.classList.remove("active");
      const icon = row.querySelector(".col-num-play-icon i");
      if (icon) {
        icon.setAttribute("data-lucide", "play");
      }
    }
  });
  updateIcons();
}

// Update the stick footer player widgets
function updatePlayerUI(track) {
  const cover = document.getElementById("player-track-cover");
  const title = document.getElementById("player-track-title");
  const artist = document.getElementById("player-track-artist");
  const likeBtn = document.getElementById("player-like-btn");
  
  cover.style.display = "block";
  cover.src = track.cover;
  
  title.textContent = track.title;
  artist.textContent = track.artist;
  
  likeBtn.style.display = "block";
  syncPlayerLikeButton(track.id);
  
  // Check if title overflows to enable scroll animation
  const wrapper = title.parentElement;
  if (title.scrollWidth > wrapper.clientWidth) {
    title.classList.add("scrollable-active");
  } else {
    title.classList.remove("scrollable-active");
  }
}

function playNextTrack(auto = false) {
  if (currentPlaylist.length === 0) return;
  
  let nextIndex = currentTrackIndex;
  
  if (isShuffle) {
    nextIndex = Math.floor(Math.random() * currentPlaylist.length);
  } else {
    nextIndex = currentTrackIndex + 1;
    if (nextIndex >= currentPlaylist.length) {
      if (isRepeat === "all" || auto) {
        nextIndex = 0; // wrap around
      } else {
        return; // stop playback
      }
    }
  }
  
  playTrackInPlaylist(currentPlaylistId, nextIndex);
}

function playPrevTrack() {
  if (currentPlaylist.length === 0) return;
  
  let prevIndex = currentTrackIndex;
  
  if (audio.currentTime > 3) {
    // reset current song if past 3 seconds
    audio.currentTime = 0;
    return;
  }
  
  if (isShuffle) {
    prevIndex = Math.floor(Math.random() * currentPlaylist.length);
  } else {
    prevIndex = currentTrackIndex - 1;
    if (prevIndex < 0) {
      prevIndex = currentPlaylist.length - 1; // wrap around
    }
  }
  
  playTrackInPlaylist(currentPlaylistId, prevIndex);
}


// 11. Binding Control Buttons (Footer panel)
function setupPlayerControls() {
  const playBtn = document.getElementById("player-play-btn");
  const prevBtn = document.getElementById("player-prev-btn");
  const nextBtn = document.getElementById("player-next-btn");
  const shuffleBtn = document.getElementById("player-shuffle-btn");
  const repeatBtn = document.getElementById("player-repeat-btn");
  const likeBtn = document.getElementById("player-like-btn");
  
  const muteBtn = document.getElementById("volume-mute-btn");
  const volumeSlider = document.getElementById("player-volume-slider");
  const volumeFill = document.getElementById("player-volume-fill");
  
  // Media control bindings
  playBtn.addEventListener("click", togglePlayPause);
  prevBtn.addEventListener("click", playPrevTrack);
  nextBtn.addEventListener("click", () => playNextTrack(false));
  
  shuffleBtn.addEventListener("click", () => {
    isShuffle = !isShuffle;
    shuffleBtn.classList.toggle("active", isShuffle);
  });
  
  repeatBtn.addEventListener("click", () => {
    if (isRepeat === "none") {
      isRepeat = "all";
      repeatBtn.classList.add("active");
      repeatBtn.innerHTML = `<i data-lucide="repeat" size="16"></i>`;
    } else if (isRepeat === "all") {
      isRepeat = "one";
      repeatBtn.classList.add("active");
      // Add a small indicator for repeat-one (we can style or overlay a dot, or modify icon)
      repeatBtn.innerHTML = `<i data-lucide="repeat-1" size="16"></i>`;
    } else {
      isRepeat = "none";
      repeatBtn.classList.remove("active");
      repeatBtn.innerHTML = `<i data-lucide="repeat" size="16"></i>`;
    }
    updateIcons();
  });
  
  // Song liking
  likeBtn.addEventListener("click", () => {
    const activeSong = currentPlaylist[currentTrackIndex];
    if (activeSong) {
      toggleLikeSong(activeSong.id);
    }
  });
  
  // Hero like on Playlist View
  document.getElementById("playlist-hero-like-btn").addEventListener("click", (e) => {
    e.currentTarget.classList.toggle("active");
    updateIcons();
  });

  // Volume bindings
  volumeSlider.addEventListener("input", (e) => {
    const val = e.target.value;
    audio.volume = val / 100;
    audio.muted = false;
    volumeFill.style.width = `${val}%`;
    syncVolumeIcon(val);
  });
  
  muteBtn.addEventListener("click", () => {
    audio.muted = !audio.muted;
    if (audio.muted) {
      muteBtn.innerHTML = `<i data-lucide="volume-x" size="16"></i>`;
      volumeFill.style.width = "0%";
    } else {
      const val = volumeSlider.value;
      volumeFill.style.width = `${val}%`;
      syncVolumeIcon(val);
    }
    updateIcons();
  });
  
  // Playback playlist play button on header
  document.getElementById("playlist-hero-play-btn").addEventListener("click", () => {
    const isThisPlaylistRunning = (currentPlaylistId === viewedPlaylistId);
    if (isThisPlaylistRunning && isPlaying) {
      togglePlayPause();
    } else {
      playPlaylistImmediately(viewedPlaylistId);
    }
  });
  
  // Utility alerts
  document.getElementById("queue-btn").addEventListener("click", () => alert("Queue feature coming soon. Keep listening!"));
  document.getElementById("device-btn").addEventListener("click", () => alert("Device connection features require Spotify Premium."));
  document.getElementById("fullscreen-btn").addEventListener("click", () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(err => alert("Fullscreen error"));
    } else {
      document.exitFullscreen();
    }
  });
}

function syncVolumeIcon(val) {
  const muteBtn = document.getElementById("volume-mute-btn");
  if (val == 0) {
    muteBtn.innerHTML = `<i data-lucide="volume-x" size="16"></i>`;
  } else if (val < 40) {
    muteBtn.innerHTML = `<i data-lucide="volume" size="16"></i>`;
  } else if (val < 75) {
    muteBtn.innerHTML = `<i data-lucide="volume-1" size="16"></i>`;
  } else {
    muteBtn.innerHTML = `<i data-lucide="volume-2" size="16"></i>`;
  }
}

// Like functionality
function toggleLikeSong(songId) {
  const index = likedSongIds.indexOf(songId);
  if (index === -1) {
    likedSongIds.push(songId);
  } else {
    likedSongIds.splice(index, 1);
  }
  
  // update components
  syncPlayerLikeButton(songId);
  
  // If we are currently viewing the "liked" playlist details, reload the view to remove/add song from table
  if (viewedPlaylistId === "liked") {
    loadPlaylistView("liked", false);
  } else {
    // sync tracks table listing in case we are on another list containing it
    syncPlaylistViewActiveRow();
  }
}

function syncPlayerLikeButton(songId) {
  const likeBtn = document.getElementById("player-like-btn");
  if (likedSongIds.includes(songId)) {
    likeBtn.classList.add("active");
    likeBtn.innerHTML = `<i data-lucide="heart" fill="var(--spotify-red)" size="16"></i>`;
  } else {
    likeBtn.classList.remove("active");
    likeBtn.innerHTML = `<i data-lucide="heart" size="16"></i>`;
  }
  updateIcons();
}
