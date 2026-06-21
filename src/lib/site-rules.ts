export type RuleSection = {
  title: string;
  rules: string[];
};

export const RULE_SECTIONS: RuleSection[] = [
  {
    title: "Value Your Life (NVL)",
    rules: [
      "Your character must value their life at all times.",
      "Unrealistic actions during dangerous situations are prohibited.",
      "Failure to comply with realistic threats may result in punishment.",
    ],
  },
  {
    title: "Random Deathmatch (RDM)",
    rules: [
      "Killing or attacking players without valid roleplay reason is prohibited.",
      "Violent actions must be supported by roleplay context.",
    ],
  },
  {
    title: "Vehicle Deathmatch (VDM)",
    rules: [
      "Using vehicles as weapons intentionally is prohibited.",
      "Accidental collisions are exempt if reasonable.",
    ],
  },
  {
    title: "Metagaming",
    rules: [
      "Using out-of-character information in character is prohibited.",
      "Information obtained through Discord, streams, or outside sources may not be used in roleplay.",
    ],
  },
  {
    title: "Powergaming",
    rules: [
      "Forcing unrealistic actions on another player is prohibited.",
      "Performing actions impossible in real life is prohibited.",
    ],
  },
  {
    title: "FearRP",
    rules: [
      "Characters must realistically react to threats.",
      "Serious injuries, weapons, and dangerous situations must be roleplayed appropriately.",
    ],
  },
  {
    title: "New Life Rule (NLR)",
    rules: [
      "After death, your character cannot return to the scene.",
      "Your character forgets events directly leading to their death.",
      "Returning to seek revenge is prohibited.",
    ],
  },
  {
    title: "Combat Logging",
    rules: [
      "Disconnecting to avoid roleplay is prohibited.",
      "Leaving during active scenes may result in punishment.",
    ],
  },
  {
    title: "FailRP",
    rules: [
      "Unrealistic roleplay actions are prohibited.",
      "Characters must act consistently with realistic expectations.",
    ],
  },
  {
    title: "Cop Baiting",
    rules: [
      "Intentionally provoking law enforcement without roleplay purpose is prohibited.",
      "Creating unrealistic pursuits solely for attention is prohibited.",
    ],
  },
  {
    title: "Hostage Rules",
    rules: [
      "Hostages must be treated realistically.",
      "Hostage situations must have legitimate roleplay reasoning.",
      "Excessive or unrealistic demands are prohibited.",
    ],
  },
  {
    title: "Criminal Roleplay",
    rules: [
      "Criminal activities must remain realistic.",
      "Mass crime sprees without roleplay development are prohibited.",
      "Criminal organizations must maintain roleplay standards.",
    ],
  },
  {
    title: "Safe Zones",
    rules: [
      "Designated safe zones prohibit violence and criminal activity.",
      "Roleplay within safe zones must remain realistic and non-hostile.",
    ],
  },
  {
    title: "Character Development",
    rules: [
      "Create unique and believable characters.",
      "Trolling or meme characters may be restricted.",
      "Character stories should remain realistic within server lore.",
    ],
  },
  {
    title: "Common Sense Roleplay",
    rules: [
      "If an action would be unrealistic in real life, do not perform it.",
      "Staff may intervene when roleplay quality significantly declines.",
    ],
  },
];

export const RULES_ENFORCEMENT =
  "Failure to follow these rules may result in warnings, temporary ban, character wipes, or removal from the server.";
