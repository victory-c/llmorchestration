import { describe, expect, it } from "vitest";
import { sumPersistedRunCost } from "@/server/jobs/handlers";
import type { TranscriptMessage } from "@/server/engine/types";

function msg(
  partial: Partial<TranscriptMessage> & { id: string },
): TranscriptMessage {
  return {
    runId: "r1",
    round: 1,
    speakerType: "actor",
    displayName: "X",
    content: "",
    createdAt: "2026-01-01T00:00:00.000Z",
    ...partial,
  };
}

describe("sumPersistedRunCost", () => {
  it("sums estimatedCostUsd across actor and judge messages", () => {
    const messages = [
      msg({ id: "a", estimatedCostUsd: 0.01 }),
      msg({ id: "b", estimatedCostUsd: 0.02, speakerType: "judge" }),
      msg({ id: "c", estimatedCostUsd: 0.005 }),
    ];
    expect(sumPersistedRunCost(messages)).toBeCloseTo(0.035, 6);
  });

  it("treats missing estimatedCostUsd as zero (no NaN propagation)", () => {
    const messages = [
      msg({ id: "a" }),
      msg({ id: "b", estimatedCostUsd: 0.04 }),
    ];
    expect(sumPersistedRunCost(messages)).toBe(0.04);
  });

  it("survives across simulated worker invocations because it reads from the persisted transcript", () => {
    // Regression for the cost-cap bug: a fresh process with empty in-memory
    // usage events still sees the run's accumulated cost as long as the
    // messages are loaded from the store.
    const persisted: TranscriptMessage[] = [
      msg({ id: "a", estimatedCostUsd: 0.12 }),
      msg({ id: "b", estimatedCostUsd: 0.09, speakerType: "judge" }),
    ];
    expect(sumPersistedRunCost(persisted)).toBeCloseTo(0.21, 6);
  });
});
