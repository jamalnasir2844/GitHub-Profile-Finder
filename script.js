/* =============================================
   GITHUB PROFILE FINDER — JavaScript
   Handles search, API calls, rendering, and theme
   ============================================= */

// ──────────────────────────────────────────────
// DOM Element References
// ──────────────────────────────────────────────

const searchInput     = document.getElementById("searchInput");
const searchBtn       = document.getElementById("searchBtn");
const searchWrapper   = document.getElementById("searchWrapper");
const themeToggle     = document.getElementById("themeToggle");
const profileSection  = document.getElementById("profileSection");
const loaderContainer = document.getElementById("loaderContainer");
const errorContainer  = document.getElementById("errorContainer");
const errorText       = document.getElementById("errorText");

// Profile card elements
const avatar          = document.getElementById("avatar");
const profileName     = document.getElementById("profileName");
const profileUsername  = document.getElementById("profileUsername");
const profileBio      = document.getElementById("profileBio");
const repoCount       = document.getElementById("repoCount");
const followerCount   = document.getElementById("followerCount");
const followingCount  = document.getElementById("followingCount");
const profileLocation = document.getElementById("profileLocation");
const profileCompany  = document.getElementById("profileCompany");
const profileBlog     = document.getElementById("profileBlog");
const profileJoined   = document.getElementById("profileJoined");
const profileLink     = document.getElementById("profileLink");

// Detail wrappers (to hide when empty)
const locationDetail  = document.getElementById("locationDetail");
const companyDetail   = document.getElementById("companyDetail");
const blogDetail      = document.getElementById("blogDetail");
const joinedDetail    = document.getElementById("joinedDetail");

// Repos
const reposSection    = document.getElementById("reposSection");
const reposGrid       = document.getElementById("reposGrid");

// ──────────────────────────────────────────────
// GitHub API Base URL
// ──────────────────────────────────────────────

const API_BASE = "https://api.github.com/users";

// ──────────────────────────────────────────────
// Theme Toggle
// ──────────────────────────────────────────────

/**
 * Initialise theme from localStorage, defaulting to dark.
 * Persists the user's choice across page reloads.
 */
function initTheme() {
  const saved = localStorage.getItem("gh-finder-theme");
  const theme = saved || "dark";
  document.documentElement.setAttribute("data-theme", theme);
}

/**
 * Toggle between dark and light themes.
 */
function toggleTheme() {
  const current = document.documentElement.getAttribute("data-theme");
  const next = current === "dark" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", next);
  localStorage.setItem("gh-finder-theme", next);
}

// Apply theme on load
initTheme();
themeToggle.addEventListener("click", toggleTheme);

// ──────────────────────────────────────────────
// UI Helper Functions
// ──────────────────────────────────────────────

/**
 * Show or hide a container by toggling the 'visible' class.
 * @param {HTMLElement} el  - Target element
 * @param {boolean} show   - Whether to show or hide
 */
function setVisible(el, show) {
  el.classList.toggle("visible", show);
}

/**
 * Show an error message to the user.
 * @param {string} message - The error text to display
 */
function showError(message) {
  errorText.textContent = message;
  setVisible(errorContainer, true);
}

/**
 * Reset the UI: hide profile, error, and loader.
 */
function resetUI() {
  setVisible(profileSection, false);
  setVisible(errorContainer, false);
  setVisible(loaderContainer, false);
}

/**
 * Format a number for display (e.g. 1500 → "1.5k").
 * @param {number} num
 * @returns {string}
 */
function formatNumber(num) {
  if (num >= 1_000_000) return (num / 1_000_000).toFixed(1).replace(/\.0$/, "") + "M";
  if (num >= 1_000)     return (num / 1_000).toFixed(1).replace(/\.0$/, "") + "k";
  return num.toString();
}

/**
 * Format an ISO date string into a human-readable form.
 * @param {string} isoDate
 * @returns {string}
 */
