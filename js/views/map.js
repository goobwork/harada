import { updateActiveGoal, toggleActionCompletion } from "../state.js";
import {
  BLOCK_TO_PILLAR,
  PILLAR_CELL_POSITIONS,
  ACTION_CATEGORIES,
  getDateKey,
  isActionDoneOnDate,
  getAllActions,
  getFilledPillars
} from "../domain.js";
import { esc, ICONS, openModal, showToast } from "../components.js";

let mapMode = null; // "focus" | "full"
let focusedPillarIdx = null; // null = center 3x3 overview, 0..7 = zoomed pillar 3x3

function getDefaultMode() {
  return window.innerWidth >= 768 ? "full" : "focus";
}

function openPillarInspector(goal, pillarIndex) {
  const pillar = goal.pillars[pillarIndex];
  const goalTitle = goal.ambition.statement || goal.ambition.rawGoal || "Ultimate Goal";
  const body = `
    <div style="display:flex;flex-direction:column;gap:16px;">
      <div class="tiny muted">Lineage: <strong style="color:var(--ink);">${esc(goalTitle.slice(0, 60))}</strong> → Pillar ${pillarIndex + 1}</div>
      <div class="field">
        <label class="field-label">Pillar ${pillarIndex + 1} Title</label>
        <input type="text" class="input" data-edit-pillar-title value="${esc(pillar.title)}" placeholder="Name this essential pillar..." />
      </div>
      <div style="display:flex;gap:10px;justify-content:flex-end;">
        <button type="button" class="btn btn-secondary" data-zoom-pillar>Open 8 Actions</button>
        <button type="button" class="btn btn-primary" data-save-pillar>Save</button>
      </div>
    </div>
  `;
  openModal(`Pillar ${pillarIndex + 1}`, body, (root, close) => {
    const input = root.querySelector("[data-edit-pillar-title]");
    root.querySelector("[data-save-pillar]")?.addEventListener("click", () => {
      updateActiveGoal((g) => { g.pillars[pillarIndex].title = input.value.trim(); });
      close();
      showToast("Pillar saved");
    });
    root.querySelector("[data-zoom-pillar]")?.addEventListener("click", () => {
      updateActiveGoal((g) => { g.pillars[pillarIndex].title = input.value.trim(); });
      focusedPillarIdx = pillarIndex;
      mapMode = "focus";
      close();
      // trigger re-render via updateActiveGoal
      updateActiveGoal(() => {});
    });
  });
}

function openActionInspector(goal, pillarIndex, slotIndex) {
  const pillar = goal.pillars[pillarIndex];
  const action = pillar.actions[slotIndex];
  const todayKey = getDateKey();
  const done = isActionDoneOnDate(goal, action, todayKey);
  const goalTitle = goal.ambition.statement || goal.ambition.rawGoal || "Ultimate Goal";
  const pillarTitle = pillar.title.trim() || `Pillar ${pillarIndex + 1}`;

  const body = `
    <div style="display:flex;flex-direction:column;gap:16px;">
      <div class="card card-tight" style="background:var(--bg);">
        <div class="eyebrow" style="margin-bottom:4px;">Lineage</div>
        <div class="tiny muted">${esc(goalTitle.slice(0, 70))}</div>
        <div class="tiny" style="color:var(--accent);margin-top:2px;">↳ ${esc(pillarTitle)} → Action ${slotIndex + 1}</div>
      </div>

      <div class="field">
        <label class="field-label">Actionable Behavior / Task</label>
        <textarea class="textarea" style="min-height:80px;" data-edit-action-text placeholder="Describe a concrete, repeatable action...">${esc(action.text)}</textarea>
      </div>

      <div class="field">
        <label class="field-label">Category</label>
        <div class="chip-row">
          ${ACTION_CATEGORIES.map((c) => `
            <button type="button" class="chip ${action.category === c.id ? "selected" : ""}" data-edit-cat="${c.id}">${esc(c.label)}</button>
          `).join("")}
        </div>
      </div>

      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
        <button type="button" class="chip ${action.priority ? "selected" : ""}" data-edit-priority>
          ${ICONS.star} ${action.priority ? "Pinned Priority" : "Pin as Top Priority"}
        </button>
        ${action.text.trim() ? `
          <button type="button" class="chip ${done ? "selected" : ""}" data-edit-toggle-done>
            ${done ? "Completed Today ✓" : "Mark Done Today"}
          </button>
        ` : ""}
      </div>

      <div style="display:flex;justify-content:space-between;gap:10px;padding-top:8px;border-top:1px solid var(--border);">
        <button type="button" class="btn btn-ghost btn-sm" data-clear-action>Clear</button>
        <button type="button" class="btn btn-primary" data-save-action>Save Action</button>
      </div>
    </div>
  `;

  let selectedCat = action.category;
  let selectedPriority = action.priority;

  openModal(`${pillarTitle} · Action ${slotIndex + 1}`, body, (root, close) => {
    const ta = root.querySelector("[data-edit-action-text]");
    root.querySelectorAll("[data-edit-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedCat = btn.getAttribute("data-edit-cat");
        root.querySelectorAll("[data-edit-cat]").forEach((b) => b.classList.toggle("selected", b === btn));
      });
    });
    const prioBtn = root.querySelector("[data-edit-priority]");
    prioBtn?.addEventListener("click", () => {
      selectedPriority = !selectedPriority;
      prioBtn.classList.toggle("selected", selectedPriority);
      prioBtn.innerHTML = `${ICONS.star} ${selectedPriority ? "Pinned Priority" : "Pin as Top Priority"}`;
    });
    root.querySelector("[data-edit-toggle-done]")?.addEventListener("click", () => {
      toggleActionCompletion(action.id, todayKey);
      close();
    });
    root.querySelector("[data-clear-action]")?.addEventListener("click", () => {
      updateActiveGoal((g) => {
        const a = g.pillars[pillarIndex].actions[slotIndex];
        a.text = "";
        a.priority = false;
      });
      close();
      showToast("Cell cleared");
    });
    root.querySelector("[data-save-action]")?.addEventListener("click", () => {
      updateActiveGoal((g) => {
        const a = g.pillars[pillarIndex].actions[slotIndex];
        a.text = ta.value.trim();
        a.category = selectedCat;
        a.priority = selectedPriority;
        a.priorityOrder = selectedPriority ? (a.priorityOrder < 99 ? a.priorityOrder : Date.now() % 10000) : 99;
      });
      close();
      showToast("Action updated");
    });
  });
}

