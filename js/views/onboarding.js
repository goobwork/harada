import { updateActiveGoal, setActiveTab } from "../state.js";
import {
  STAGE1_QUESTIONS,
  SELF_RELIANCE_DIMENSIONS,
  GENERIC_PILLAR_SUGGESTIONS,
  GENERIC_ACTION_TEMPLATES
} from "../coaching.js";
import {
  ACTION_CATEGORIES,
  getAllActions,
  getFilledPillars,
  getDateKey,
  shiftDateKey,
  formatShortDate,
  BLOCK_TO_PILLAR,
  PILLAR_CELL_POSITIONS
} from "../domain.js";
import { esc, ICONS, showToast } from "../components.js";

let stuckOpen = false;
let showExample = false;
let stage3Mode = "pillar"; // "pillar" | "actions"

function renderMini9x9(goal, activePillarIdx) {
  let cellsHtml = "";
  for (let br = 0; br < 3; br++) {
    for (let cr = 0; cr < 3; cr++) {
      for (let bc = 0; bc < 3; bc++) {
        for (let cc = 0; cc < 3; cc++) {
          const blockIdx = br * 3 + bc;
          const cellIdx = cr * 3 + cc;
          let cls = "mini-cell";
          if (blockIdx === 4) {
            if (cellIdx === 4) {
              cls += " goal";
            } else {
              const pIdx = PILLAR_CELL_POSITIONS.indexOf(cellIdx);
              if (goal.pillars[pIdx]?.title.trim()) cls += " pillar-filled";
            }
          } else {
            const pIdx = BLOCK_TO_PILLAR[blockIdx];
            const p = goal.pillars[pIdx];
            if (pIdx === activePillarIdx) cls += " active-block";
            if (cellIdx === 4) {
              if (p?.title.trim()) cls += " pillar-filled";
            } else {
              const slot = PILLAR_CELL_POSITIONS.indexOf(cellIdx);
              if (p?.actions[slot]?.text.trim()) cls += " action-filled";
            }
          }
          cellsHtml += `<div class="${cls}"></div>`;
        }
      }
    }
  }
  return `<div class="mini-9x9" aria-label="64 Chart progress">${cellsHtml}</div>`;
}

function buildGoalTemplates(a) {
  const raw = a.rawGoal.trim() || "achieve my primary objective";
  const datePart = a.targetDate ? ` by ${formatShortDate(a.targetDate)}` : "";
  const metricPart = a.metricName && a.targetValue
    ? `, measured by ${a.metricName} reaching ${a.targetValue}${a.unit ? " " + a.unit : ""}`
    : "";
  return [
    `${raw}${datePart}${metricPart}.`,
    `By ${a.targetDate ? formatShortDate(a.targetDate) : "my target date"}, I will ${raw.charAt(0).toLowerCase() + raw.slice(1)}${metricPart}.`,
    `Achieve ${a.targetValue ? a.targetValue + (a.unit ? " " + a.unit : "") + " in " + (a.metricName || raw) : raw}${datePart}.`
  ];
}

export function renderOnboarding(container, goal) {
  const { stage, step } = goal.onboarding;
  const stageLabels = {
    1: "Stage 1 · Define Ambition",
    2: "Stage 2 · Self-Analysis",
    3: "Stage 3 · The 64 Chart",
    4: "Stage 4 · Ready to Execute"
  };

  let progressPct = 10;
  if (stage === 1) progressPct = Math.round(((step + 1) / 8) * 30);
  if (stage === 2) progressPct = 30 + Math.round(((step + 1) / 7) * 20);
  if (stage === 3) {
    const filledCount = getAllActions(goal).length;
    progressPct = 50 + Math.min(35, Math.round((filledCount / 16) * 35) + 5);
  }
  if (stage === 4) progressPct = 94;

  const canExitToApp = Boolean(goal.onboarding.completed);

  let bodyHtml = "";
  let footerHtml = "";

  if (stage === 1) {
    ({ bodyHtml, footerHtml } = renderStage1(goal, step));
  } else if (stage === 2) {
    ({ bodyHtml, footerHtml } = renderStage2(goal, step));
  } else if (stage === 3) {
    ({ bodyHtml, footerHtml } = renderStage3(goal));
  } else {
    ({ bodyHtml, footerHtml } = renderStage4(goal));
  }

  container.innerHTML = `
    <div class="onboarding-shell fade-in">
      <header class="onboarding-header">
        <span class="eyebrow accent">${esc(stageLabels[stage] || "HARADA")}</span>
        <div style="display:flex;align-items:center;gap:8px;">
          ${canExitToApp ? `<button type="button" class="btn btn-ghost btn-sm" data-exit-onboarding>Done</button>` : ""}
        </div>
      </header>
      <div class="progress-track"><div class="progress-fill" style="width:${progressPct}%"></div></div>
      <div class="onboarding-body">${bodyHtml}</div>
      <footer class="onboarding-footer">${footerHtml}</footer>
    </div>
  `;

  bindOnboardingEvents(container, goal);
}

