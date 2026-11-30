import { describe, expect, it } from "vitest";
import { runOneRound } from "@/server/engine/runOneRound";
import { memoryStore } from "@/server/store/memoryStore";
import { mockGateway } from "@/server/gateways/mockGateway";
import type { ModelGateway } from "@/server/gateways/types";
import { createRunFromTemplate } from "@/server/engine/createRun";
import { findTemplate } from "@/server/scenarios/templates";
import { defaultMockParticipants } from "@/server/scenarios/mockParticipants";
import { sumPersistedRunCost } from "@/server/jobs/handlers";

// Wrap the mock gateway so every call reports a fixed non-zero cost.
const COST_PER_CALL = 0.01;
const pricedGateway: ModelGateway = {
  ...mockGateway,
  async generate(request) {
    const res = await mockGateway.generate(request);
    return {
      ...res,
      usage: { ...(res.usage ?? {}), estimatedCostUsd: COST_PER_CALL },
    };
  },
};

describe("runOneRound cost persistence", () => {
  it("persists the judge call cost on the judge message so the cost cap sees it", async () => {
    const stored = await createRunFromTemplate(
      {
        template: findTemplate("plane-crash")!,
        participants: defaultMockParticipants.slice(0, 2),
        maxRounds: 3,
      },
      memoryStore,
    );
    const runId = stored.state.runId;

    await runOneRound(runId, { gateway: pricedGateway, store: memoryStore });

    const after = await memoryStore.getRun(runId);
    const judge = after!.messages.filter((m) => m.speakerType === "judge");
    expect(judge).toHaveLength(1);
    expect(judge[0].estimatedCostUsd).toBeCloseTo(COST_PER_CALL, 6);
    // 2 actor calls + 1 judge call (mock judge output is valid, no repair).
    expect(sumPersistedRunCost(after!.messages)).toBeCloseTo(
      3 * COST_PER_CALL,
      6,
    );
  });
});
