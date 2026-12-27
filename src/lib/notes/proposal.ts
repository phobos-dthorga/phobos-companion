import type { AiAnswer } from "../ai/types";

/**
 * A whole new text in an AI's answer (0.225.0; phobos-rimworld's CG34), between the two lines `prompts/propose-text.md` asks for. It
 * is only ever words to compare: nothing here or after it saves them.
 */
const BEGIN = "-----BEGIN NEW TEXT-----";
const END = "-----END NEW TEXT-----";
const FENCE = /^```[a-z]*$/i;

export type Proposal =
  | { state: "text"; text: string; why: string }
  /** It proposed no change, with its reasons. */
  | { state: "none"; why: string }
  /** The answer ended before the new text did, so none of it is used. */
  | { state: "cut" };

/** The new text an answer holds, against the text it was asked about. */
export function proposalIn(
  answer: Pick<AiAnswer, "text" | "stop">,
  now: string,
): Proposal {
  if (answer.stop !== "finished") return { state: "cut" };
  const lines = answer.text.replace(/\r\n/g, "\n").split("\n");
  const begin = lines.map((line) => line.trim()).lastIndexOf(BEGIN);
  if (begin < 0) return { state: "none", why: answer.text.trim() };
  const end = lines.findIndex((line, at) => at > begin && line.trim() === END);
  if (end < 0) return { state: "cut" };
  const why = lines.slice(0, begin).join("\n").trim();
  let body = lines.slice(begin + 1, end);
  while (body.length > 0 && body[0].trim() === "") body = body.slice(1);
  while (body.length > 0 && body[body.length - 1].trim() === "")
    body = body.slice(0, -1);
  // A code fence round the whole of it is the model's own habit, not part of the text.
  if (body.length > 1 && FENCE.test(body[0]) && body[body.length - 1] === "```")
    body = body.slice(1, -1);
  const text = body.join("\n");
  if (text === "" || text === now.replace(/\r\n/g, "\n").trim())
    return { state: "none", why };
  // The text keeps the line end it had at its foot.
  return { state: "text", text: /\n$/.test(now) ? `${text}\n` : text, why };
}