function renderFocusView(goal) {
  const goalTitle = goal.ambition.statement || goal.ambition.rawGoal || "Ultimate Goal";

  if (focusedPillarIdx === null) {
    // Center 3x3 overview: Goal in center, 8 Pillars around it
    let cells = "";
    for (let pos = 0; pos < 9; pos++) {
      if (pos === 4) {
        cells += `
          <div class="focus-cell center-goal" aria-label="Ultimate Goal">
            <span class="eyebrow" style="color:#F5F4F0;font-size:10px;">Goal</span>
            <span class="focus-cell-title">${esc(goalTitle)}</span>
            <span class="focus-cell-meta" style="color:rgba(245,244,240,0.8);">Center</span>
          </div>
        `;
      } else {
        const pIdx = PILLAR_CELL_POSITIONS.indexOf(pos);
        const p = goal.pillars[pIdx];
        const count = p.actions.filter((a) => a.text.trim()).length;
        const empty = !p.title.trim();
        cells += `
          <button type="button" class="focus-cell ${empty ? "empty" : ""}" data-focus-pillar="${pIdx}">
            <span class="eyebrow" style="font-size:10px;">P${pIdx + 1}</span>
            <span class="focus-cell-title">${empty ? "Add pillar…" : esc(p.title)}</span>
            <span class="focus-cell-meta"><span>${count}/8</span><span>→</span></span>
          </button>
        `;
      }
    }
    return `
      <div class="tiny muted" style="margin-bottom:10px;">Tap any pillar to expand its 8 supporting actions.</div>
      <div class="focus-grid">${cells}</div>
    `;
  }

  // Zoomed Pillar 3x3 block
  const p = goal.pillars[focusedPillarIdx];
  let cells = "";
  for (let pos = 0; pos < 9; pos++) {
    if (pos === 4) {
      cells += `
        <button type="button" class="focus-cell center-pillar" data-inspect-pillar="${focusedPillarIdx}">
          <span class="eyebrow accent" style="font-size:10px;">Pillar ${focusedPillarIdx + 1}</span>
          <span class="focus-cell-title">${esc(p.title.trim() || "Name pillar…")}</span>
          <span class="focus-cell-meta"><span>Edit</span></span>
        </button>
      `;
    } else {
      const slot = PILLAR_CELL_POSITIONS.indexOf(pos);
      const a = p.actions[slot];
      const empty = !a.text.trim();
      cells += `
        <button type="button" class="focus-cell ${empty ? "empty" : ""}" data-inspect-action="${focusedPillarIdx}:${slot}">
          <span class="eyebrow" style="font-size:10px;">A${slot + 1}${a.priority ? " ★" : ""}</span>
          <span class="focus-cell-title">${empty ? "Add action…" : esc(a.text)}</span>
          <span class="focus-cell-meta"><span>${empty ? "+" : esc(a.category)}</span></span>
        </button>
      `;
    }
  }
  return `
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">
      <button type="button" class="btn btn-secondary btn-sm" data-focus-back>${ICONS.arrowLeft} All 8 Pillars</button>
      <span class="tiny muted">Pillar ${focusedPillarIdx + 1} of 8</span>
    </div>
    <div class="focus-grid">${cells}</div>
  `;
}

