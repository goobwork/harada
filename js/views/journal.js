import { saveJournalEntry } from "../state.js";
import { JOURNAL_QUESTIONS, OBSTACLE_CHIPS } from "../coaching.js";
import { getDateKey, formatShortDate, getDailyCompletionStats } from "../domain.js";
import { esc, showToast } from "../components.js";

let checkinActive = false;
let checkinStep = 0;
let draft = null;
let searchQuery = "";
let filterObstacle = "";

function initDraft(goal, dateKey = getDateKey()) {
  const existing = (goal.journal || []).find((j) => j.dateKey === dateKey);
  draft = existing
    ? structuredClone(existing)
    : {
        id: null,
        dateKey,
        accomplished: "",
        failed: "",
        prevented: "",
        obstacles: [],
        learned: "",
        improve: ""
      };
}

export function renderJournal(container, goal) {
  const todayKey = getDateKey();
  const todayStats = getDailyCompletionStats(goal, todayKey);
  const existingToday = (goal.journal || []).find((j) => j.dateKey === todayKey);

  if (checkinActive) {
    if (!draft) initDraft(goal, todayKey);
    const q = JOURNAL_QUESTIONS[checkinStep];

    container.innerHTML = `
      <div class="fade-in" style="display:flex;flex-direction:column;gap:18px;">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span class="eyebrow accent">Evening Check-in · ${checkinStep + 1} of ${JOURNAL_QUESTIONS.length}</span>
          <button type="button" class="btn btn-ghost btn-sm" data-cancel-checkin>Cancel</button>
        </div>
        <div class="progress-track" style="margin-bottom:4px;">
          <div class="progress-fill" style="width:${Math.round(((checkinStep + 1) / JOURNAL_QUESTIONS.length) * 100)}%"></div>
        </div>
        <h1 class="h1">${esc(q.title)}</h1>
        <div class="why-box">${esc(q.why)}</div>

        ${q.type === "obstacles" ? `
          <div class="field">
            <div class="tiny muted">Tap any recurring obstacle that applied today:</div>
            <div class="chip-row">
              ${OBSTACLE_CHIPS.map((chip) => `
                <button type="button" class="chip ${(draft.obstacles || []).includes(chip) ? "selected" : ""}" data-toggle-obstacle="${esc(chip)}">${esc(chip)}</button>
              `).join("")}
            </div>
          </div>
        ` : ""}

        <div class="field">
          <textarea class="textarea" data-journal-input placeholder="${esc(q.placeholder)}">${esc(draft[q.key] || "")}</textarea>
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding-top:12px;border-top:1px solid var(--border);">
          <button type="button" class="btn btn-ghost" data-j-back ${checkinStep === 0 ? "disabled" : ""}>Back</button>
          <div style="display:flex;gap:8px;">
            <button type="button" class="btn btn-secondary" data-j-skip>Skip</button>
            <button type="button" class="btn btn-primary" data-j-next>${checkinStep === JOURNAL_QUESTIONS.length - 1 ? "Save Reflection" : "Next"}</button>
          </div>
        </div>
      </div>
    `;

    const ta = container.querySelector("[data-journal-input]");
    ta?.addEventListener("input", () => { draft[q.key] = ta.value; });

    container.querySelectorAll("[data-toggle-obstacle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const label = btn.getAttribute("data-toggle-obstacle");
        const set = new Set(draft.obstacles || []);
        if (set.has(label)) set.delete(label); else set.add(label);
        draft.obstacles = Array.from(set);
        renderJournal(container, goal);
      });
    });

    container.querySelector("[data-cancel-checkin]")?.addEventListener("click", () => {
      checkinActive = false;
      draft = null;
      renderJournal(container, goal);
    });

    container.querySelector("[data-j-back]")?.addEventListener("click", () => {
      checkinStep = Math.max(0, checkinStep - 1);
      renderJournal(container, goal);
    });

    const advance = () => {
      if (checkinStep < JOURNAL_QUESTIONS.length - 1) {
        checkinStep++;
        renderJournal(container, goal);
      } else {
        const entryToSave = draft;
        checkinActive = false;
        draft = null;
        checkinStep = 0;
        saveJournalEntry(entryToSave);
        showToast("Reflection saved");
      }
    };

    container.querySelector("[data-j-skip]")?.addEventListener("click", advance);
    container.querySelector("[data-j-next]")?.addEventListener("click", advance);
    return;
  }

  // Default Journal Home + Searchable Past Reflections
  const entries = (goal.journal || []).slice().sort((a, b) => b.dateKey.localeCompare(a.dateKey));
  const qLower = searchQuery.trim().toLowerCase();
  const filtered = entries.filter((e) => {
    if (filterObstacle && !(e.obstacles || []).includes(filterObstacle)) return false;
    if (!qLower) return true;
    const blob = [e.dateKey, e.accomplished, e.failed, e.prevented, e.learned, e.improve, ...(e.obstacles || [])].join(" ").toLowerCase();
    return blob.includes(qLower);
  });

  const usedObstacles = Array.from(new Set(entries.flatMap((e) => e.obstacles || [])));

  container.innerHTML = `
    <div class="fade-in" style="display:flex;flex-direction:column;gap:20px;">
      <section class="card-elevated" style="display:flex;flex-direction:column;gap:12px;">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span class="eyebrow accent">Daily Reflection</span>
          <span class="tiny muted tabular">Today: ${todayStats.completed}/${todayStats.total} done</span>
        </div>
        <h1 class="h2">${existingToday ? "Today's check-in is logged." : "Close the day in under two minutes."}</h1>
        <p class="small muted" style="margin:0;">Five focused questions, one at a time. Skip anything that does not apply.</p>
        <div>
          <button type="button" class="btn btn-primary" data-start-checkin>${existingToday ? "Edit Today's Reflection" : "Start Evening Check-in"}</button>
        </div>
      </section>

      <section style="display:flex;flex-direction:column;gap:12px;">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span class="eyebrow">Past Reflections</span>
          <span class="tiny muted tabular">${filtered.length} ${filtered.length === 1 ? "entry" : "entries"}</span>
        </div>

        ${entries.length ? `
          <input type="search" class="input" data-journal-search placeholder="Search reflections, lessons, obstacles..." value="${esc(searchQuery)}" />
          ${usedObstacles.length ? `
            <div class="chip-row">
              <button type="button" class="chip ${!filterObstacle ? "selected" : ""}" data-filter-obs="">All</button>
              ${usedObstacles.map((o) => `<button type="button" class="chip ${filterObstacle === o ? "selected" : ""}" data-filter-obs="${esc(o)}">${esc(o)}</button>`).join("")}
            </div>
          ` : ""}
        ` : ""}

        ${filtered.length ? filtered.map((e) => `
          <article class="card" style="display:flex;flex-direction:column;gap:10px;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <strong class="small tabular">${esc(formatShortDate(e.dateKey))}</strong>
              <button type="button" class="btn btn-ghost btn-sm" data-edit-entry="${esc(e.dateKey)}">Edit</button>
            </div>
            ${e.accomplished ? `<div class="small"><span class="muted">Accomplished:</span> ${esc(e.accomplished)}</div>` : ""}
            ${e.failed ? `<div class="small"><span class="muted">Missed:</span> ${esc(e.failed)}</div>` : ""}
            ${(e.obstacles?.length || e.prevented) ? `
              <div class="small">
                <span class="muted">Obstacles:</span>
                ${(e.obstacles || []).map((o) => `<span class="pill-tag accent" style="margin-right:4px;">${esc(o)}</span>`).join("")}
                ${e.prevented ? esc(e.prevented) : ""}
              </div>
            ` : ""}
            ${e.learned ? `<div class="small"><span class="muted">Learned:</span> ${esc(e.learned)}</div>` : ""}
            ${e.improve ? `<div class="small"><span class="muted">Tomorrow:</span> ${esc(e.improve)}</div>` : ""}
          </article>
        `).join("") : `
          <div class="card small muted">${entries.length ? "No reflections match your filter." : "No reflections logged yet. Your evening check-ins will appear here."}</div>
        `}
      </section>
    </div>
  `;

  container.querySelector("[data-start-checkin]")?.addEventListener("click", () => {
    initDraft(goal, todayKey);
    checkinStep = 0;
    checkinActive = true;
    renderJournal(container, goal);
  });

  container.querySelectorAll("[data-edit-entry]").forEach((btn) => {
    btn.addEventListener("click", () => {
      initDraft(goal, btn.getAttribute("data-edit-entry"));
      checkinStep = 0;
      checkinActive = true;
      renderJournal(container, goal);
    });
  });

  const searchInput = container.querySelector("[data-journal-search]");
  searchInput?.addEventListener("input", () => {
    searchQuery = searchInput.value;
    renderJournal(container, goal);
    const nextInput = container.querySelector("[data-journal-search]");
    if (nextInput) {
      nextInput.focus();
      nextInput.setSelectionRange(searchQuery.length, searchQuery.length);
    }
  });

  container.querySelectorAll("[data-filter-obs]").forEach((btn) => {
    btn.addEventListener("click", () => {
      filterObstacle = btn.getAttribute("data-filter-obs");
      renderJournal(container, goal);
    });
  });
}