function renderStage1(goal, step) {
  const a = goal.ambition;

  // Steps 0..5: individual questions
  if (step < STAGE1_QUESTIONS.length) {
    const q = STAGE1_QUESTIONS[step];
    let inputHtml = "";

    if (q.type === "date") {
      const d90 = shiftDateKey(getDateKey(), 90);
      const d180 = shiftDateKey(getDateKey(), 180);
      const d365 = shiftDateKey(getDateKey(), 365);
      inputHtml = `
        <div class="field">
          <input type="date" class="input tabular" data-s1-input="targetDate" value="${esc(a.targetDate)}" />
        </div>
        <div class="chip-row">
          <button type="button" class="chip" data-set-date="${d90}">90 days (${formatShortDate(d90)})</button>
          <button type="button" class="chip" data-set-date="${d180}">6 months</button>
          <button type="button" class="chip" data-set-date="${d365}">1 year</button>
        </div>
      `;
    } else if (q.type === "metric") {
      inputHtml = `
        <div class="field">
          <label class="field-label">What metric proves success?</label>
          <input type="text" class="input" data-s1-input="metricName" placeholder="e.g. Practice hours, 5K time, chapters drafted" value="${esc(a.metricName)}" />
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;">
          <div class="field">
            <label class="field-label">Starting baseline</label>
            <input type="text" class="input tabular" data-s1-input="baselineValue" placeholder="0" value="${esc(a.baselineValue)}" />
          </div>
          <div class="field">
            <label class="field-label">Target value</label>
            <input type="text" class="input tabular" data-s1-input="targetValue" placeholder="100" value="${esc(a.targetValue)}" />
          </div>
          <div class="field">
            <label class="field-label">Unit</label>
            <input type="text" class="input" data-s1-input="unit" placeholder="hours, %, km" value="${esc(a.unit)}" />
          </div>
        </div>
      `;
    } else {
      inputHtml = `
        <div class="field">
          <textarea class="textarea" data-s1-input="${q.key}" placeholder="${esc(q.placeholder)}">${esc(a[q.key])}</textarea>
        </div>
      `;
    }

    const stuckHtml = stuckOpen ? `
      <div class="stuck-panel" data-stuck-panel>
        <div class="eyebrow accent">Coaching prompts</div>
        ${q.stuckPrompts.map((p) => `<p class="small muted" style="margin:0;">${esc(p)}</p>`).join("")}
        ${q.starters?.length ? `
          <div class="eyebrow" style="margin-top:4px;">Tap a starter</div>
          <div class="chip-row">
            ${q.type === "metric"
              ? q.starters.map((s, i) => `<button type="button" class="chip" data-metric-starter="${i}">${esc(s.metricName)} (${esc(s.baselineValue)} → ${esc(s.targetValue)} ${esc(s.unit)})</button>`).join("")
              : q.starters.map((s, i) => `<button type="button" class="chip" data-text-starter="${i}">${esc(s)}…</button>`).join("")
            }
          </div>
        ` : ""}
      </div>
    ` : "";

    const bodyHtml = `
      <div class="eyebrow">Question ${step + 1} of ${STAGE1_QUESTIONS.length}</div>
      <h1 class="h1">${esc(q.title)}</h1>
      <div class="why-box">${esc(q.why)}</div>
      ${inputHtml}
      <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
        <button type="button" class="btn btn-secondary btn-sm" data-toggle-stuck>${stuckOpen ? "Hide guidance" : "I'm stuck"}</button>
        <button type="button" class="btn btn-ghost btn-sm" data-toggle-example>${showExample ? "Hide example" : "See example"}</button>
      </div>
      ${showExample ? `<div class="example-box"><strong>Example:</strong> ${esc(q.example)}</div>` : ""}
      ${stuckHtml}
    `;

    const footerHtml = `
      <button type="button" class="btn btn-ghost" data-s1-back ${step === 0 ? "disabled" : ""}>Back</button>
      <button type="button" class="btn btn-primary" data-s1-next>Continue</button>
    `;
    return { bodyHtml, footerHtml };
  }

  // Step 6: Refine concrete statement
  if (step === 6) {
    const templates = buildGoalTemplates(a);
    const currentStatement = a.statement.trim() || templates[0];
    const bodyHtml = `
      <div class="eyebrow">Refine your objective</div>
      <h1 class="h1">Make your goal concrete.</h1>
      <div class="why-box">A sharp, single-sentence goal sits at the center of your 64 Chart. Pick a template or edit it directly.</div>
      <div class="chip-row">
        ${templates.map((t, i) => `<button type="button" class="chip" data-apply-template="${i}">Template ${i + 1}</button>`).join("")}
      </div>
      <div class="field">
        <label class="field-label">Your ultimate goal statement</label>
        <textarea class="textarea" data-s1-input="statement" placeholder="State your measurable goal clearly...">${esc(currentStatement)}</textarea>
      </div>
    `;
    const footerHtml = `
      <button type="button" class="btn btn-ghost" data-s1-back>Back</button>
      <button type="button" class="btn btn-primary" data-s1-next>Review goal</button>
    `;
    return { bodyHtml, footerHtml };
  }

  // Step 7: Finalized Goal Approval
  const templates = buildGoalTemplates(a);
  const finalStatement = a.statement.trim() || templates[0];
  const bodyHtml = `
    <div class="eyebrow accent">Center of your Harada Chart</div>
    <h1 class="h1">Approve your primary goal.</h1>
    <div class="card-elevated" style="display:flex;flex-direction:column;gap:14px;">
      <div style="font-size:20px;font-weight:600;line-height:1.35;">${esc(finalStatement)}</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;padding-top:12px;border-top:1px solid var(--border);">
        <div>
          <div class="tiny muted">Target Date</div>
          <div class="small tabular" style="font-weight:500;">${a.targetDate ? esc(formatShortDate(a.targetDate)) : "Not set"}</div>
        </div>
        <div>
          <div class="tiny muted">Measure of Success</div>
          <div class="small tabular" style="font-weight:500;">${a.metricName ? esc(`${a.metricName}: ${a.baselineValue || "0"} → ${a.targetValue || "?"} ${a.unit}`) : "Not set"}</div>
        </div>
      </div>
      ${a.whyMatters ? `<div class="small muted"><strong style="color:var(--ink);">Why:</strong> ${esc(a.whyMatters)}</div>` : ""}
    </div>
  `;
  const footerHtml = `
    <button type="button" class="btn btn-ghost" data-s1-back>Edit</button>
    <button type="button" class="btn btn-accent" data-approve-goal>Approve &amp; continue</button>
  `;
  return { bodyHtml, footerHtml };
}

