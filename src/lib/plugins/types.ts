/** When a plugin is on (0.133.0): only where something shows it is used, always, or never. */
export type PluginChoice = "found" | "on" | "off";

/** One thing that showed a plugin is used: what it is, and the repository it is in (null elsewhere). */
export type PluginSign = {
  kind: "repository" | "data" | "setting" | "game";
  what: string;
  repository: string | null;
};

export type PluginStatus = {
  id: string;
  choice: PluginChoice;
  on: boolean;
  signs: PluginSign[];
};
