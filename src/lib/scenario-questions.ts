export const scenarioQuestions = [
  {
    key: "scenarioReportHandling",
    label:
      "You respond to a report: Player A shot Player B during a traffic stop. A says self-defense, B says they never had a weapon. No clip evidence. Walk us through how you handle this from report to resolution.",
    hint: "Think about staying neutral, what you ask each player, and how you decide when punishment is needed.",
    minLength: 40,
  },
  {
    key: "scenarioOocEscalation",
    label:
      "After a heated robbery, two players are arguing in OOC. One gets personal and mentions real life. The other keeps escalating. What steps do you take, and when would you move to punishment?",
    hint: "Cover de-escalation, moving to DMs/tickets, and where you draw the line.",
    minLength: 40,
  },
  {
    key: "scenarioMetaDiscord",
    label:
      "Staff sees in Discord that a gang is planning a surprise attack tonight. A gang member DMs a mod asking if 'tonight is still good.' How should staff handle this, and why?",
    hint: "Focus on metagaming, fairness, and what you would — and would not — say.",
    minLength: 40,
  },
  {
    key: "scenarioFriendRulebreak",
    label:
      "You catch a close friend breaking a major rule during an RP scene while other players are watching. How do you handle it fairly without losing trust on either side?",
    hint: "Explain your approach in the moment and any follow-up after the scene.",
    minLength: 40,
  },
  {
    key: "scenarioNewPlayer",
    label:
      "A new player crashes while driving the wrong way, then uses OOC mid-scene to ask what NVL means. Other players call it fail RP. How do you respond to the new player and to the community?",
    hint: "Balance teaching, enforcing rules, and not discouraging someone who is still learning.",
    minLength: 40,
  },
  {
    key: "scenarioPriorityQueue",
    label:
      "Reports flood in at once: a possible cheater, two players arguing in a ticket, and someone stuck in a bugged interior. You are the only mod online. How do you prioritize and communicate?",
    hint: "Tell us what you handle first, what can wait, and how you keep players updated.",
    minLength: 40,
  },
  {
    key: "scenarioStaffDisagreement",
    label:
      "You punish a player for a rule break. Another staff member says publicly in staff chat that you were too harsh. The punished player later sees a screenshot of that conversation. What do you do?",
    hint: "Consider staff professionalism, player trust, and how disagreements should be handled.",
    minLength: 40,
  },
] as const;

export type ScenarioQuestionKey = (typeof scenarioQuestions)[number]["key"];

export type ScenarioAnswers = {
  [K in ScenarioQuestionKey]: string;
};

export function emptyScenarioAnswers(): ScenarioAnswers {
  return Object.fromEntries(
    scenarioQuestions.map((q) => [q.key, ""]),
  ) as ScenarioAnswers;
}
