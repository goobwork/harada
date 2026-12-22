// 100% generic, domain-agnostic Harada Method coaching content (no external AI required)

export const STAGE1_QUESTIONS = [
  {
    key: "rawGoal",
    title: "What is the one goal you want to achieve?",
    placeholder: "Write it simply, in your own words...",
    why: "The Harada Method concentrates all energy on one primary target. Clarity at the center makes every daily decision obvious.",
    example: "Run a sub-4-hour marathon, reach conversational fluency in Japanese, or save $25,000 for an emergency fund.",
    stuckPrompts: [
      "What single outcome, if achieved, would make the next 12 months feel unmistakably successful?",
      "If you could only finish one meaningful thing this year, what would it be?"
    ],
    starters: [
      "Complete my first ",
      "Reach a consistent level of ",
      "Build and ship ",
      "Achieve a personal best of "
    ]
  },
  {
    key: "targetDate",
    type: "date",
    title: "By when will you achieve it?",
    placeholder: "YYYY-MM-DD",
    why: "A goal without a deadline invites endless preparation. A fixed date creates healthy urgency and lets you pace your weeks.",
    example: "90 days for a focused sprint, 6 months for a skill or fitness milestone, 1 year for a major life goal.",
    stuckPrompts: [
      "Pick a date close enough to feel real this week, yet far enough to allow steady daily compounding.",
      "You can always adjust the date during a weekly review if reality changes."
    ],
    starters: []
  },
  {
    key: "metric",
    type: "metric",
    title: "How will success be measured?",
    why: "Activity is not the same as progress. Defining a clear metric, starting baseline, and target separates busyness from results.",
    example: "Metric: 10K run time · Baseline: 58 min · Target: 48 min — or — Metric: Pages written · Baseline: 0 · Target: 200.",
    stuckPrompts: [
      "What number or binary milestone would let an outside observer confirm you succeeded?",
      "If your goal feels qualitative, measure a concrete proxy (e.g., sessions completed, score achieved, output published)."
    ],
    starters: [
      { metricName: "Practice hours logged", baselineValue: "0", targetValue: "100", unit: "hours" },
      { metricName: "Completed milestones", baselineValue: "0", targetValue: "12", unit: "milestones" },
      { metricName: "Savings balance", baselineValue: "0", targetValue: "10000", unit: "USD" }
    ]
  },
  {
    key: "whyMatters",
    title: "Why does this goal matter to you?",
    placeholder: "Be honest. Strip away what sounds impressive...",
    why: "Discipline runs out when the reason is borrowed. A clear personal 'why' sustains execution on ordinary, uninspired days.",
    example: "I want proof that I follow through on hard commitments, and the energy to show up fully for the people I care about.",
    stuckPrompts: [
      "What changes in your daily life once this is done?",
      "What stays frustrating or unresolved if you are in the exact same place a year from now?"
    ],
    starters: [
      "This matters because I want to prove to myself that ",
      "Achieving this will give me the freedom to ",
      "I am tired of putting this off, and I want to "
    ]
  },
  {
    key: "whoBenefits",
    title: "Who else benefits when you achieve this?",
    placeholder: "Family, teammates, friends, your future self...",
    why: "Takashi Harada emphasizes four-quadrant purpose: tangible and intangible value for both yourself and others. Serving others deepens resolve.",
    example: "My family gets a calmer, healthier version of me; my peers gain a reliable example of steady execution.",
    stuckPrompts: [
      "Who watches how you handle hard things?",
      "Who directly gains time, peace of mind, or opportunity if you succeed?"
    ],
    starters: [
      "My family and close friends benefit because ",
      "My community or peers benefit when ",
      "My future self benefits by "
    ]
  },
  {
    key: "personToBecome",
    title: "What kind of person must you become?",
    placeholder: "Describe the habits, standards, and temperament...",
    why: "Lasting results follow identity. Naming the standards of the person who achieves this goal guides the pillars you will build next.",
    example: "Someone who protects their morning focus, executes before optimizing, and keeps promises even on low-energy days.",
    stuckPrompts: [
      "What does the person who already achieved this do on a Tuesday morning?",
      "Which single trait would make this goal feel almost inevitable?"
    ],
    starters: [
      "Someone who acts before overthinking and ",
      "A calm, consistent person who ",
      "Someone who treats daily fundamentals as non-negotiable and "
    ]
  }
];

export const SELF_RELIANCE_DIMENSIONS = [
  { key: "clarity", label: "Goal Clarity", prompt: "I know exactly what I am working toward and why." },
  { key: "planning", label: "Action Bias", prompt: "I move from planning to concrete action quickly without over-optimizing." },
  { key: "consistency", label: "Daily Consistency", prompt: "I follow through on small daily commitments even when motivation is low." },
  { key: "reflection", label: "Honest Reflection", prompt: "I review my misses objectively without making excuses." },
  { key: "energy", label: "Physical & Mental Energy", prompt: "My sleep, movement, and nutrition support focused work." },
  { key: "environment", label: "Environment Design", prompt: "My workspace and schedule reduce friction for my priorities." },
  { key: "resilience", label: "Recovery From Setbacks", prompt: "When I miss a day, I reset immediately instead of spiraling." },
  { key: "service", label: "Purpose Beyond Self", prompt: "My goal creates value for others as well as myself." }
];

export const GENERIC_PILLAR_SUGGESTIONS = [
  "Core Skill Practice",
  "Physical Conditioning",
  "Daily Routine & Focus",
  "Environment & Tools",
  "Mental Resilience",
  "Knowledge & Study",
  "Recovery & Sleep",
  "Accountability & Review"
];

export const GENERIC_ACTION_TEMPLATES = [
  "30 minutes of uninterrupted deep work before checking messages",
  "Complete one measurable practice session every weekday",
  "Prepare tomorrow's top action the night before",
  "Eliminate phone distractions during focus blocks",
  "Log daily progress in under two minutes",
  "Review weekly results every Sunday evening",
  "Protect 7+ hours of sleep on weeknights",
  "Complete one uncomfortable high-leverage task first"
];

export const JOURNAL_QUESTIONS = [
  {
    key: "accomplished",
    title: "What did you accomplish today?",
    placeholder: "Name the concrete actions you completed...",
    why: "Recording completed work trains your mind to recognize real execution over intention."
  },
  {
    key: "failed",
    title: "What did you fail to execute?",
    placeholder: "State it plainly, without judgment...",
    why: "Honest accounting without self-criticism is the fastest path to better execution tomorrow."
  },
  {
    key: "prevented",
    type: "obstacles",
    title: "What prevented you from executing?",
    placeholder: "Add any specific friction or trigger...",
    why: "Spotting recurring obstacles lets you redesign your environment instead of relying on willpower."
  },
  {
    key: "learned",
    title: "What did you learn today?",
    placeholder: "One observation worth keeping...",
    why: "Each day is an experiment. Capturing one small lesson compounds over 90 days."
  },
  {
    key: "improve",
    title: "What will you improve tomorrow?",
    placeholder: "One concrete adjustment for tomorrow...",
    why: "End the day with a single clear adjustment so tomorrow begins with momentum."
  }
];

export const OBSTACLE_CHIPS = [
  "Overplanning",
  "Low energy / fatigue",
  "Distractions",
  "Unclear next step",
  "Time conflict",
  "Procrastination",
  "Unexpected interruption"
];
