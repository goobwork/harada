// Pure domain logic, data factories, and calculations for HARADA

export function uid(prefix = "id") {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-4)}`;
}

// Local calendar date key YYYY-MM-DD (uses current local Date, resets cleanly at midnight)
export function getDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function shiftDateKey(dateKey, deltaDays) {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(y, m - 1, d + deltaDays);
  return getDateKey(dt);
}

export function formatShortDate(dateKey) {
  if (!dateKey) return "";
  const parts = dateKey.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateKey;
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  return dt.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export function formatWeekdayShort(dateKey) {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString(undefined, { weekday: "short" });
}

export function daysUntil(targetDateKey, fromDateKey = getDateKey()) {
  if (!targetDateKey) return null;
  const [ty, tm, td] = targetDateKey.split("-").map(Number);
  const [fy, fm, fd] = fromDateKey.split("-").map(Number);
  const target = new Date(ty, tm - 1, td);
  const from = new Date(fy, fm - 1, fd);
  return Math.round((target - from) / 86400000);
}

export function getLastNDays(n = 7, endKey = getDateKey()) {
  const days = [];
  for (let i = n - 1; i >= 0; i--) {
    days.push(shiftDateKey(endKey, -i));
  }
  return days;
}

// 9x9 Open Window 64 block layout:
// Outer 3x3 blocks map to pillar index 0..7; center block (index 4) holds Goal + 8 Pillars.
export const BLOCK_TO_PILLAR = [0, 1, 2, 3, -1, 4, 5, 6, 7];
export const PILLAR_CELL_POSITIONS = [0, 1, 2, 3, 5, 6, 7, 8]; // around center cell 4

export const ACTION_CATEGORIES = [
  { id: "daily", label: "Daily Habit", short: "Daily" },
  { id: "weekly", label: "Weekly Habit", short: "Weekly" },
  { id: "scheduled", label: "Scheduled Task", short: "Scheduled" },
  { id: "milestone", label: "One-Time Milestone", short: "Milestone" }
];

export function createBlankAction(pillarIndex, slotIndex) {
  return {
    id: uid(`act_${pillarIndex}_${slotIndex}`),
    pillarIndex,
    slotIndex,
    text: "",
    category: "daily", // daily | weekly | scheduled | milestone
    weeklyTarget: 3,
    scheduledDate: "",
    priority: false,
    priorityOrder: 99,
    milestoneDone: false
  };
}

export function createBlankPillar(index) {
  return {
    index,
    title: "",
    actions: Array.from({ length: 8 }, (_, slot) => createBlankAction(index, slot))
  };
}

export function createBlankGoal() {
  return {
    id: uid("goal"),
    createdAt: new Date().toISOString(),
    archived: false,
    onboarding: {
      stage: 1, // 1: Ambition, 2: Self-Analysis, 3: 64 Chart, 4: Execution
      step: 0,
      completed: false,
      selfAnalysisSkipped: false,
      activePillarIndex: 0
    },
    ambition: {
      rawGoal: "",
      targetDate: "",
      metricName: "",
      baselineValue: "",
      targetValue: "",
      unit: "",
      whyMatters: "",
      whoBenefits: "",
      personToBecome: "",
      statement: ""
    },
    selfAnalysis: {
      mindset: { strengths: "", weaknesses: "" },
      skills: { strengths: "", weaknesses: "" },
      physical: { strengths: "", weaknesses: "" },
      lifestyle: { strengths: "", weaknesses: "" },
      pastSuccesses: "",
      pastFailures: "",
      limitingBehaviors: "",
      obstacles: "",
      resources: "",
      develop: [],
      eliminate: [],
      maintain: [],
      selfReliance: {} // key -> 1..5
    },
    pillars: Array.from({ length: 8 }, (_, idx) => createBlankPillar(idx)),
    // Date-keyed completions: { "YYYY-MM-DD": { [actionId]: true } }
    completions: {},
    // Journal entries: [{ id, dateKey, accomplished, failed, prevented, obstacles: [], learned, improve, updatedAt }]
    journal: [],
    // Measurable goal progress logs: [{ id, dateKey, value, note }]
    progressLogs: []
  };
}

export function createEmptyAppState() {
  return {
    schemaVersion: 1,
    activeGoalId: null,
    activeTab: "today", // today | map | journal | review
    goals: []
  };
}

export function getFilledPillars(goal) {
  return goal.pillars.filter((p) => p.title.trim().length > 0);
}

export function getAllActions(goal) {
  const list = [];
  for (const pillar of goal.pillars) {
    for (const action of pillar.actions) {
      if (action.text.trim().length > 0) {
        list.push({ ...action, pillarTitle: pillar.title.trim() || `Pillar ${pillar.index + 1}` });
      }
    }
  }
  return list;
}

export function isActionDoneOnDate(goal, action, dateKey = getDateKey()) {
  if (action.category === "milestone") {
    return Boolean(action.milestoneDone);
  }
  return Boolean(goal.completions?.[dateKey]?.[action.id]);
}

export function getWeeklyCompletionsCount(goal, actionId, endDateKey = getDateKey()) {
  const days = getLastNDays(7, endDateKey);
  let count = 0;
  for (const d of days) {
    if (goal.completions?.[d]?.[actionId]) count++;
  }
  return count;
}

export function getTodayActions(goal, dateKey = getDateKey()) {
  const all = getAllActions(goal);
  const dueToday = all.filter((a) => {
    if (a.category === "daily") return true;
    if (a.category === "weekly") return true;
    if (a.category === "scheduled") return !a.scheduledDate || a.scheduledDate <= dateKey;
    if (a.category === "milestone") return !a.milestoneDone || Boolean(goal.completions?.[dateKey]?.[a.id]);
    return true;
  });

  const priorities = dueToday
    .filter((a) => a.priority)
    .sort((a, b) => (a.priorityOrder ?? 99) - (b.priorityOrder ?? 99));

  const topThree = priorities.slice(0, 3);
  const topThreeIds = new Set(topThree.map((a) => a.id));
  const rest = dueToday.filter((a) => !topThreeIds.has(a.id));

  return { all, dueToday, topThree, rest };
}

export function getDailyCompletionStats(goal, dateKey = getDateKey()) {
  const { dueToday } = getTodayActions(goal, dateKey);
  const total = dueToday.length;
  const completed = dueToday.filter((a) => isActionDoneOnDate(goal, a, dateKey)).length;
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
  return { completed, total, pct };
}

export function getStreak(goal, todayKey = getDateKey()) {
  let streak = 0;
  let cursor = todayKey;
  const todayHasAny = Object.values(goal.completions?.[todayKey] || {}).some(Boolean);
  if (!todayHasAny) {
    cursor = shiftDateKey(todayKey, -1);
  }
  for (let i = 0; i < 365; i++) {
    const dayMap = goal.completions?.[cursor];
    const doneCount = dayMap ? Object.values(dayMap).filter(Boolean).length : 0;
    if (doneCount > 0) {
      streak++;
      cursor = shiftDateKey(cursor, -1);
    } else {
      break;
    }
  }
  return streak;
}

export function getSevenDayReview(goal, todayKey = getDateKey()) {
  const days = getLastNDays(7, todayKey);
  const allActions = getAllActions(goal);
  const trackableDaily = allActions.filter((a) => a.category === "daily");
  const denomPerDay = trackableDaily.length || allActions.length;

  const dailyBreakdown = days.map((dk) => {
    const dayMap = goal.completions?.[dk] || {};
    const doneCount = allActions.filter((a) => Boolean(dayMap[a.id])).length;
    const pct = denomPerDay > 0 ? Math.min(100, Math.round((doneCount / denomPerDay) * 100)) : 0;
    return { dateKey: dk, label: formatWeekdayShort(dk), doneCount, denom: denomPerDay, pct };
  });

  const activeDays = dailyBreakdown.filter((d) => d.doneCount > 0).length;
  const totalDone7d = dailyBreakdown.reduce((s, d) => s + d.doneCount, 0);
  const totalPossible7d = denomPerDay * 7;
  const rate7d = totalPossible7d > 0 ? Math.min(100, Math.round((totalDone7d / totalPossible7d) * 100)) : 0;

  // Overall completion rate across days that have any recorded activity (or today)
  const recordedDates = Object.keys(goal.completions || {});
  const totalDaysOverall = Math.max(1, recordedDates.length);
  let totalDoneOverall = 0;
  for (const dk of recordedDates) {
    totalDoneOverall += Object.values(goal.completions[dk] || {}).filter(Boolean).length;
  }
  const overallRate = denomPerDay > 0
    ? Math.min(100, Math.round((totalDoneOverall / (denomPerDay * totalDaysOverall)) * 100))
    : 0;

  // Pillar execution stats for neglected pillars
  const pillarStats = goal.pillars
    .filter((p) => p.title.trim().length > 0)
    .map((p) => {
      const filled = p.actions.filter((a) => a.text.trim().length > 0);
      let completions7d = 0;
      for (const dk of days) {
        for (const a of filled) {
          if (goal.completions?.[dk]?.[a.id]) completions7d++;
        }
      }
      const possible = filled.length * 7;
      const rate = possible > 0 ? Math.min(100, Math.round((completions7d / possible) * 100)) : 0;
      return {
        index: p.index,
        title: p.title.trim(),
        actionCount: filled.length,
        completions7d,
        rate
      };
    })
    .sort((a, b) => a.completions7d - b.completions7d || a.rate - b.rate);

  const neglectedPillars = pillarStats.filter((p) => p.completions7d === 0 || p.rate < 35).slice(0, 4);

  // Recurring obstacles from journal
  const obstacleCounts = new Map();
  for (const entry of goal.journal || []) {
    for (const tag of entry.obstacles || []) {
      obstacleCounts.set(tag, (obstacleCounts.get(tag) || 0) + 1);
    }
  }
  const recurringObstacles = Array.from(obstacleCounts.entries())
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count);

  // Measurable goal outcome progress (distinct from activity completion)
  const baseNum = parseFloat(goal.ambition.baselineValue);
  const targetNum = parseFloat(goal.ambition.targetValue);
  const latestLog = (goal.progressLogs || []).slice().sort((a, b) => b.dateKey.localeCompare(a.dateKey))[0] || null;
  const currentNum = latestLog ? parseFloat(latestLog.value) : baseNum;

  let outcomePct = null;
  if (!Number.isNaN(baseNum) && !Number.isNaN(targetNum) && targetNum !== baseNum && !Number.isNaN(currentNum)) {
    const raw = ((currentNum - baseNum) / (targetNum - baseNum)) * 100;
    outcomePct = Math.max(0, Math.min(100, Math.round(raw)));
  }

  return {
    days,
    dailyBreakdown,
    activeDays,
    rate7d,
    overallRate,
    pillarStats,
    neglectedPillars,
    recurringObstacles,
    outcome: {
      metricName: goal.ambition.metricName,
      unit: goal.ambition.unit,
      baseline: goal.ambition.baselineValue,
      target: goal.ambition.targetValue,
      current: latestLog ? latestLog.value : goal.ambition.baselineValue,
      latestDate: latestLog ? latestLog.dateKey : null,
      pct: outcomePct
    }
  };
}
