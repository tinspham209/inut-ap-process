import { inspectAmazingFieldsCard, type AmazingFieldsConfig } from "./amazing-fields.js";
import type { TrelloCard, TrelloPluginData } from "./client.js";

export async function verifyPaidFields(
  cards: readonly TrelloCard[],
  getPluginData: (cardId: string) => Promise<TrelloPluginData[]>,
  pluginId: string,
  config: AmazingFieldsConfig,
) {
  let valid = 0;
  let invalid = 0;
  let unread = 0;
  let next = 0;
  const issues: Record<string, number> = {};
  await Promise.all(Array.from({ length: Math.min(5, cards.length) }, async () => {
    while (next < cards.length) {
      const card = cards[next++]!;
      try {
        const result = inspectAmazingFieldsCard(await getPluginData(card.id), pluginId, config);
        if (result.status === "valid") valid++;
        else {
          invalid++;
          for (const issue of result.issues) {
            const key = `${issue.field}:${issue.reason}`;
            issues[key] = (issues[key] ?? 0) + 1;
          }
        }
      } catch { unread++; }
    }
  }));
  return { valid, invalid, unread, issues };
}