function renderStage2(goal, step) {
  const sa = goal.selfAnalysis;

  if (step === 0) {
    const bodyHtml = `
      <div class="eyebrow">Honest baseline</div>
      <h1 class="h1">Where are you starting from?</h1>
      <div class="why-box">Self-analysis reveals what helps and what holds you back across mindset, skills, physical condition, and lifestyle.</div>
      <div class="card" style="display:flex;flex-direction:column;gap:12px;">
        <p class="small muted" style="margin:0;">Want momentum first? You can skip self-analysis right now, establish your first meaningful actions in under five minutes, and return here anytime from Review.</p>
        <button type="button" class="btn btn-primary btn-block" data-s2-start>Begin Self-Analysis (~3 min)</button>
        <button type="button" class="btn btn-secondary btn-block" data-s2-skip>Skip for now — go straight to your first actions</button>
      </div>
    `;
    const footerHtml = `
      <button type="button" class="btn btn-ghost" data-s2-back>Back</button>
      <span></span>
    `;
    return { bodyHtml, footerHtml };
  }

  if (step === 1) {
    const bodyHtml = `
      <div class="eyebrow">Self-Analysis · 1 of 6</div>
      <h1 class="h1">Mindset &amp; Skills</h1>
      <div class="why-box">Honest awareness of your current capabilities prevents unrealistic plans and highlights high-leverage training.</div>
      <div class="field">
        <label class="field-label">Mindset strengths</label>
        <input class="input" data-sa-nested="mindset.strengths" placeholder="e.g. Calm under pressure, curious" value="${esc(sa.mindset.strengths)}" />
      </div>
      <div class="field">
        <label class="field-label">Mindset weaknesses</label>
        <input class="input" data-sa-nested="mindset.weaknesses" placeholder="e.g. Overplanning instead of starting" value="${esc(sa.mindset.weaknesses)}" />
      </div>
      <div class="field">
        <label class="field-label">Skills strengths</label>
        <input class="input" data-sa-nested="skills.strengths" placeholder="e.g. Writing clearly, breaking down problems" value="${esc(sa.skills.strengths)}" />
      </div>
      <div class="field">
        <label class="field-label">Skills gaps to close</label>
        <input class="input" data-sa-nested="skills.weaknesses" placeholder="e.g. Consistency with daily drills" value="${esc(sa.skills.weaknesses)}" />
      </div>
    `;
    return {
      bodyHtml,
      footerHtml: `<button type="button" class="btn btn-ghost" data-s2-back>Back</button><button type="button" class="btn btn-primary" data-s2-next>Continue</button>`
    };
  }

  if (step === 2) {
    const bodyHtml = `
      <div class="eyebrow">Self-Analysis · 2 of 6</div>
      <h1 class="h1">Physical Condition &amp; Lifestyle</h1>
      <div class="why-box">Execution depends on energy. Sleep, movement, and daily schedule quietly determine whether habits survive busy weeks.</div>
      <div class="field">
        <label class="field-label">Physical condition — what works</label>
        <input class="input" data-sa-nested="physical.strengths" placeholder="e.g. Consistent energy in the morning" value="${esc(sa.physical.strengths)}" />
      </div>
      <div class="field">
        <label class="field-label">Physical condition — what needs work</label>
        <input class="input" data-sa-nested="physical.weaknesses" placeholder="e.g. Late nights, afternoon fatigue" value="${esc(sa.physical.weaknesses)}" />
      </div>
      <div class="field">
        <label class="field-label">Lifestyle — supportive routines</label>
        <input class="input" data-sa-nested="lifestyle.strengths" placeholder="e.g. Quiet mornings before 8 AM" value="${esc(sa.lifestyle.strengths)}" />
      </div>
      <div class="field">
        <label class="field-label">Lifestyle — friction points</label>
        <input class="input" data-sa-nested="lifestyle.weaknesses" placeholder="e.g. Unstructured evenings, phone scrolling" value="${esc(sa.lifestyle.weaknesses)}" />
      </div>
    `;
    return {
      bodyHtml,
      footerHtml: `<button type="button" class="btn btn-ghost" data-s2-back>Back</button><button type="button" class="btn btn-primary" data-s2-next>Continue</button>`
    };
  }

  if (step === 3) {
    const bodyHtml = `
      <div class="eyebrow">Self-Analysis · 3 of 6</div>
      <h1 class="h1">Past Successes &amp; Failures</h1>
      <div class="why-box">Your past holds proof of what makes you follow through — and the exact patterns that derail you.</div>
      <div class="field">
        <label class="field-label">What helped you succeed on hard goals before?</label>
        <textarea class="textarea" data-sa-field="pastSuccesses" placeholder="e.g. Clear daily minimums, visible tracking, accountability...">${esc(sa.pastSuccesses)}</textarea>
      </div>
      <div class="field">
        <label class="field-label">What caused past goals to stall or fail?</label>
        <textarea class="textarea" data-sa-field="pastFailures" placeholder="e.g. Designing complex systems instead of executing day one...">${esc(sa.pastFailures)}</textarea>
      </div>
    `;
    return {
      bodyHtml,
      footerHtml: `<button type="button" class="btn btn-ghost" data-s2-back>Back</button><button type="button" class="btn btn-primary" data-s2-next>Continue</button>`
    };
  }

  if (step === 4) {
    const bodyHtml = `
      <div class="eyebrow">Self-Analysis · 4 of 6</div>
      <h1 class="h1">Obstacles &amp; Resources</h1>
      <div class="why-box">Anticipating friction before it arrives turns willpower into simple preparation.</div>
      <div class="field">
        <label class="field-label">Limiting behaviors to watch</label>
        <input class="input" data-sa-field="limitingBehaviors" placeholder="e.g. Researching endlessly before acting" value="${esc(sa.limitingBehaviors)}" />
      </div>
      <div class="field">
        <label class="field-label">Potential obstacles</label>
        <input class="input" data-sa-field="obstacles" placeholder="e.g. Travel weeks, unexpected work spikes" value="${esc(sa.obstacles)}" />
      </div>
      <div class="field">
        <label class="field-label">Available resources &amp; support</label>
        <input class="input" data-sa-field="resources" placeholder="e.g. Quiet workspace, supportive peers, 45 min/day" value="${esc(sa.resources)}" />
      </div>
    `;
    return {
      bodyHtml,
      footerHtml: `<button type="button" class="btn btn-ghost" data-s2-back>Back</button><button type="button" class="btn btn-primary" data-s2-next>Continue</button>`
    };
  }

  if (step === 5) {
    const bodyHtml = `
      <div class="eyebrow">Self-Analysis · 5 of 6</div>
      <h1 class="h1">Develop, Eliminate, Maintain</h1>
      <div class="why-box">Distill your self-analysis into three concrete directives. Separate items with commas or new lines.</div>
      <div class="field">
        <label class="field-label">Develop (build these)</label>
        <input class="input" data-sa-list="develop" placeholder="e.g. Morning deep work, weekly reviews" value="${esc((sa.develop || []).join(", "))}" />
      </div>
      <div class="field">
        <label class="field-label">Eliminate (stop these)</label>
        <input class="input" data-sa-list="eliminate" placeholder="e.g. Phone in bedroom, endless tweaking" value="${esc((sa.eliminate || []).join(", "))}" />
      </div>
      <div class="field">
        <label class="field-label">Maintain (protect these)</label>
        <input class="input" data-sa-list="maintain" placeholder="e.g. Regular exercise, honest reflection" value="${esc((sa.maintain || []).join(", "))}" />
      </div>
    `;
    return {
      bodyHtml,
      footerHtml: `<button type="button" class="btn btn-ghost" data-s2-back>Back</button><button type="button" class="btn btn-primary" data-s2-next>Continue</button>`
    };
  }

  // Step 6: Optional Deeper Self-Reliance Assessment
  const ratings = sa.selfReliance || {};
  const vals = Object.values(ratings).filter((v) => typeof v === "number");
  const avg = vals.length ? (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1) : "—";

  const bodyHtml = `
    <div class="eyebrow">Optional · Self-Reliance Assessment</div>
    <h1 class="h1">Rate your current habits (1–5).</h1>
    <div class="why-box">Harada's self-reliance check surfaces which internal habits need the most attention. Completely optional — skip anytime.</div>
    <div class="card card-tight" style="display:flex;justify-content:space-between;align-items:center;">
      <span class="small muted">Self-Reliance Score</span>
      <span class="tabular" style="font-weight:600;">${avg} / 5.0</span>
    </div>
    <div style="display:flex;flex-direction:column;gap:10px;">
      ${SELF_RELIANCE_DIMENSIONS.map((d) => `
        <div class="card card-tight" style="display:flex;flex-direction:column;gap:8px;">
          <div style="display:flex;justify-content:space-between;gap:8px;">
            <strong class="small">${esc(d.label)}</strong>
            <span class="tiny muted tabular">${ratings[d.key] ? ratings[d.key] + "/5" : "Unrated"}</span>
          </div>
          <div class="tiny muted">${esc(d.prompt)}</div>
          <div class="chip-row">
            ${[1, 2, 3, 4, 5].map((n) => `
              <button type="button" class="chip ${ratings[d.key] === n ? "selected" : ""}" data-sr-key="${d.key}" data-sr-val="${n}">${n}</button>
            `).join("")}
          </div>
        </div>
      `).join("")}
    </div>
  `;
  return {
    bodyHtml,
    footerHtml: `
      <button type="button" class="btn btn-ghost" data-s2-back>Back</button>
      <button type="button" class="btn btn-primary" data-s2-finish>Build 64 Chart →</button>
    `
  };
}

