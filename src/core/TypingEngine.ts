export interface Target {
  id: number;
  word: string;
  typed: number; // letters already matched
}

export type TypeResult =
  | { kind: "progress"; id: number; typed: number }
  | { kind: "complete"; id: number }
  | { kind: "miss" }
  | { kind: "ignored" };

export class TypingEngine {
  private targets = new Map<number, Target>();
  private lockedId: number | null = null;
  correct = 0;
  wrong = 0;

  /** `priority` breaks ties when several words start with the same letter (e.g. closest to the wizard first). */
  private priority: (id: number) => number;
  constructor(priority: (id: number) => number = () => 0) {
    this.priority = priority;
  }

  add(id: number, word: string) {
    this.targets.set(id, { id, word: word.toLowerCase(), typed: 0 });
  }

  remove(id: number) {
    this.targets.delete(id);
    if (this.lockedId === id) this.lockedId = null;
  }

  get locked(): Target | null {
    return this.lockedId === null
      ? null
      : (this.targets.get(this.lockedId) ?? null);
  }

  press(key: string): TypeResult {
    if (key.length !== 1 || !/[a-z]/i.test(key)) return { kind: "ignored" };
    const k = key.toLowerCase();

    // Lock onto a target on the first matching letter
    if (this.lockedId === null) {
      const candidates = [...this.targets.values()]
        .filter((t) => t.word[0] === k)
        .sort((a, b) => this.priority(a.id) - this.priority(b.id));
      if (candidates.length === 0) {
        this.wrong++;
        return { kind: "miss" };
      }
      this.lockedId = candidates[0].id;
    }

    const t = this.locked!;
    if (t.word[t.typed] !== k) {
      this.wrong++;
      return { kind: "miss" }; // keep the lock, no penalty to flow
    }

    t.typed++;
    this.correct++;
    if (t.typed === t.word.length) {
      this.remove(t.id);
      return { kind: "complete", id: t.id };
    }
    return { kind: "progress", id: t.id, typed: t.typed };
  }

  /** Esc: drop the current lock and reset its progress. */
  unlock() {
    const t = this.locked;
    if (t) t.typed = 0;
    this.lockedId = null;
  }

  get accuracy() {
    const total = this.correct + this.wrong;
    return total === 0 ? 1 : this.correct / total;
  }
}
