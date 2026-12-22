import { describe, expect, it, vi } from "vitest";
import {
  renderResultDescription,
  ResultCardDescriptionLimitError,
} from "../src/result-card.js";
import {
  captureReconciliationSnapshot,
  ReconciliationConflictError,
  updateResultCardSafely,
  type ResultCardServiceClient,
} from "../src/reconcile.js";
import {
  TrelloApiError,
  type TrelloCard,
  type TrelloCardWithPluginData,
} from "../src/trello/client.js";
import { makeAmazingFieldsFixture, validConfig, validFields } from "./fixtures/amazing-fields.js";

const targets = {
  boardId: "0123456789abcdef01234567",
  paidListId: "synthetic-paid-list-id",
  resultCardId: "synthetic-result-card-id",
};
const pluginId = "synthetic-plugin-id";
const report = {
  month: "09-2026",
  start: "09-2026",
  end: "09-2026",
  asOf: "2026-09-29T12:00:00.000Z",
  totalCardCount: 2,
  noInvoiceCardCount: 0,
  noInvoiceSpentVnd: 0,
  totalSpentVnd: 5_000_000,
  cashSpentVnd: 2_000_000,
  bankTransferSpentVnd: 3_000_000,
  spentByExpenseType: [
    { expenseType: "Hạng mục A", spentVnd: 1_000_000 },
    { expenseType: "Hạng mục B", spentVnd: 4_000_000 },
  ],
};

interface TestState {
  description: string;
  boardConfigValue: string;
  sourceValue: string;
  paidCards: TrelloCardWithPluginData[];
  resultBoardId: string;
  resultListId: string;
  putBehavior: "normal" | "ambiguous-applied" | "ambiguous-not-applied";
}

function makeClient() {
  const state: TestState = {
    description: "Owner note\n\nFooter",
    boardConfigValue: makeAmazingFieldsFixture({ config: { ...validConfig, boardId: targets.boardId } }).boardPluginData[0]!.value,
    sourceValue: "synthetic-fd-payload",
    paidCards: [
      {
        id: "synthetic-paid-card",
        name: "Synthetic paid card",
        idBoard: targets.boardId,
        idList: targets.paidListId,
        closed: false,
        labels: [],
        shortLink: "synthetic-paid-card",
        url: "https://trello.com/c/synthetic-paid-card",
        pluginData: [],
      },
    ],
    resultBoardId: targets.boardId,
    resultListId: "synthetic-result-list-id",
    putBehavior: "normal",
  };
  const resultCard = (): TrelloCard => ({
    id: targets.resultCardId,
    name: "Synthetic result card",
    idBoard: state.resultBoardId,
    idList: state.resultListId,
    closed: false,
    shortLink: targets.resultCardId,
    url: `https://trello.com/c/${targets.resultCardId}`,
    description: state.description,
  });
  const update = vi.fn(async (description: string) => {
    if (state.putBehavior === "ambiguous-applied") {
      state.description = description;
      throw new TrelloApiError(503, "synthetic uncertain result", true);
    }
    if (state.putBehavior === "ambiguous-not-applied") {
      throw new TrelloApiError(503, "synthetic uncertain result", true);
    }
    state.description = description;
    return resultCard();
  });
  const client: ResultCardServiceClient = {
    verifyConfiguredTargets: async () => targets,
    getCard: async () => resultCard(),
    getBoardPluginData: async () => [
      { idPlugin: pluginId, value: state.boardConfigValue },
    ],
    getBoardCards: async () =>
      state.paidCards.map((card) => ({
        ...card,
        pluginData: [{ idPlugin: pluginId, value: state.sourceValue }],
      })),
    updateResultCardDescription: update,
    getComment: async () => { throw new Error("Unexpected comment read"); },
    getAuthenticatedMemberId: async () => { throw new Error("Unexpected member read"); },
    updateResultComment: async () => { throw new Error("Unexpected comment write"); },
  };

  return { client, state, update };
}

