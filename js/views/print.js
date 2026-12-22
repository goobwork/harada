import { BLOCK_TO_PILLAR, PILLAR_CELL_POSITIONS, formatShortDate } from "../domain.js";
import { esc } from "../components.js";

export function openPrintView(goal) {
  const root = document.getElementById("print-root");
  if (!root || !goal) return;

  const goalTitle = goal.ambition.statement || goal.ambition.rawGoal || "Ultimate Goal";
  const metricText = goal.ambition.metricName
    ? `${goal.ambition.metricName}: ${goal.ambition.baselineValue || "0"} → ${goal.ambition.targetValue || "?"} ${goal.ambition.unit || ""}`
    : "";

  let blocksHtml = "";
  for (let blockIdx = 0; blockIdx < 9; blockIdx++) {
    const isCenter = blockIdx === 4;
    let cellsHtml = "";
    for (let cellPos = 0; cellPos < 9; cellPos++) {
      if (isCenter) {
        if (cellPos === 4) {
          cellsHtml += `<div class="print-cell goal">${esc(goalTitle)}</div>`;
        } else {
          const pIdx = PILLAR_CELL_POSITIONS.indexOf(cellPos);
          const p = goal.pillars[pIdx];
          cellsHtml += `<div class="print-cell pillar">${esc(p.title.trim() || `Pillar ${pIdx + 1}`)}</div>`;
        }
      } else {
        const pIdx = BLOCK_TO_PILLAR[blockIdx];
        const p = goal.pillars[pIdx];
        if (cellPos === 4) {
          cellsHtml += `<div class="print-cell pillar">${esc(p.title.trim() || `Pillar ${pIdx + 1}`)}</div>`;
        } else {
          const slot = PILLAR_CELL_POSITIONS.indexOf(cellPos);
          const a = p.actions[slot];
          cellsHtml += `<div class="print-cell">${esc(a.text.trim())}</div>`;
        }
      }
    }
    blocksHtml += `<div class="print-block ${isCenter ? "center" : ""}">${cellsHtml}</div>`;
  }

  root.innerHTML = `
    <div class="print-toolbar">
      <strong style="font-size:14px;letter-spacing:0.14em;">HARADA · OPEN WINDOW 64</strong>
      <div style="display:flex;gap:8px;">
        <button type="button" class="btn btn-sm" style="background:#111;color:#fff;" data-trigger-print>Print / Save PDF</button>
        <button type="button" class="btn btn-sm" style="background:#eee;color:#111;" data-close-print>Close</button>
      </div>
    </div>
    <div class="print-sheet">
      <div class="print-header">
        <div>
          <div style="font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#666;">HARADA METHOD · 64 CHART</div>
          <h1 style="font-size:20px;margin:4px 0 0;">${esc(goalTitle)}</h1>
        </div>
        <div style="text-align:right;font-size:12px;color:#444;">
          ${goal.ambition.targetDate ? `<div>Target: ${esc(formatShortDate(goal.ambition.targetDate))}</div>` : ""}
          ${metricText ? `<div>${esc(metricText)}</div>` : ""}
        </div>
      </div>
      <div class="print-grid">${blocksHtml}</div>
    </div>
  `;

  root.classList.add("active");
  root.setAttribute("aria-hidden", "false");

  root.querySelector("[data-trigger-print]")?.addEventListener("click", () => {
    window.print();
  });
  root.querySelector("[data-close-print]")?.addEventListener("click", () => {
    root.classList.remove("active");
    root.setAttribute("aria-hidden", "true");
    root.innerHTML = "";
  });
}