function renderStage3(goal) {
  const idx = goal.onboarding.activePillarIndex ?? 0;
  const pillar = goal.pillars[idx];
  const filledPillars = getFilledPillars(goal).length;
  const allActions = getAllActions(goal);
  const canStartExecuting = filledPillars >= 1 && allActions.length >= 1;
  const pillarActionsFilled = pillar.actions.filter((a) => a.text.trim().length > 0);

  const pillarTabs = goal.pillars.map((p, i) => {
    const hasTitle = p.title.trim().length > 0;
    const count = p.actions.filter((a) => a.text.trim()).length;
    return `<button type="button" class="chip ${i === idx ? "selected" : ""}" data-select-pillar="${i}">P${i + 1}${hasTitle ? ` · ${count}/8` : ""}</button>`;
  }).join("");

  let stepContent = "";
  if (stage3Mode === "pillar") {
    stepContent = `
      <div class="eyebrow">Pillar ${idx + 1} of 8</div>
      <h1 class="h1">Name one essential pillar for your goal.</h1>
      <div class="why-box">Your ultimate goal sits in the center. Eight surrounding pillars represent the core areas that must be strong for you to succeed. Focus on just this one pillar now.</div>
      <div class="field">
        <label class="field-label">Pillar ${idx + 1} name</label>
        <input type="text" class="input" data-pillar-title placeholder="e.g. Core Skill Practice, Physical Conditioning..." value="${esc(pillar.title)}" />
      </div>
      <div class="field">
        <div class="tiny muted">Or tap a common pillar:</div>
        <div class="chip-row">
          ${GENERIC_PILLAR_SUGGESTIONS.map((s) => `<button type="button" class="chip" data-suggest-pillar="${esc(s)}">${esc(s)}</button>`).join("")}
        </div>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button type="button" class="btn btn-primary" data-to-pillar-actions>Add actions for Pillar ${idx + 1} →</button>
        <button type="button" class="btn btn-ghost btn-sm" data-skip-pillar>Skip this pillar</button>
      </div>
    `;
  } else {
    const filledList = pillar.actions.map((a, sIdx) => ({ a, sIdx }));
    const nextEmptySlot = pillar.actions.findIndex((a) => !a.text.trim());
    stepContent = `
      <div class="eyebrow">Pillar ${idx + 1} · ${esc(pillar.title || `Pillar ${idx + 1}`)}</div>
      <h1 class="h1">Add specific actions (${pillarActionsFilled.length}/8).</h1>
      <div class="why-box">Turn this pillar into concrete, repeatable behaviors. Start with 2–3 strong actions — you can fill all 8 progressively over time.</div>
      ${nextEmptySlot >= 0 ? `
        <div style="display:flex;gap:8px;">
          <input type="text" class="input" data-new-action-input placeholder="Add an actionable behavior or habit..." />
          <button type="button" class="btn btn-primary" data-add-action-btn>Add</button>
        </div>
      ` : `<div class="small muted">All 8 actions for this pillar are filled.</div>`}
      <div style="display:flex;flex-direction:column;gap:8px;">
        ${filledList.filter((x) => x.a.text.trim()).map(({ a, sIdx }) => `
          <div class="card card-tight" style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
            <span class="small">${esc(a.text)}</span>
            <button type="button" class="btn btn-ghost btn-sm" data-remove-action="${sIdx}" aria-label="Remove">Remove</button>
          </div>
        `).join("")}
      </div>
      <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
        <button type="button" class="btn btn-secondary btn-sm" data-toggle-stuck>${stuckOpen ? "Hide ideas" : "I'm stuck — show action ideas"}</button>
        <button type="button" class="btn btn-ghost btn-sm" data-back-to-pillar-name>Rename pillar</button>
      </div>
      ${stuckOpen ? `
        <div class="stuck-panel">
          <div class="eyebrow accent">Tap any action template to add it</div>
          <div class="chip-row">
            ${GENERIC_ACTION_TEMPLATES.map((t) => `<button type="button" class="chip" data-suggest-action="${esc(t)}">+ ${esc(t)}</button>`).join("")}
          </div>
        </div>
      ` : ""}
    `;
  }

  const bodyHtml = `
    <div class="mini-chart-wrap">
      ${renderMini9x9(goal, idx)}
      <div style="display:flex;flex-direction:column;gap:4px;">
        <div class="small" style="font-weight:600;">Open Window 64 · Live Progress</div>
        <div class="tiny muted tabular">${filledPillars}/8 pillars · ${allActions.length}/64 actions</div>
        <div class="tiny muted">Goal: ${esc((goal.ambition.statement || goal.ambition.rawGoal || "").slice(0, 64))}</div>
      </div>
    </div>
    <div class="chip-row" style="gap:6px;">${pillarTabs}</div>
    ${stepContent}
  `;

  const footerHtml = `
    <button type="button" class="btn btn-ghost" data-s3-back>Back</button>
    <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;">
      ${stage3Mode === "actions" && idx < 7 ? `<button type="button" class="btn btn-secondary" data-next-pillar>Next pillar</button>` : ""}
      <button type="button" class="btn btn-accent" data-s3-to-s4 ${canStartExecuting ? "" : "disabled"}>Start executing now →</button>
    </div>
  `;
  return { bodyHtml, footerHtml };
}

