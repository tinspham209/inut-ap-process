import { expect, it } from "vitest";
import { verifyPaidFields } from "../src/trello/verify-paid.js";
import { parseAmazingFieldsConfig } from "../src/trello/amazing-fields.js";
import type { TrelloCardWithPluginData } from "../src/trello/client.js";
import { makeAmazingFieldsFixture, syntheticBoardId, syntheticPluginId } from "./fixtures/amazing-fields.js";

it("counts valid, invalid and unread cards including archived cards without emitting values", () => {
  const fixture = makeAmazingFieldsFixture();
  const config = parseAmazingFieldsConfig(fixture.boardPluginData, syntheticPluginId, syntheticBoardId);
  const cards = [
    { id: "valid", closed: true, pluginData: fixture.cardPluginData },
    { id: "invalid", closed: false, pluginData: [] },
    { id: "unread", closed: false },
  ] as TrelloCardWithPluginData[];
  const result = verifyPaidFields(cards, syntheticPluginId, config);
  expect(result).toEqual({ valid: 1, invalid: 1, unread: 1, issues: { "Amazing Fields:invalid_format": 1 } });
  expect(JSON.stringify(result)).not.toContain(fixture.cardPluginData[0]!.value);
});
