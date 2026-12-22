import { addProgressLog, updateActiveGoal, setActiveTab } from "../state.js";
import { getSevenDayReview, getAllActions, formatShortDate } from "../domain.js";
import { esc, ICONS, showToast } from "../components.js";

export function renderReview(container, goal, { openSelfAnalysis }) {
  const rev = getSevenDayReview(goal);
  const allActions = getAllActions(goal);
  const srVals = Object.values(goal.selfAnalysis?.selfReliance || {}).filter((v) => typeof v === "number");
  const srAvg = srVals.length ? (srVals.reduce((a, b) => a + b, 0) / srVals.length).toFixed(1) : null;

  container.innerHTML = `
    <div class="fade-in" style="display:flex;flex-direction:column;gap:20px;">
      <div>
        <div class="eyebrow accent">Weekly Review</div>
        <h1 class="h1" style="margin-top:4px;">Execution vs. Outcome</h1>
      </div>

      <!-- Separate Activity Completion from Actual Goal Progress -->
      <div class="metric-grid">
        <div class="card" style="display:flex;flex-direction:column;gap:8px;">
          <span class="tiny muted">7-Day Activity Rate</span>
          <span class="h1 tabular" data-review-7d-rate>${rev.rate7d}%</span>
          <div class="bar-track"><div class="bar-fill neutral" style="width:${rev.rate7d}%"></div></div>
          <span class="tiny muted tabular">Overall: ${rev.overallRate}% · ${rev.activeDays}/7 active days</span>
        </div>

        <div class="card" style="display:flex;flex-direction:column;gap:8px;border-color:var(--accent-border);">
          <span class="tiny muted">Actual Goal Progress</span>
          <span class="h1 tabular" data-review-outcome-pct>${rev.outcome.pct !== null ? rev.outcome.pct + "%" : "—"}</span>
          <div class="bar-track"><div class="bar-fill" style="width:${rev.outcome.pct ?? 0}%"></div></div>
          <span class="tiny muted tabular">
            ${rev.outcome.metricName
              ? esc(`${rev.outcome.current || "0"} / ${rev.outcome.target || "?"} ${rev.outcome.unit}`)
              : "Set a metric to track"}
          </span>
        </div>
      </div>

      <!-- Log Actual Measurable Progress -->
      <section class="card" style="display:flex;flex-direction:column;gap:12px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <span class="eyebrow">Update Measurable Progress</span>
          ${rev.outcome.latestDate ? `<span class="tiny muted tabular">Last logged ${esc(formatShortDate(rev.outcome.latestDate))}</span>` : ""}
        </div>
        <p class="tiny muted" style="margin:0;">Checking off daily habits measures effort. Log your real-world metric here to verify you are actually moving closer to your goal.</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <input type="text" class="input tabular" style="flex:1;min-width:120px;" data-progress-val placeholder="Current ${esc(rev.outcome.metricName || "value")} (${esc(rev.outcome.unit || "number")})" />
          <button type="button" class="btn btn-accent" data-log-progress>Log Check-in</button>
        </div>
      </section>

      <!-- 7-Day Rhythm -->
      <section class="card">
        <div class="eyebrow">7-Day Execution Rhythm</div>
        <div class="rhythm-row">
          ${rev.dailyBreakdown.map((d) => `
            <div class="rhythm-day">
              <div class="rhythm-bar-wrap" title="${esc(d.dateKey)}: ${d.doneCount} completed">
                <div class="rhythm-bar" style="height:${d.pct}%"></div>
              </div>
              <span class="tiny muted">${esc(d.label)}</span>
              <span class="tiny tabular" style="color:var(--ink-secondary);">${d.doneCount}</span>
            </div>
          `).join("")}
        </div>
      </section>

      <!-- Neglected Pillars -->
      <section class="card" style="display:flex;flex-direction:column;gap:10px;">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span class="eyebrow">Neglected Pillars (7 Days)</span>
          <button type="button" class="btn btn-ghost btn-sm" data-go-map>Open Map →</button>
        </div>
        ${rev.neglectedPillars.length ? rev.neglectedPillars.map((p) => `
          <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid var(--border);">
            <div>
              <div class="small" style="font-weight:500;">${esc(p.title)}</div>
              <div class="tiny muted">${p.actionCount} actions defined</div>
            </div>
            <span class="pill-tag ${p.completions7d === 0 ? "accent" : ""} tabular">${p.completions7d} done (${p.rate}%)</span>
          </div>
        `).join("") : `
          <div class="small muted">${rev.pillarStats.length ? "Every defined pillar has active execution this week." : "Define pillars in your 64 Chart to track pillar balance."}</div>
        `}
      </section>

      <!-- Recurring Obstacles -->
      <section class="card" style="display:flex;flex-direction:column;gap:10px;">
        <span class="eyebrow">Recurring Obstacles (From Journal)</span>
        ${rev.recurringObstacles.length ? `
          <div class="chip-row">
            ${rev.recurringObstacles.map((o) => `
              <span class="pill-tag accent tabular">${esc(o.label)} · ${o.count}×</span>
            `).join("")}
          </div>
        ` : `
          <div class="small muted">Tag obstacles during your evening check-in to surface recurring patterns here.</div>
        `}
      </section>

      <!-- Next Week's Top Priorities -->
      <section class="card" style="display:flex;flex-direction:column;gap:10px;">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span class="eyebrow">Next Week's Top Priorities</span>
          <span class="tiny muted">Top 3 appear first on Today</span>
        </div>
        ${allActions.length ? `
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${allActions.map((a) => `
              <button type="button" class="card card-tight" style="display:flex;justify-content:space-between;align-items:center;gap:10px;text-align:left;background:var(--bg);" data-review-toggle-prio="${a.id}">
                <div>
                  <div class="small">${esc(a.text)}</div>
                  <div class="tiny muted">${esc(a.pillarTitle)}</div>
                </div>
                <span class="chip ${a.priority ? "selected" : ""}">${ICONS.star} ${a.priority ? "Priority" : "Pin"}</span>
              </button>
            `).join("")}
          </div>
        ` : `<div class="small muted">Add actions in your 64 Chart to select priorities.</div>`}
      </section>

      <!-- Self-Analysis Access -->
      <button type="button" class="card card-tight" style="display:flex;justify-content:space-between;align-items:center;text-align:left;width:100%;" data-open-self-analysis>
        <div>
          <div class="small" style="font-weight:500;">Self-Analysis &amp; Self-Reliance</div>
          <div class="tiny muted">${srAvg ? `Self-Reliance score: ${srAvg}/5.0 · Tap to revisit` : "Complete or update your honest baseline"}</div>
        </div>
        <span class="eyebrow">Edit →</span>
      </button>
    </div>
  `;

  const valInput = container.querySelector("[data-progress-val]");
  container.querySelector("[data-log-progress]")?.addEventListener("click", () => {
    const val = valInput?.value.trim();
    if (!val) {
      showToast("Enter your current measurement first.");
      valInput?.focus();
      return;
    }
    addProgressLog(val);
    showToast("Goal progress updated");
  });

  container.querySelector("[data-go-map]")?.addEventListener("click", () => setActiveTab("map"));

  container.querySelectorAll("[data-review-toggle-prio]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-review-toggle-prio");
      updateActiveGoal((g) => {
        for (const p of g.pillars) {
          const a = p.actions.find((x) => x.id === id);
          if (a) {
            a.priority = !a.priority;
            a.priorityOrder = a.priority ? Date.now() % 10000 : 99;
            break;
          }
        }
      });
    });
  });

  container.querySelector("[data-open-self-analysis]")?.addEventListener("click", () => {
    openSelfAnalysis();
  });
}
