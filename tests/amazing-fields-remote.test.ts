import { describe, expect, it, vi } from "vitest";
import { resolveAmazingFieldsConfig } from "../src/trello/amazing-fields.js";
import { validFields } from "./fixtures/amazing-fields.js";

const board = "0123456789abcdef01234567";
const key = "abcdefghijklmnopqrstuv";
const record = (value: unknown) => [{ idPlugin: "plugin", value: JSON.stringify(value) }];
const payload = (fields = validFields) => ({ result: { data: { version: 22, fields: Object.fromEntries(fields.map((f) => [f.id, f])) } } });

describe("read-key configuration", () => {
  it("resolves v22 and preserves ordered options", async () => {
    const fetcher = vi.fn(async () => Response.json(payload()));
    const cfg = await resolveAmazingFieldsConfig(record({ "CFG-RK": `${board}:${key}`, CFG: "stale" }), "plugin", board, fetcher as typeof fetch);
    expect(cfg.version).toBe(22);
    expect([...cfg.fields.get("Loại chi phí")!.options!.values()]).toEqual(["Synthetic expense", "Synthetic travel", "Synthetic unused"]);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it("rejects wrong board before fetching", async () => {
    const fetcher = vi.fn();
    await expect(resolveAmazingFieldsConfig(record({ "CFG-RK": `${board}:${key}` }), "plugin", "aaaaaaaaaaaaaaaaaaaaaaaa", fetcher)).rejects.toThrow("invalid read key");
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("does not fall back to inline CFG when service refuses", async () => {
    const fetcher = vi.fn(async () => new Response("secret", {status: 403}));
    await expect(resolveAmazingFieldsConfig(record({ "CFG-RK": `${board}:${key}`, CFG: "stale" }), "plugin", board, fetcher as typeof fetch)).rejects.toThrow("service unavailable or refused");
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it("rejects malformed or invalid definitions without exposing response", async () => {
    const fetcher = vi.fn(async () => Response.json(payload([])));
    await expect(resolveAmazingFieldsConfig(record({ "CFG-RK": `${board}:${key}` }), "plugin", board, fetcher as typeof fetch)).rejects.toThrow("missing a required field");
  });
  it("retries a transient error and rejects malformed JSON safely", async () => {
    const fetcher = vi.fn().mockRejectedValueOnce(new Error(`secret ${key}`)).mockResolvedValueOnce(new Response("not-json", {status: 200}));
    await expect(resolveAmazingFieldsConfig(record({ "CFG-RK": `${board}:${key}` }), "plugin", board, fetcher)).rejects.toThrow("unsupported shape");
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
  it("rejects unsupported version and wrong field types", async () => {
    const fetcher = vi.fn(async () => Response.json({ result: { data: {version: 23, fields: {}} } }));
    await expect(resolveAmazingFieldsConfig(record({ "CFG-RK": `${board}:${key}` }), "plugin", board, fetcher as typeof fetch)).rejects.toThrow("unsupported version");
    const wrongFields = validFields.map((f) => f.name === "Số tiền" ? { ...f, type: "L" } : f);
    await expect(resolveAmazingFieldsConfig(record({ "CFG-RK": `${board}:${key}` }), "plugin", board, vi.fn(async () => Response.json(payload(wrongFields))) as typeof fetch)).rejects.toThrow("invalid required field");
    const duplicated = [...validFields, { ...validFields[0] }];
    await expect(resolveAmazingFieldsConfig(record({ "CFG-RK": `${board}:${key}` }), "plugin", board, vi.fn(async () => Response.json(payload(duplicated.map((f, i) => ({ ...f, id: `id-${i}` }))))) as typeof fetch)).rejects.toThrow("invalid required field");
  });
  it("uses bounded timeouts and retries transport failures", async () => {
    const fetcher = vi.fn(async (_url: unknown, init: RequestInit) => {
      expect(init.signal).toBeInstanceOf(AbortSignal);
      throw new DOMException("timeout", "TimeoutError");
    });
    await expect(resolveAmazingFieldsConfig(record({ "CFG-RK": `${board}:${key}` }), "plugin", board, fetcher as typeof fetch)).rejects.toThrow("service unavailable");
    expect(fetcher).toHaveBeenCalledTimes(3);
  });
  it("does not expose upstream payload or read key in error messages", async () => {
    const fetcher = vi.fn(async () => { throw new Error(`upstream ${key} financial-sentinel`); });
    const error = await resolveAmazingFieldsConfig(record({ "CFG-RK": `${board}:${key}` }), "plugin", board, fetcher as typeof fetch).catch((e: unknown) => e);
    expect(String(error)).not.toContain(key);
    expect(String(error)).not.toContain("financial-sentinel");
  });
});
