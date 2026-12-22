import { describe, it, expect } from "vitest";
import { parseScript, createFromScript } from "./parseScript";
import { createProject } from "../../shared/model";
function valid() {
  const p = createProject();
  return {
    schemaVersion: 1,
    comicId: p.id,
    baseExchangeRevision: null,
    style: p.style,
    story: p.story,
    pages: [
      {
        id: "p1",
        frames: [
          {
            id: "f1",
            action: "A cat opens a door.",
            composition: "Wide shot",
            characterIds: [],
            locationIds: [],
            texts: [],
          },
        ],
      },
    ],
    variantTextOverrides: [],
  };
}
describe("script import boundary", () => {
  it("imports a standalone script into an empty project and binds future exchanges", () => {
    const doc = { ...valid(), schemaVersion: 1 as const };
    doc.style.name = "Winter Light";
    const p = createProject();
    const next = createFromScript(p, doc);
    expect(next.id).toBe(p.id);
    expect(next.style.name).toBe("Winter Light");
    expect(next.exchange.lastAccepted?.comicId).toBe(p.id);
    expect(next.frames.f1.action).toBe("A cat opens a door.");
    expect(p.style.name).not.toBe("Winter Light");
    expect(() => createFromScript(next, doc)).toThrow();
  });
  it("does not bind an update from another comic to an empty project", () => {
    const doc = { ...valid(), schemaVersion: 1 as const, baseExchangeRevision: 1 };
    expect(() => createFromScript(createProject(), doc)).toThrow(
      "Сценарий принадлежит другому комиксу",
    );
  });
  it("accepts a complete story and freezes the existing style", () => {
    const doc = valid();
    const p = createProject();
    p.id = doc.comicId;
    p.style = structuredClone(doc.style);
    const parsed = parseScript(JSON.stringify(doc));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      const next = createFromScript(p, parsed.document);
      expect(next.styleLocked).toBe(true);
      expect(next.frames.f1.action).toBe("A cat opens a door.");
      expect(p.pages).toHaveLength(0);
    }
  });
  it.each(["syntax", "version", "duplicate", "missing-character", "nine"])(
    "rejects %s without importing",
    (kind) => {
      const doc = valid();
      if (kind === "version") doc.schemaVersion = 2;
      if (kind === "duplicate")
        doc.pages[0].frames.push({ ...doc.pages[0].frames[0] });
      if (kind === "missing-character")
        (doc.pages[0].frames[0].characterIds as string[]).push("ghost");
      if (kind === "nine")
        doc.pages[0].frames = Array.from({ length: 9 }, (_, i) => ({
          ...doc.pages[0].frames[0],
          id: `f${i}`,
        }));
      expect(
        parseScript(kind === "syntax" ? "{" : JSON.stringify(doc)).ok,
      ).toBe(false);
    },
  );
});
