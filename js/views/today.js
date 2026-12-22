import { toggleActionCompletion, setActiveTab, updateActiveGoal } from "../state.js";
import {
  getDateKey,
  formatShortDate,
  daysUntil,
  getTodayActions,
  getDailyCompletionStats,
  getStreak,
  getAllActions,
  getFilledPillars,
  isActionDoneOnDate,
  getWeeklyCompletionsCount,
  ACTION_CATEGORIES
} from "../domain.js";
import { esc, ICONS } from "../components.js";

function categoryLabel(catId) {
  return ACTION_CATEGORIES.find((c) => c.id === catId)?.short || "Daily";
}

function renderActionRow(goal, action, todayKey, isPriority) {
  const done = isActionDoneOnDate(goal, action, todayKey);
  const weeklyInfo = action.category === "weekly"
    ? ` · ${getWeeklyCompletionsCount(goal, action.id, todayKey)}/${action.weeklyTarget || 3} this wk`
    : "";

  return `
    <button type="button" class="action-row ${isPriority ? "priority" : ""} ${done ? "done" : ""}" data-toggle-action="${action.id}" aria-pressed="${done}">
      <span class="check-circle" aria-hidden="true">${done ? ICONS.check : ""}</span>
      <span class="action-content">
        <span class="action-text" style="display:block;">${esc(action.text)}</span>
        <span class="action-meta">
          <span>${esc(action.pillarTitle)}</span>
          <span class="pill-tag ${isPriority ? "accent" : ""}">${esc(categoryLabel(action.category))}${weeklyInfo}</span>
        </span>
      </span>
    </button>
  `;
}

export function renderToday(container, goal, { openGuidedBuilder }) {
  const todayKey = getDateKey();
  const { topThree, rest } = getTodayActions(goal, todayKey);
  const stats = getDailyCompletionStats(goal, todayKey);
  const streak = getStreak(goal, todayKey);
  const totalActions = getAllActions(goal).length;
  const filledPillars = getFilledPillars(goal).length;
  const daysLeft = daysUntil(goal.ambition.targetDate, todayKey);
  const hasTodayReflection = (goal.journal || []).some((j) => j.dateKey === todayKey);

  const nextAction = topThree.find((a) => !isActionDoneOnDate(goal, a, todayKey))
    || rest.find((a) => !isActionDoneOnDate(goal, a, todayKey));

  container.innerHTML = `
    <div class="fade-in">
      <section class="goal-banner" aria-label="Ultimate Goal">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
          <span class="eyebrow accent">Where I am going</span>
          ${goal.ambition.targetDate ? `
            <span class="tiny muted tabular">${daysLeft !== null && daysLeft >= 0 ? `${daysLeft}d left · ` : ""}${esc(formatShortDate(goal.ambition.targetDate))}</span>
          ` : ""}
        </div>
        <h1 class="goal-statement">${esc(goal.ambition.statement || goal.ambition.rawGoal || "Untitled Goal")}</h1>
        <div class="status-strip" aria-label="Where I am currently">
          <div class="stat-cell">
            <span class="stat-value" data-today-progress>${stats.completed}/${stats.total} <span class="tiny muted">(${stats.pct}%)</span></span>
            <span class="stat-label">Today</span>
          </div>
          <div class="stat-cell">
            <span class="stat-value">${streak} <span class="tiny muted">${streak === 1 ? "day" : "days"}</span></span>
            <span class="stat-label">Streak</span>
          </div>
          <div class="stat-cell">
            <span class="stat-value">${filledPillars}/8 · ${totalActions}/64</span>
            <span class="stat-label">64 Chart</span>
          </div>
        </div>
      </section>

      ${nextAction ? `
        <div class="card card-tight" style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:16px;border-color:var(--accent-border);">
          <div>
            <div class="eyebrow accent" style="margin-bottom:2px;">Next action</div>
            <div class="small" style="font-weight:500;">${esc(nextAction.text)}</div>
          </div>
          <button type="button" class="btn btn-accent btn-sm" data-toggle-action="${nextAction.id}">Done</button>
        </div>
      ` : stats.total > 0 ? `
        <div class="card card-tight" style="margin-bottom:16px;border-color:rgba(78,159,110,0.38);background:var(--success-soft);">
          <div class="small" style="font-weight:500;">All scheduled actions complete for today.</div>
        </div>
      ` : ""}

      <div class="section-header">
        <span class="eyebrow">Top Priorities</span>
        <span class="tiny muted tabular">${esc(formatShortDate(todayKey))}</span>
      </div>
      ${topThree.length ? `
        <div class="action-list" data-top-priorities>
          ${topThree.map((a) => renderActionRow(goal, a, todayKey, true)).join("")}
        </div>
      ` : `
        <div class="card card-tight small muted">No top priorities pinned yet. Tap any action in Map or Review to pin up to 3 priorities.</div>
      `}

      ${rest.length ? `
        <div class="section-header">
          <span class="eyebrow">Today's Habits &amp; Tasks</span>
          <span class="tiny muted tabular">${rest.length} items</span>
        </div>
        <div class="action-list" data-other-actions>
          ${rest.map((a) => renderActionRow(goal, a, todayKey, false)).join("")}
        </div>
      ` : ""}

      <div style="display:flex;flex-direction:column;gap:10px;margin-top:24px;">
        ${!hasTodayReflection ? `
          <button type="button" class="card card-tight" style="display:flex;justify-content:space-between;align-items:center;text-align:left;width:100%;" data-go-journal>
            <div>
              <div class="small" style="font-weight:500;">Evening Check-in</div>
              <div class="tiny muted">Under 2 minutes · 5 skippable questions</div>
            </div>
            <span class="eyebrow accent">Reflect →</span>
          </button>
        ` : ""}

        ${totalActions < 64 ? `
          <button type="button" class="card card-tight" style="display:flex;justify-content:space-between;align-items:center;text-align:left;width:100%;" data-continue-chart>
            <div>
              <div class="small" style="font-weight:500;">Continue building your 64 Chart</div>
              <div class="tiny muted">${filledPillars}/8 pillars · ${totalActions}/64 actions defined</div>
            </div>
            <span class="eyebrow">Expand →</span>
          </button>
        ` : ""}
      </div>
    </div>
  `;

  container.querySelectorAll("[data-toggle-action]").forEach((btn) => {
    btn.addEventListener("click", () => {
      toggleActionCompletion(btn.getAttribute("data-toggle-action"), todayKey);
    });
  });

  container.querySelector("[data-go-journal]")?.addEventListener("click", () => {
    setActiveTab("journal");
  });

  container.querySelector("[data-continue-chart]")?.addEventListener("click", () => {
    openGuidedBuilder();
  });
}
