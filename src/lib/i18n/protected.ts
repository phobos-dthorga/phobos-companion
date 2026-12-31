/**
 * The words a person decides by when a yes can cost them something: allowing a plugin, a job's plan, going online, an AI service and
 * its money, a chat agent, publishing, an update, clearing space, deleting what was half written, and the choice of language itself. **They stay in English when
 * nobody the Companion trusts signed the translation** (0.141.0): a warning that says something else is worse than one in English. A
 * test holds this to the windows that ask.
 */
const PROTECTED = [
  "added",
  "ai",
  "app",
  "ask",
  "chat",
  "cleanup",
  "failure",
  "jobs",
  "language",
  "online",
  "own",
  "plugin",
  "plugins",
  "publish",
  "reopening",
  "reports-online",
  "unfinished",
];

export function isProtected(key: string): boolean {
  return PROTECTED.some(
    (start) => key === start || key.startsWith(`${start}-`),
  );
}