function renderStage4(goal) {
  const actions = getAllActions(goal);
  const priorityCount = actions.filter((a) => a.priority).length;

  const bodyHtml = `
    <div class="eyebrow accent">Convert planning into execution</div>
    <h1 class="h1">Pick your first priorities.</h1>
    <div class="why-box">Categorize each action and star your top 3–5 priorities. Your top 3 appear at the top of Today so you always know what to do next.</div>
    <div class="card card-tight" style="display:flex;justify-content:space-between;align-items:center;">
      <span class="small muted">Selected priorities</span>
      <span class="small tabular" style="font-weight:600;color:${priorityCount >= 1 ? "var(--ink)" : "var(--ink-secondary)"};">${priorityCount} selected (top 3 pinned to Today)</span>
    </div>
    <div style="display:flex;flex-direction:column;gap:10px;">
      ${actions.map((a) => `
        <div class="card card-tight" style="display:flex;flex-direction:column;gap:10px;">
          <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px;">
            <div>
              <div class="small" style="font-weight:500;">${esc(a.text)}</div>
              <div class="tiny muted">${esc(a.pillarTitle)}</div>
            </div>
            <button type="button" class="chip ${a.priority ? "selected" : ""}" data-toggle-priority="${a.id}" aria-pressed="${a.priority}">
              ${ICONS.star} ${a.priority ? "Priority" : "Pin"}
            </button>
          </div>
          <div class="chip-row">
            ${ACTION_CATEGORIES.map((c) => `
              <button type="button" class="chip ${a.category === c.id ? "selected" : ""}" data-set-cat="${a.id}" data-cat="${c.id}">${esc(c.short)}</button>
            `).join("")}
          </div>
        </div>
      `).join("")}
    </div>
  `;

  const footerHtml = `
    <button type="button" class="btn btn-ghost" data-s4-back>Back to Chart</button>
    <button type="button" class="btn btn-accent" data-finish-onboarding>Begin Today →</button>
  `;
  return { bodyHtml, footerHtml };
}

