import {
  getState,
  getActiveGoal,
  switchGoal,
  startNewGoal,
  archiveGoal,
  deleteGoal,
  exportPersonalData,
  importPersonalData,
  resetAllData
} from "../state.js";
import { getDateKey } from "../domain.js";
import { esc, ICONS, openModal, showToast } from "../components.js";

export function getCleanShareUrl() {
  const { origin, pathname } = window.location;
  // Normalize to clean root/subpath without query or hash
  const cleanPath = pathname.endsWith("index.html")
    ? pathname.slice(0, -("index.html".length))
    : pathname;
  return `${origin}${cleanPath}`;
}

export function openSettingsModal({ openPrintView }) {
  const state = getState();
  const activeGoal = getActiveGoal();
  const shareUrl = getCleanShareUrl();

  const goalsHtml = state.goals.map((g) => {
    const isActive = activeGoal && g.id === activeGoal.id;
    const label = g.ambition.statement || g.ambition.rawGoal || "Untitled Goal";
    return `
      <div class="card card-tight" style="display:flex;align-items:center;justify-content:space-between;gap:10px;background:var(--bg);${isActive ? "border-color:var(--accent-border);" : ""}">
        <button type="button" style="text-align:left;flex:1;min-width:0;" data-switch-goal="${g.id}">
          <div class="small" style="font-weight:${isActive ? "600" : "400"};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(label)}</div>
          <div class="tiny muted">${isActive ? "Primary focus" : g.archived ? "Archived" : "Tap to focus"}</div>
        </button>
        <div style="display:flex;gap:6px;flex-shrink:0;">
          <button type="button" class="btn btn-ghost btn-sm" data-archive-goal="${g.id}">${g.archived ? "Restore" : "Archive"}</button>
          ${state.goals.length > 1 ? `<button type="button" class="btn btn-ghost btn-sm" data-delete-goal="${g.id}">Delete</button>` : ""}
        </div>
      </div>
    `;
  }).join("");

  const body = `
    <div style="display:flex;flex-direction:column;gap:20px;">
      <!-- Multi-Goal Management -->
      <section style="display:flex;flex-direction:column;gap:10px;">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span class="eyebrow">Your Goals</span>
          <button type="button" class="btn btn-secondary btn-sm" data-new-goal>+ New Goal</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:8px;">${goalsHtml}</div>
      </section>

      <!-- Share Application (Separate from Personal Data) -->
      <section class="card card-tight" style="display:flex;flex-direction:column;gap:10px;background:var(--bg);">
        <span class="eyebrow accent">Share HARADA</span>
        <p class="tiny muted" style="margin:0;">Send a clean application link to friends or teammates. Anyone who opens it starts completely fresh — none of your personal data is ever shared.</p>
        <div class="tiny tabular" style="font-family:var(--font-mono);color:var(--ink-secondary);word-break:break-all;padding:8px 10px;background:var(--surface-1);border:1px solid var(--border);border-radius:6px;" data-share-url>${esc(shareUrl)}</div>
        <button type="button" class="btn btn-primary btn-sm" data-share-app>${ICONS.share} Share App Link</button>
      </section>

      <!-- Personal Data Backup & Print -->
      <section style="display:flex;flex-direction:column;gap:10px;">
        <span class="eyebrow">Personal Data (Private to You)</span>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <button type="button" class="btn btn-secondary btn-sm" data-export-json>Export Personal Data</button>
          <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
            Import Personal Data
            <input type="file" accept=".json,application/json" class="sr-only" data-import-json />
          </label>
        </div>
        ${activeGoal ? `
          <button type="button" class="btn btn-secondary btn-sm btn-block" data-settings-print>${ICONS.print} Printable 9×9 Harada Chart</button>
        ` : ""}
      </section>

      <!-- Storage Notice -->
      <section class="card card-tight" style="background:var(--bg);">
        <div class="eyebrow" style="margin-bottom:6px;">Local Storage Notice</div>
        <p class="tiny muted" style="margin:0;line-height:1.55;">
          Your goals, 64 Chart, habits, and reflections are stored locally in this browser profile so you can begin immediately without an account. People sharing a physical device should use separate browser profiles to keep their progress independent.
        </p>
      </section>

      <!-- Danger Zone: Reset -->
      <section style="display:flex;flex-direction:column;gap:10px;padding-top:8px;border-top:1px solid var(--border);">
        <button type="button" class="btn btn-danger btn-sm btn-block" data-reset-prompt>Reset Personal Progress</button>
        <div data-reset-confirm style="display:none;flex-direction:column;gap:10px;" class="card card-tight">
          <div class="small" style="font-weight:500;">Erase all goals, charts, habits, and reflections on this browser?</div>
          <div class="tiny muted">Export a backup first if you want to keep a copy. This cannot be undone.</div>
          <div style="display:flex;gap:8px;">
            <button type="button" class="btn btn-secondary btn-sm" style="flex:1;" data-reset-cancel>Cancel</button>
            <button type="button" class="btn btn-accent btn-sm" style="flex:1;" data-reset-confirm-btn>Confirm Reset</button>
          </div>
        </div>
      </section>
    </div>
  `;

  openModal("Settings", body, (root, close) => {
    root.querySelectorAll("[data-switch-goal]").forEach((btn) => {
      btn.addEventListener("click", () => {
        switchGoal(btn.getAttribute("data-switch-goal"));
        close();
      });
    });

    root.querySelector("[data-new-goal]")?.addEventListener("click", () => {
      startNewGoal();
      close();
    });

    root.querySelectorAll("[data-archive-goal]").forEach((btn) => {
      btn.addEventListener("click", () => {
        archiveGoal(btn.getAttribute("data-archive-goal"));
        close();
        openSettingsModal({ openPrintView });
      });
    });

    root.querySelectorAll("[data-delete-goal]").forEach((btn) => {
      btn.addEventListener("click", () => {
        deleteGoal(btn.getAttribute("data-delete-goal"));
        close();
        openSettingsModal({ openPrintView });
      });
    });

    root.querySelector("[data-share-app]")?.addEventListener("click", async () => {
      const url = getCleanShareUrl();
      try {
        if (navigator.share) {
          await navigator.share({
            title: "HARADA",
            text: "A minimalist goal-setting and daily execution system based on the Harada Method.",
            url
          });
          showToast("Share sheet opened");
          return;
        }
      } catch {
        // Fallback to clipboard if user cancels or share fails
      }
      try {
        await navigator.clipboard.writeText(url);
        showToast("Clean app link copied");
      } catch {
        showToast("Copy link from box above");
      }
    });

    root.querySelector("[data-export-json]")?.addEventListener("click", () => {
      const json = exportPersonalData();
      const blob = new Blob([json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `harada-backup-${getDateKey()}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast("Personal backup exported");
    });

    root.querySelector("[data-import-json]")?.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const text = await file.text();
      const res = importPersonalData(text);
      if (res.ok) {
        close();
        showToast("Personal data imported");
      } else {
        showToast(res.error || "Invalid backup file");
      }
    });

    root.querySelector("[data-settings-print]")?.addEventListener("click", () => {
      close();
      if (activeGoal) openPrintView(activeGoal);
    });

    const resetPromptBtn = root.querySelector("[data-reset-prompt]");
    const resetConfirmBox = root.querySelector("[data-reset-confirm]");
    resetPromptBtn?.addEventListener("click", () => {
      resetPromptBtn.style.display = "none";
      resetConfirmBox.style.display = "flex";
    });
    root.querySelector("[data-reset-cancel]")?.addEventListener("click", () => {
      resetConfirmBox.style.display = "none";
      resetPromptBtn.style.display = "inline-flex";
    });
    root.querySelector("[data-reset-confirm-btn]")?.addEventListener("click", () => {
      resetAllData();
      close();
      showToast("All personal progress cleared");
    });
  });
}