function renderFull9x9(goal) {
  const goalTitle = goal.ambition.statement || goal.ambition.rawGoal || "Ultimate Goal";
  let blocksHtml = "";

  for (let blockIdx = 0; blockIdx < 9; blockIdx++) {
    const isCenterBlock = blockIdx === 4;
    let cellsHtml = "";

    for (let cellPos = 0; cellPos < 9; cellPos++) {
      if (isCenterBlock) {
        if (cellPos === 4) {
          cellsHtml += `<div class="cell-9x9 is-goal" title="${esc(goalTitle)}"><span>${esc(goalTitle)}</span></div>`;
        } else {
          const pIdx = PILLAR_CELL_POSITIONS.indexOf(cellPos);
          const p = goal.pillars[pIdx];
          const empty = !p.title.trim();
          cellsHtml += `<button type="button" class="cell-9x9 is-pillar ${empty ? "is-empty" : ""}" data-inspect-pillar="${pIdx}"><span>${empty ? `Pillar ${pIdx + 1}` : esc(p.title)}</span></button>`;
        }
      } else {
        const pIdx = BLOCK_TO_PILLAR[blockIdx];
        const p = goal.pillars[pIdx];
        if (cellPos === 4) {
          const empty = !p.title.trim();
          cellsHtml += `<button type="button" class="cell-9x9 is-pillar ${empty ? "is-empty" : ""}" data-inspect-pillar="${pIdx}"><span>${empty ? `Pillar ${pIdx + 1}` : esc(p.title)}</span></button>`;
        } else {
          const slot = PILLAR_CELL_POSITIONS.indexOf(cellPos);
          const a = p.actions[slot];
          const empty = !a.text.trim();
          cellsHtml += `<button type="button" class="cell-9x9 ${empty ? "is-empty" : ""} ${a.priority ? "is-priority" : ""}" data-inspect-action="${pIdx}:${slot}"><span>${empty ? "+" : esc(a.text)}</span></button>`;
        }
      }
    }
    blocksHtml += `<div class="block-3x3 ${isCenterBlock ? "center-block" : ""}">${cellsHtml}</div>`;
  }

  return `<div class="grid-9x9-scroll"><div class="grid-9x9">${blocksHtml}</div></div>`;
}

export function renderMap(container, goal, { openGuidedBuilder, openPrintView }) {
  if (!mapMode) mapMode = getDefaultMode();
  const filledPillars = getFilledPillars(goal).length;
  const filledActions = getAllActions(goal).length;

  container.innerHTML = `
    <div class="fade-in">
      <div class="map-toolbar">
        <div>
          <div class="eyebrow">Open Window 64</div>
          <div class="tiny muted tabular">${filledPillars}/8 pillars · ${filledActions}/64 actions</div>
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <div class="segmented" role="tablist" aria-label="Chart view mode">
            <button type="button" class="${mapMode === "focus" ? "active" : ""}" data-map-mode="focus">Focus</button>
            <button type="button" class="${mapMode === "full" ? "active" : ""}" data-map-mode="full">Full 9×9</button>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" data-open-builder>Guided Builder</button>
          <button type="button" class="btn btn-secondary btn-sm" data-open-print>${ICONS.print} Print</button>
        </div>
      </div>

      ${mapMode === "focus" ? renderFocusView(goal) : renderFull9x9(goal)}
    </div>
  `;

  container.querySelectorAll("[data-map-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      mapMode = btn.getAttribute("data-map-mode");
      renderMap(container, goal, { openGuidedBuilder, openPrintView });
    });
  });

  container.querySelector("[data-open-builder]")?.addEventListener("click", () => openGuidedBuilder());
  container.querySelector("[data-open-print]")?.addEventListener("click", () => openPrintView(goal));

  container.querySelectorAll("[data-focus-pillar]").forEach((btn) => {
    btn.addEventListener("click", () => {
      focusedPillarIdx = Number(btn.getAttribute("data-focus-pillar"));
      renderMap(container, goal, { openGuidedBuilder, openPrintView });
    });
  });

  container.querySelector("[data-focus-back]")?.addEventListener("click", () => {
    focusedPillarIdx = null;
    renderMap(container, goal, { openGuidedBuilder, openPrintView });
  });

  container.querySelectorAll("[data-inspect-pillar]").forEach((btn) => {
    btn.addEventListener("click", () => {
      openPillarInspector(goal, Number(btn.getAttribute("data-inspect-pillar")));
    });
  });

  container.querySelectorAll("[data-inspect-action]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const [pIdx, slot] = btn.getAttribute("data-inspect-action").split(":").map(Number);
      openActionInspector(goal, pIdx, slot);
    });
  });
}
