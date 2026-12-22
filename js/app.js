import { subscribe, getState, getActiveGoal, setActiveTab, updateActiveGoal } from "./state.js";
import { brandMarkHtml, ICONS } from "./components.js";
import { renderWelcome } from "./views/welcome.js";
import { renderOnboarding } from "./views/onboarding.js";
import { renderToday } from "./views/today.js";
import { renderMap } from "./views/map.js";
import { renderJournal } from "./views/journal.js";
import { renderReview } from "./views/review.js";
import { openSettingsModal } from "./views/settings.js";
import { openPrintView } from "./views/print.js";

const appEl = document.getElementById("app");
let onboardingOverride = false;

function openGuidedBuilder() {
  onboardingOverride = true;
  updateActiveGoal((g) => {
    const firstEmpty = g.pillars.findIndex((p) => !p.title.trim() || p.actions.filter((a) => a.text.trim()).length < 8);
    g.onboarding.stage = 3;
    g.onboarding.activePillarIndex = firstEmpty >= 0 ? firstEmpty : 0;
  });
}

function openSelfAnalysis() {
  onboardingOverride = true;
  updateActiveGoal((g) => {
    g.onboarding.stage = 2;
    g.onboarding.step = 1;
  });
}

function render() {
  const state = getState();
  const goal = getActiveGoal();

  // Brand-new user or after reset: completely blank opening screen
  if (!goal) {
    onboardingOverride = false;
    renderWelcome(appEl);
    return;
  }

  // Initial onboarding or explicit resume of Guided Builder / Self-Analysis
  if (!goal.onboarding.completed || onboardingOverride) {
    renderOnboarding(appEl, goal);
    // Hook exit button if user returns to main tabs
    appEl.querySelector("[data-exit-onboarding]")?.addEventListener("click", () => {
      onboardingOverride = false;
      render();
    });
    appEl.querySelector("[data-finish-onboarding]")?.addEventListener("click", () => {
      onboardingOverride = false;
    });
    return;
  }

  const tab = state.activeTab || "today";
  const isWide = tab === "map";

  appEl.innerHTML = `
    <div class="shell ${isWide ? "shell-wide" : ""}">
      <header class="topbar">
        <div class="topbar-brand">
          ${brandMarkHtml()}
          <span class="topbar-title">HARADA</span>
        </div>
        <div class="topbar-actions">
          <button type="button" class="icon-btn" data-open-settings aria-label="Settings">${ICONS.settings}</button>
        </div>
      </header>
      <main id="tab-content"></main>
    </div>

    <nav class="bottom-nav" aria-label="Primary navigation">
      <div class="bottom-nav-inner">
        <button type="button" class="nav-item ${tab === "today" ? "active" : ""}" data-tab="today" aria-current="${tab === "today" ? "page" : "false"}">
          ${ICONS.today}
          <span>Today</span>
        </button>
        <button type="button" class="nav-item ${tab === "map" ? "active" : ""}" data-tab="map" aria-current="${tab === "map" ? "page" : "false"}">
          ${ICONS.map}
          <span>Map</span>
        </button>
        <button type="button" class="nav-item ${tab === "journal" ? "active" : ""}" data-tab="journal" aria-current="${tab === "journal" ? "page" : "false"}">
          ${ICONS.journal}
          <span>Journal</span>
        </button>
        <button type="button" class="nav-item ${tab === "review" ? "active" : ""}" data-tab="review" aria-current="${tab === "review" ? "page" : "false"}">
          ${ICONS.review}
          <span>Review</span>
        </button>
      </div>
    </nav>
  `;

  const tabContent = document.getElementById("tab-content");
  if (tab === "today") {
    renderToday(tabContent, goal, { openGuidedBuilder });
  } else if (tab === "map") {
    renderMap(tabContent, goal, { openGuidedBuilder, openPrintView });
  } else if (tab === "journal") {
    renderJournal(tabContent, goal);
  } else if (tab === "review") {
    renderReview(tabContent, goal, { openSelfAnalysis });
  }

  appEl.querySelectorAll("[data-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      onboardingOverride = false;
      setActiveTab(btn.getAttribute("data-tab"));
    });
  });

  appEl.querySelector("[data-open-settings]")?.addEventListener("click", () => {
    openSettingsModal({ openPrintView });
  });
}

subscribe(render);
render();

// Register Service Worker for PWA offline support
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}
