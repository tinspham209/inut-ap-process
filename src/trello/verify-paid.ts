import { inspectAmazingFieldsCard, type AmazingFieldsConfig } from "./amazing-fields.js";
import type { TrelloCardWithPluginData } from "./client.js";

export function verifyPaidFields(
  cards: readonly TrelloCardWithPluginData[],
  pluginId: string,
  config: AmazingFieldsConfig,
) {
  let valid = 0;
  let invalid = 0;
  let unread = 0;
  const issues: Record<string, number> = {};
  for (const card of cards) {
    if (!Array.isArray(card.pluginData)) {
      unread++;
      continue;
    }
    const result = inspectAmazingFieldsCard(card.pluginData, pluginId, config);
    if (result.status === "valid") valid++;
    else {
      invalid++;
      for (const issue of result.issues) {
        const key = `${issue.field}:${issue.reason}`;
        issues[key] = (issues[key] ?? 0) + 1;
      }
    }
  }
  return { valid, invalid, unread, issues };
}