function bindOnboardingEvents(container, goal) {
  const { stage, step } = goal.onboarding;

  container.querySelector("[data-exit-onboarding]")?.addEventListener("click", () => {
    setActiveTab("today");
  });

  // Stage 1 bindings
  if (stage === 1) {
    container.querySelectorAll("[data-s1-input]").forEach((el) => {
      el.addEventListener("input", () => {
        const key = el.getAttribute("data-s1-input");
        updateActiveGoal((g) => { g.ambition[key] = el.value; }, { silent: true });
      });
    });

    container.querySelectorAll("[data-set-date]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const val = btn.getAttribute("data-set-date");
        updateActiveGoal((g) => { g.ambition.targetDate = val; });
      });
    });

    container.querySelector("[data-toggle-stuck]")?.addEventListener("click", () => {
      stuckOpen = !stuckOpen;
      renderOnboarding(container, goal);
    });

    container.querySelector("[data-toggle-example]")?.addEventListener("click", () => {
      showExample = !showExample;
      renderOnboarding(container, goal);
    });

    container.querySelectorAll("[data-text-starter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const q = STAGE1_QUESTIONS[step];
        const starter = q.starters[Number(btn.getAttribute("data-text-starter"))];
        updateActiveGoal((g) => {
          const cur = g.ambition[q.key] || "";
          g.ambition[q.key] = cur ? cur : starter;
        });
      });
    });

    container.querySelectorAll("[data-metric-starter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const q = STAGE1_QUESTIONS[step];
        const s = q.starters[Number(btn.getAttribute("data-metric-starter"))];
        updateActiveGoal((g) => {
          g.ambition.metricName = s.metricName;
          g.ambition.baselineValue = s.baselineValue;
          g.ambition.targetValue = s.targetValue;
          g.ambition.unit = s.unit;
        });
      });
    });

    container.querySelectorAll("[data-apply-template]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const templates = buildGoalTemplates(goal.ambition);
        const chosen = templates[Number(btn.getAttribute("data-apply-template"))];
        updateActiveGoal((g) => { g.ambition.statement = chosen; });
      });
    });

    container.querySelector("[data-s1-back]")?.addEventListener("click", () => {
      stuckOpen = false;
      showExample = false;
      updateActiveGoal((g) => { g.onboarding.step = Math.max(0, g.onboarding.step - 1); });
    });

    container.querySelector("[data-s1-next]")?.addEventListener("click", () => {
      if (step === 0 && !goal.ambition.rawGoal.trim()) {
        const ta = container.querySelector("[data-s1-input='rawGoal']");
        if (!ta?.value.trim()) {
          showToast("Write your goal first — even a rough draft works.");
          ta?.focus();
          return;
        }
      }
      stuckOpen = false;
      showExample = false;
      updateActiveGoal((g) => {
        if (g.onboarding.step === 5 && !g.ambition.statement.trim()) {
          g.ambition.statement = buildGoalTemplates(g.ambition)[0];
        }
        g.onboarding.step = Math.min(7, g.onboarding.step + 1);
      });
    });

    container.querySelector("[data-approve-goal]")?.addEventListener("click", () => {
      stuckOpen = false;
      showExample = false;
      updateActiveGoal((g) => {
        if (!g.ambition.statement.trim()) {
          g.ambition.statement = buildGoalTemplates(g.ambition)[0];
        }
        g.onboarding.stage = 2;
        g.onboarding.step = 0;
      });
    });
  }

  // Stage 2 bindings
  if (stage === 2) {
    container.querySelector("[data-s2-start]")?.addEventListener("click", () => {
      updateActiveGoal((g) => { g.onboarding.step = 1; g.onboarding.selfAnalysisSkipped = false; });
    });

    container.querySelector("[data-s2-skip]")?.addEventListener("click", () => {
      stage3Mode = "pillar";
      updateActiveGoal((g) => {
        g.onboarding.selfAnalysisSkipped = true;
        g.onboarding.stage = 3;
        g.onboarding.step = 0;
      });
    });

    container.querySelectorAll("[data-sa-nested]").forEach((el) => {
      el.addEventListener("input", () => {
        const [group, field] = el.getAttribute("data-sa-nested").split(".");
        updateActiveGoal((g) => { g.selfAnalysis[group][field] = el.value; }, { silent: true });
      });
    });

    container.querySelectorAll("[data-sa-field]").forEach((el) => {
      el.addEventListener("input", () => {
        const field = el.getAttribute("data-sa-field");
        updateActiveGoal((g) => { g.selfAnalysis[field] = el.value; }, { silent: true });
      });
    });

    container.querySelectorAll("[data-sa-list]").forEach((el) => {
      el.addEventListener("input", () => {
        const field = el.getAttribute("data-sa-list");
        const items = el.value.split(/[,\n]/).map((s) => s.trim()).filter(Boolean);
        updateActiveGoal((g) => { g.selfAnalysis[field] = items; }, { silent: true });
      });
    });

    container.querySelectorAll("[data-sr-key]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-sr-key");
        const val = Number(btn.getAttribute("data-sr-val"));
        updateActiveGoal((g) => { g.selfAnalysis.selfReliance[key] = val; });
      });
    });

    container.querySelector("[data-s2-back]")?.addEventListener("click", () => {
      updateActiveGoal((g) => {
        if (g.onboarding.step === 0) {
          g.onboarding.stage = 1;
          g.onboarding.step = 7;
        } else {
          g.onboarding.step--;
        }
      });
    });

    container.querySelector("[data-s2-next]")?.addEventListener("click", () => {
      updateActiveGoal((g) => { g.onboarding.step = Math.min(6, g.onboarding.step + 1); });
    });

    container.querySelector("[data-s2-finish]")?.addEventListener("click", () => {
      stage3Mode = "pillar";
      updateActiveGoal((g) => {
        g.onboarding.stage = 3;
        g.onboarding.step = 0;
      });
    });
  }

  // Stage 3 bindings
  if (stage === 3) {
    const idx = goal.onboarding.activePillarIndex ?? 0;

    container.querySelectorAll("[data-select-pillar]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextIdx = Number(btn.getAttribute("data-select-pillar"));
        stuckOpen = false;
        stage3Mode = goal.pillars[nextIdx].title.trim() ? "actions" : "pillar";
        updateActiveGoal((g) => { g.onboarding.activePillarIndex = nextIdx; });
      });
    });

    const titleInput = container.querySelector("[data-pillar-title]");
    titleInput?.addEventListener("input", () => {
      updateActiveGoal((g) => { g.pillars[idx].title = titleInput.value; }, { silent: true });
    });

    container.querySelectorAll("[data-suggest-pillar]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const name = btn.getAttribute("data-suggest-pillar");
        stage3Mode = "actions";
        updateActiveGoal((g) => { g.pillars[idx].title = name; });
      });
    });

    container.querySelector("[data-to-pillar-actions]")?.addEventListener("click", () => {
      const val = titleInput?.value.trim() || goal.pillars[idx].title.trim();
      if (!val) {
        showToast("Name this pillar first or tap a suggestion.");
        titleInput?.focus();
        return;
      }
      stuckOpen = false;
      stage3Mode = "actions";
      updateActiveGoal((g) => { g.pillars[idx].title = val; });
    });

    container.querySelector("[data-skip-pillar]")?.addEventListener("click", () => {
      stuckOpen = false;
      stage3Mode = "pillar";
      updateActiveGoal((g) => { g.onboarding.activePillarIndex = (idx + 1) % 8; });
    });

    container.querySelector("[data-back-to-pillar-name]")?.addEventListener("click", () => {
      stage3Mode = "pillar";
      renderOnboarding(container, goal);
    });

    const addAction = (text) => {
      const clean = text.trim();
      if (!clean) return;
      updateActiveGoal((g) => {
        const slot = g.pillars[idx].actions.findIndex((a) => !a.text.trim());
        if (slot >= 0) {
          g.pillars[idx].actions[slot].text = clean;
        }
      });
    };

    const actionInput = container.querySelector("[data-new-action-input]");
    container.querySelector("[data-add-action-btn]")?.addEventListener("click", () => {
      if (actionInput) addAction(actionInput.value);
    });
    actionInput?.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        addAction(actionInput.value);
      }
    });

    container.querySelectorAll("[data-suggest-action]").forEach((btn) => {
      btn.addEventListener("click", () => addAction(btn.getAttribute("data-suggest-action")));
    });

    container.querySelectorAll("[data-remove-action]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const slot = Number(btn.getAttribute("data-remove-action"));
        updateActiveGoal((g) => { g.pillars[idx].actions[slot].text = ""; });
      });
    });

    container.querySelector("[data-toggle-stuck]")?.addEventListener("click", () => {
      stuckOpen = !stuckOpen;
      renderOnboarding(container, goal);
    });

    container.querySelector("[data-next-pillar]")?.addEventListener("click", () => {
      stuckOpen = false;
      stage3Mode = "pillar";
      updateActiveGoal((g) => { g.onboarding.activePillarIndex = Math.min(7, idx + 1); });
    });

    container.querySelector("[data-s3-back]")?.addEventListener("click", () => {
      stuckOpen = false;
      updateActiveGoal((g) => {
        g.onboarding.stage = 2;
        g.onboarding.step = g.onboarding.selfAnalysisSkipped ? 0 : 6;
      });
    });

    container.querySelector("[data-s3-to-s4]")?.addEventListener("click", () => {
      stuckOpen = false;
      updateActiveGoal((g) => {
        // Auto-pin first 3 actions if none are pinned yet
        const filled = getAllActions(g);
        if (!filled.some((a) => a.priority)) {
          let count = 0;
          for (const p of g.pillars) {
            for (const a of p.actions) {
              if (a.text.trim() && count < 3) {
                a.priority = true;
                a.priorityOrder = count;
                count++;
              }
            }
          }
        }
        g.onboarding.stage = 4;
      });
    });
  }

  // Stage 4 bindings
  if (stage === 4) {
    container.querySelectorAll("[data-toggle-priority]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-toggle-priority");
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

    container.querySelectorAll("[data-set-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-set-cat");
        const cat = btn.getAttribute("data-cat");
        updateActiveGoal((g) => {
          for (const p of g.pillars) {
            const a = p.actions.find((x) => x.id === id);
            if (a) { a.category = cat; break; }
          }
        });
      });
    });

    container.querySelector("[data-s4-back]")?.addEventListener("click", () => {
      updateActiveGoal((g) => { g.onboarding.stage = 3; });
    });

    container.querySelector("[data-finish-onboarding]")?.addEventListener("click", () => {
      updateActiveGoal((g) => { g.onboarding.completed = true; });
      setActiveTab("today");
      showToast("Your Harada system is live.");
    });
  }
}