describe("result-card output and safe writer", () => {
  it("rejects remote option order drift without a Trello marker change", async () => {
    const { client, state, update } = makeClient();
    state.boardConfigValue = JSON.stringify({ "CFG-RK": `${targets.boardId}:abcdefghijklmnopqrstuv`, "CFG-HASH": "1" });
    let reads = 0;
    const fetcher = vi.fn(async () => {
      reads++;
      const fields = validFields.map((field) => field.name === "Loại chi phí" && reads > 1 ? { ...field, options: [...field.options as Array<unknown>].reverse() } : field);
      return Response.json({ result: { data: { version: 22, fields: Object.fromEntries(fields.map((f) => [f.id, f])) } } });
    });
    vi.stubGlobal("fetch", fetcher);
    try {
      const snapshot = await captureReconciliationSnapshot(client, pluginId);
      await expect(updateResultCardSafely(client, pluginId, snapshot, report)).rejects.toBeInstanceOf(ReconciliationConflictError);
      expect(update).not.toHaveBeenCalled();
    } finally { vi.unstubAllGlobals(); }
  });
  it("preserves uncertain write outcome if remote verification fails", async () => {
    const { client, state } = makeClient();
    state.boardConfigValue = JSON.stringify({ "CFG-RK": `${targets.boardId}:abcdefghijklmnopqrstuv` });
    state.putBehavior = "ambiguous-applied";
    let reads = 0;
    vi.stubGlobal("fetch", vi.fn(async () => {
      reads++;
      return reads <= 2 ? Response.json({ result: { data: { version: 22, fields: Object.fromEntries(validFields.map((f) => [f.id, f])) } } }) : new Response("refused", { status: 403 });
    }));
    try {
      const snapshot = await captureReconciliationSnapshot(client, pluginId);
      const error = await updateResultCardSafely(client, pluginId, snapshot, report).catch((e: unknown) => e);
      expect(error).toBeInstanceOf(TrelloApiError);
      expect((error as TrelloApiError).outcomeUnknown).toBe(true);
    } finally { vi.unstubAllGlobals(); }
  });
  it("never starts a write if remote pre-write verification fails", async () => {
    const { client, state, update } = makeClient();
    state.boardConfigValue = JSON.stringify({ "CFG-RK": `${targets.boardId}:abcdefghijklmnopqrstuv` });
    let reads = 0;
    vi.stubGlobal("fetch", vi.fn(async () => ++reads === 1
      ? Response.json({ result: { data: { version: 22, fields: Object.fromEntries(validFields.map((f) => [f.id, f])) } } })
      : new Response("refused", { status: 403 })));
    try {
      const snapshot = await captureReconciliationSnapshot(client, pluginId);
      await expect(updateResultCardSafely(client, pluginId, snapshot, report)).rejects.toThrow();
      expect(update).not.toHaveBeenCalled();
    } finally { vi.unstubAllGlobals(); }
  });
  it("replaces managed labels, preserves surrounding content, and uses Vietnam time", () => {
    const oldDescription = [
      "Owner note",
      "Tháng báo cáo: 08/2026",
      "Tổng chi trong tháng: 100 VND",
      "Chi tiền mặt trong tháng: 40 VND",
      "Chi chuyển khoản trong tháng: 60 VND",
      "Cập nhật: 31/08/2026 19:00",
      "Footer",
    ].join("\n");

    const description = renderResultDescription(oldDescription, report);

    expect(description).toContain("Owner note");
    expect(description).toContain("Footer");
    expect(description).toContain("Tháng báo cáo: 09-2026");
    expect(description).toContain("Tổng chi trong tháng: 5,000,000 VND");
    expect(description).toContain("Chi tiền mặt trong tháng: 2,000,000 VND");
    expect(
      description,
    ).toContain("Chi chuyển khoản trong tháng: 3,000,000 VND");
    expect(description).toContain("Chi theo hạng mục trong tháng:");
    expect(description).toContain("- Hạng mục A: 1,000,000 VND");
    expect(description).toContain("- Hạng mục B: 4,000,000 VND");
    expect(description).toContain("Cập nhật: 29-09-2026 19:00");
    const lines = description.split("\n");
    const monthIndex = lines.indexOf("Tháng báo cáo: 09-2026");
    expect(lines.indexOf("Đợt tính: 01-09-2026 đến 30-09-2026")).toBe(monthIndex + 1);
    expect(lines.indexOf("Cập nhật: 29-09-2026 19:00")).toBe(monthIndex + 2);
    expect(lines.indexOf("Tổng chi trong tháng: 5,000,000 VND")).toBe(
      monthIndex + 4,
    );
    expect(lines.indexOf("- Hạng mục A: 1,000,000 VND")).toBeGreaterThan(
      lines.indexOf("Chi chuyển khoản trong tháng: 3,000,000 VND"),
    );
    expect(description).not.toContain("08/2026");
  });

  it("replaces the previous variable category block and keeps content outside it", () => {
    const oldDescription = [
      "Owner note",
      "Tháng báo cáo: 08/2026",
      "Tổng chi trong tháng: 9,000,000 VND",
      "Chi tiền mặt trong tháng: 4,000,000 VND",
      "Chi chuyển khoản trong tháng: 5,000,000 VND",
      "Chi theo hạng mục trong tháng:",
      "- Hạng mục lama: 9,000,000 VND",
      "Cập nhật: 31/08/2026 19:00",
      "Footer",
    ].join("\n");

    const description = renderResultDescription(oldDescription, report);

    expect(description).toContain("Owner note");
    expect(description).toContain("Footer");
    expect(description).not.toContain("Hạng mục lama");
    expect(description.match(/Chi theo hạng mục trong tháng:/g)).toHaveLength(
      1,
    );
    expect(description.match(/- Hạng mục A:/g)).toHaveLength(1);
    expect(description.match(/- Hạng mục B:/g)).toHaveLength(1);
  });

  it("renders a range in a comment without replacing unrelated content", () => {
    const rangeReport = {
      ...report,
      start: "08-2026",
      month: "08-2026 đến 09-2026",
      noInvoiceCardCount: 1,
      noInvoiceSpentVnd: 2_000_000,
    };
    const old = "Note before\r\nTháng báo cáo: 08/2026\r\nTổng chi trong tháng: 1 VND\r\nNote after";
    const result = renderResultDescription(old, rangeReport, "comment");
    expect(result).toContain("Tháng báo cáo: 08-2026 đến 09-2026\r\nĐợt tính: 01-08-2026 đến 30-09-2026");
    expect(result).toContain("Tổng số card trong đợt tính: 2");
    expect(result).toContain("Tổng card không có hóa đơn: 1");
    expect(result).toContain("Tổng chi không có hóa đơn: 2,000,000 VND");
    expect(result).toContain("Note before");
    expect(result).toContain("Note after");
    expect(renderResultDescription(result, rangeReport, "comment")).toBe(result);
  });

  it("omits zero categories and renders an empty breakdown without zero rows", () => {
    const withZero = renderResultDescription("", {
      ...report,
      spentByExpenseType: [
        { expenseType: "Hạng mục A", spentVnd: 5_000_000 },
      ],
    });
    expect(withZero).toContain("- Hạng mục A: 5,000,000 VND");
    expect(withZero).not.toContain("Hạng mục B");

    const empty = renderResultDescription("", {
      ...report,
      totalSpentVnd: 0,
      totalCardCount: 0,
      cashSpentVnd: 0,
      bankTransferSpentVnd: 0,
      spentByExpenseType: [],
    });
    expect(empty).toContain("Chi theo hạng mục trong tháng:");
    expect(empty).not.toMatch(/- .*: 0 VND/);
  });

  it("rejects inconsistent, zero-valued, duplicate, or multiline category rows", () => {
    expect(() =>
      renderResultDescription("", {
        ...report,
        spentByExpenseType: [
          { expenseType: "Hạng mục A", spentVnd: 4_000_000 },
        ],
      }),
    ).toThrow("category");

    expect(() =>
      renderResultDescription("", {
        ...report,
        spentByExpenseType: [
          { expenseType: "Hạng mục A", spentVnd: 0 },
          { expenseType: "Hạng mục B", spentVnd: 5_000_000 },
        ],
      }),
    ).toThrow("category");

    expect(() =>
      renderResultDescription("", {
        ...report,
        spentByExpenseType: [
          { expenseType: "Hạng mục A", spentVnd: 1_000_000 },
          { expenseType: "Hạng mục A", spentVnd: 4_000_000 },
        ],
      }),
    ).toThrow("category");

    expect(() =>
      renderResultDescription("", {
        ...report,
        spentByExpenseType: [
          { expenseType: "Hạng mục A\nOwner note", spentVnd: 5_000_000 },
        ],
      }),
    ).toThrow("category");
  });

  it("formats common VND amounts with comma-separated thousands", () => {
    const amounts = [
      [42_000, "42,000"],
      [264_000, "264,000"],
      [1_234_567, "1,234,567"],
      [12_456_789, "12,456,789"],
      [123_456_789, "123,456,789"],
    ] as const;

    for (const [amount, formatted] of amounts) {
      const description = renderResultDescription("", {
        ...report,
        totalSpentVnd: amount,
        cashSpentVnd: amount,
        bankTransferSpentVnd: 0,
        spentByExpenseType: [
          { expenseType: "Hạng mục A", spentVnd: amount },
        ],
      });

      expect(description).toContain(
        `Tổng chi trong tháng: ${formatted} VND`,
      );
      expect(description).toContain(
        `Chi tiền mặt trong tháng: ${formatted} VND`,
      );
    }
  });

  it("is idempotent and appends missing managed labels only once", () => {
    const first = renderResultDescription("Owner note", report);

    expect(renderResultDescription(first, report)).toBe(first);
    for (const label of [
      "Tháng báo cáo:",
      "Tổng chi trong tháng:",
      "Chi tiền mặt trong tháng:",
      "Chi chuyển khoản trong tháng:",
      "Cập nhật:",
    ]) {
      expect(first.split("\n").filter((line) => line.startsWith(label))).toHaveLength(
        1,
      );
    }
  });

  it("rejects inconsistent totals and descriptions over the Trello limit", () => {
    expect(() =>
      renderResultDescription("", { ...report, totalSpentVnd: 6_000_000 }),
    ).toThrow("total");
    expect(() =>
      renderResultDescription("x".repeat(16_384), report),
    ).toThrow(ResultCardDescriptionLimitError);
  });

  it("writes once to the configured result card after an unchanged re-read", async () => {
    const { client, update } = makeClient();
    const snapshot = await captureReconciliationSnapshot(client, pluginId);

    const result = await updateResultCardSafely(
      client,
      pluginId,
      snapshot,
      report,
    );

    expect(result.updatedCardUrl).toBe(
      `https://trello.com/c/${targets.resultCardId}`,
    );
    expect(update).toHaveBeenCalledTimes(1);
    expect(update.mock.calls[0]?.[0]).toContain(
      "Tổng chi trong tháng: 5,000,000 VND",
    );
  });

  it.each([
    "description",
    "membership",
    "card pluginData",
    "board CFG",
    "card title",
  ] as const)(
    "refuses to write when the %s changes after snapshot capture",
    async (change) => {
      const { client, state, update } = makeClient();
      const snapshot = await captureReconciliationSnapshot(client, pluginId);

      if (change === "description") {
        state.description = "Concurrent user edit";
      } else if (change === "membership") {
        state.paidCards = [
          ...state.paidCards,
          {
            id: "synthetic-new-paid-card",
            name: "Synthetic newly added card",
            idBoard: targets.boardId,
            idList: targets.paidListId,
            closed: false,
            labels: [],
            shortLink: "synthetic-new-paid-card",
            url: "https://trello.com/c/synthetic-new-paid-card",
            pluginData: [],
          },
        ];
      } else if (change === "card pluginData") {
        state.sourceValue = "synthetic-updated-fd-payload";
      } else if (change === "board CFG") {
        state.boardConfigValue = JSON.stringify({ ...JSON.parse(state.boardConfigValue), marker: "changed" });
      } else {
        const [sourceCard] = state.paidCards;
        if (!sourceCard) {
          throw new Error("Synthetic source card is missing");
        }
        state.paidCards = [{ ...sourceCard, name: "Synthetic changed title" }];
      }

      await expect(
        updateResultCardSafely(client, pluginId, snapshot, report),
      ).rejects.toBeInstanceOf(ReconciliationConflictError);
      expect(update).not.toHaveBeenCalled();
    },
  );

  it("stops when the result card is on the wrong board or in Paid", async () => {
    const { client, state, update } = makeClient();
    state.resultListId = targets.paidListId;
    await expect(
      captureReconciliationSnapshot(client, pluginId),
    ).rejects.toBeInstanceOf(ReconciliationConflictError);
    expect(update).not.toHaveBeenCalled();

    const wrongBoard = makeClient();
    wrongBoard.state.resultBoardId = "another-board-id";
    await expect(
      captureReconciliationSnapshot(wrongBoard.client, pluginId),
    ).rejects.toBeInstanceOf(ReconciliationConflictError);
    expect(wrongBoard.update).not.toHaveBeenCalled();
  });

  it("confirms an ambiguous PUT by reading the result card instead of retrying", async () => {
    const { client, state, update } = makeClient();
    state.putBehavior = "ambiguous-applied";
    const snapshot = await captureReconciliationSnapshot(client, pluginId);

    const result = await updateResultCardSafely(
      client,
      pluginId,
      snapshot,
      report,
    );

    expect(result.updatedCardUrl).toBe(
      `https://trello.com/c/${targets.resultCardId}`,
    );
    expect(update).toHaveBeenCalledTimes(1);
    expect(state.description).toContain("Tổng chi trong tháng: 5,000,000 VND");
  });

  it("returns the ambiguous write failure if the description was not committed", async () => {
    const { client } = makeClient();
    const update = vi.fn(async () => {
      throw new TrelloApiError(503, "synthetic uncertain result", true);
    });
    client.updateResultCardDescription = update;
    const snapshot = await captureReconciliationSnapshot(client, pluginId);

    await expect(
      updateResultCardSafely(client, pluginId, snapshot, report),
    ).rejects.toMatchObject({ status: 503, outcomeUnknown: true });
    expect(update).toHaveBeenCalledTimes(1);
  });
});
