import { describe, it, expect } from "vitest";
import { TypingEngine } from "./TypingEngine";

describe("TypingEngine", () => {
  it("locks onto a target on the first matching letter", () => {
    const e = new TypingEngine();
    e.add(1, "slime");
    expect(e.press("s")).toEqual({ kind: "progress", id: 1, typed: 1 });
    expect(e.locked?.id).toBe(1);
  });

  it("returns miss when no word starts with the key", () => {
    const e = new TypingEngine();
    e.add(1, "slime");
    expect(e.press("x")).toEqual({ kind: "miss" });
    expect(e.locked).toBeNull();
  });

  it("keeps progress after a wrong key while locked", () => {
    const e = new TypingEngine();
    e.add(1, "slime");
    e.press("s");
    e.press("l");
    expect(e.press("z")).toEqual({ kind: "miss" });
    expect(e.locked?.typed).toBe(2);
    expect(e.press("i")).toEqual({ kind: "progress", id: 1, typed: 3 });
  });

  it("completes a word and removes the target", () => {
    const e = new TypingEngine();
    e.add(1, "orc");
    e.press("o");
    e.press("r");
    expect(e.press("c")).toEqual({ kind: "complete", id: 1 });
    expect(e.locked).toBeNull();
  });

  it("uses priority to break ties on the first letter", () => {
    const dist: Record<number, number> = { 1: 50, 2: 10 };
    const e = new TypingEngine((id) => dist[id]);
    e.add(1, "goblin");
    e.add(2, "ghost");
    e.press("g");
    expect(e.locked?.id).toBe(2);
  });

  it("unlock resets progress and drops the lock", () => {
    const e = new TypingEngine();
    e.add(1, "slime");
    e.press("s");
    e.unlock();
    expect(e.locked).toBeNull();
    expect(e.press("s")).toEqual({ kind: "progress", id: 1, typed: 1 });
  });

  it("ignores non-letter keys and tracks accuracy", () => {
    const e = new TypingEngine();
    e.add(1, "ab");
    expect(e.press("Shift")).toEqual({ kind: "ignored" });
    expect(e.press("1")).toEqual({ kind: "ignored" });
    e.press("a");
    e.press("z");
    expect(e.accuracy).toBe(0.5);
  });
});