function formatDate(isoDate) {
  return new Date(isoDate).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

// ──────────────────────────────────────────────
// Animate Stat Counters
// ──────────────────────────────────────────────

/**
 * Animate a number counting up from 0.
 * @param {HTMLElement} el     - Element to update
 * @param {number}      target - Final value
 * @param {number}      duration - Animation time in ms
 */
function animateCount(el, target, duration = 800) {
  const formatted = formatNumber(target);

  // Skip animation for zero
  if (target === 0) {
    el.textContent = "0";
    return;
  }

  let start = null;
  const step = (timestamp) => {
    if (!start) start = timestamp;
    const progress = Math.min((timestamp - start) / duration, 1);
    // Ease-out quad
    const eased = 1 - (1 - progress) * (1 - progress);
    const current = Math.floor(eased * target);
    el.textContent = formatNumber(current);
    if (progress < 1) {
      requestAnimationFrame(step);
    } else {
      el.textContent = formatted;
    }
  };
  requestAnimationFrame(step);
}

// ──────────────────────────────────────────────
// Render Functions
// ──────────────────────────────────────────────

/**
 * Populate the profile card with fetched user data.
 * @param {Object} user - GitHub user API response
 */
function renderProfile(user) {
  // Avatar
  avatar.src = user.avatar_url;
  avatar.alt = `${user.login}'s avatar`;

  // Name & username
  profileName.textContent     = user.name || user.login;
  profileUsername.textContent  = `@${user.login}`;
  profileBio.textContent      = user.bio || "No bio available.";

  // Animated stats
  animateCount(repoCount, user.public_repos);
  animateCount(followerCount, user.followers);
  animateCount(followingCount, user.following);

  // Location
  if (user.location) {
    profileLocation.textContent = user.location;
    locationDetail.classList.remove("hidden");
  } else {
    locationDetail.classList.add("hidden");
  }

  // Company
  if (user.company) {
    profileCompany.textContent = user.company;
    companyDetail.classList.remove("hidden");
  } else {
    companyDetail.classList.add("hidden");
  }

  // Blog / Website
  if (user.blog) {
    const url = user.blog.startsWith("http") ? user.blog : `https://${user.blog}`;
    profileBlog.textContent = user.blog;
    profileBlog.href = url;
    blogDetail.classList.remove("hidden");
  } else {
    blogDetail.classList.add("hidden");
  }

  // Joined date
  if (user.created_at) {
    profileJoined.textContent = `Joined ${formatDate(user.created_at)}`;
    joinedDetail.classList.remove("hidden");
  } else {
    joinedDetail.classList.add("hidden");
  }

  // GitHub profile link
  profileLink.href = user.html_url;
}

/**
 * Build and inject repo cards into the grid.
 * Shows top 5 repos sorted by stars.
 * @param {Array} repos - GitHub repos API response
 */
function renderRepos(repos) {
  reposGrid.innerHTML = "";

  if (!repos || repos.length === 0) {
    reposSection.style.display = "none";
    return;
  }

  reposSection.style.display = "block";

  // Sort by stars (descending) and take top 5
  const topRepos = [...repos]
    .sort((a, b) => b.stargazers_count - a.stargazers_count)
    .slice(0, 5);

  topRepos.forEach((repo, index) => {
    const card = document.createElement("a");
    card.className = "repo-card";
    card.href = repo.html_url;
    card.target = "_blank";
    card.rel = "noopener noreferrer";
    card.style.animationDelay = `${index * 0.08}s`;

    card.innerHTML = `
      <div class="repo-card-header">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18">
          <path d="M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z"></path>
        </svg>
        <span class="repo-name">${escapeHTML(repo.name)}</span>
      </div>
      <p class="repo-desc">${escapeHTML(repo.description || "No description provided.")}</p>
      <div class="repo-meta">
        ${repo.language ? `
          <span class="repo-meta-item meta-lang">
            <span class="lang-dot" style="background:${getLanguageColor(repo.language)}"></span>
            ${escapeHTML(repo.language)}
          </span>
        ` : ""}
        <span class="repo-meta-item meta-star">
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
          </svg>
          ${formatNumber(repo.stargazers_count)}
        </span>
        <span class="repo-meta-item meta-fork">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="18" r="3"></circle>
            <circle cx="6" cy="6" r="3"></circle>
            <circle cx="18" cy="6" r="3"></circle>
            <path d="M18 9v2a2 2 0 01-2 2H8a2 2 0 01-2-2V9"></path>
            <line x1="12" y1="13" x2="12" y2="15"></line>
          </svg>
          ${formatNumber(repo.forks_count)}
        </span>
      </div>
    `;

    reposGrid.appendChild(card);
  });
}

// ──────────────────────────────────────────────
// Utility: Escape HTML to prevent XSS
// ──────────────────────────────────────────────

/**
 * Safely escape HTML entities.
 * @param {string} str
 * @returns {string}
 */
function escapeHTML(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

// ──────────────────────────────────────────────
// Language Colors (subset of GitHub's colors)
// ──────────────────────────────────────────────

/**
 * Return a color for a given programming language.
 * @param {string} lang
 * @returns {string} CSS color
 */
function getLanguageColor(lang) {
  const colors = {
    JavaScript:  "#f1e05a",
    TypeScript:  "#3178c6",
    Python:      "#3572A5",
    Java:        "#b07219",
    "C++":       "#f34b7d",
    C:           "#555555",
    "C#":        "#178600",
    Go:          "#00ADD8",
    Rust:        "#dea584",
    Ruby:        "#701516",
    PHP:         "#4F5D95",
    Swift:       "#F05138",
    Kotlin:      "#A97BFF",
    Dart:        "#00B4AB",
    HTML:        "#e34c26",
    CSS:         "#563d7c",
    Shell:       "#89e051",
    Vue:         "#41b883",
    Svelte:      "#ff3e00",
    Lua:         "#000080",
    R:           "#198CE7",
    SCSS:        "#c6538c",
    Elixir:      "#6e4a7e",
    Haskell:     "#5e5086",
    Scala:       "#c22d40",
    Perl:        "#0298c3",
    Jupyter:     "#DA5B0B",
  };
  return colors[lang] || "#818cf8";
}

// ──────────────────────────────────────────────
// Core: Fetch & Display User
// ──────────────────────────────────────────────

/**
 * Main function: search for a GitHub user and render their profile.
 * Uses async/await for clean, readable API calls.
 * @param {string} username - GitHub username to look up
 */
async function searchUser(username) {
  // Trim and validate input
  const trimmed = username.trim();
  if (!trimmed) {
    showError("Please enter a GitHub username.");
    return;
  }

  // Reset previous results
  resetUI();

  // Show loading spinner
  setVisible(loaderContainer, true);

  try {
    // ── 1. Fetch user profile ──
    const userResponse = await fetch(`${API_BASE}/${encodeURIComponent(trimmed)}`);

    if (userResponse.status === 404) {
      throw new Error(`User "${trimmed}" was not found on GitHub.`);
    }

    if (userResponse.status === 403) {
      throw new Error("API rate limit exceeded. Please wait a minute and try again.");
    }

    if (!userResponse.ok) {
      throw new Error(`GitHub API error (HTTP ${userResponse.status}).`);
    }

    const userData = await userResponse.json();

    // ── 2. Fetch user's repos (for top repos section) ──
    let reposData = [];
    try {
      const reposResponse = await fetch(
        `${API_BASE}/${encodeURIComponent(trimmed)}/repos?per_page=30&sort=updated`
      );
      if (reposResponse.ok) {
        reposData = await reposResponse.json();
      }
    } catch {
      // Non-critical — we can display the profile without repos
      console.warn("Could not fetch repositories.");
    }

    // ── 3. Hide loader & render ──
    setVisible(loaderContainer, false);
    renderProfile(userData);
    renderRepos(reposData);
    setVisible(profileSection, true);

    // Scroll smoothly to the profile card
    profileSection.scrollIntoView({ behavior: "smooth", block: "start" });

  } catch (err) {
    // Hide loader and display error
    setVisible(loaderContainer, false);
    showError(err.message);
  }
}

// ──────────────────────────────────────────────
// Event Listeners
// ──────────────────────────────────────────────

// Search button click
searchBtn.addEventListener("click", () => {
  searchUser(searchInput.value);
});

// Enter key support
searchInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    searchUser(searchInput.value);
  }
});

// Auto-focus the search input on page load
window.addEventListener("DOMContentLoaded", () => {
  searchInput.focus();
});
