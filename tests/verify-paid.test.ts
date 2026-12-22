import { expect, it } from "vitest";
import { verifyPaidFields } from "../src/trello/verify-paid.js";
import { parseAmazingFieldsConfig } from "../src/trello/amazing-fields.js";
import type { TrelloCard } from "../src/trello/client.js";
import { makeAmazingFieldsFixture, syntheticBoardId, syntheticPluginId } from "./fixtures/amazing-fields.js";

it("counts valid, invalid and unread cards including archived cards", async () => {
  const fixture = makeAmazingFieldsFixture();
  const config = parseAmazingFieldsConfig(fixture.boardPluginData, syntheticPluginId, syntheticBoardId);
  const cards = [{ id: "valid", closed: true }, { id: "invalid" }, { id: "unread" }] as TrelloCard[];
  const result = await verifyPaidFields(cards, async (id) => {
    if (id === "unread") throw new Error("synthetic transport failure");
    return id === "valid" ? fixture.cardPluginData : [];
  }, syntheticPluginId, config);
  expect(result).toEqual({ valid: 1, invalid: 1, unread: 1, issues: { "Amazing Fields:invalid_format": 1 } });
});
