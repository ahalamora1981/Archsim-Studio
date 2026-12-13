import type {
  ARBReport,
  ArchNode,
  ScenarioBrief,
  SimulationMetrics,
} from "@/types/archsim";

export interface DeterministicARBScores {
  overallScore: number;
  grade: ARBReport["grade"];
  dimensions: ARBReport["dimensions"];
}

/**
 * Deterministic 4-dimension ARB scoring engine (0–100).
 * Ensures v1 -> v2 snapshot comparisons are 100% objective and reproducible.
 */
export function computeDeterministicARBScores(
  scenario: ScenarioBrief,
  nodes: ArchNode[],
  metrics: SimulationMetrics
): DeterministicARBScores {
  const { targets } = scenario;
  const summary = metrics.summary;
  const warnings = summary?.warnings ?? [];

  // 1. Performance (25%)
  const evalLatency = summary ? Math.round(summary.avgP99LatencyMs * 0.7 + metrics.p99LatencyMs * 0.3) : metrics.p99LatencyMs;
  let performance = 100;
  if (evalLatency > targets.maxLatencyMs) {
    const overRatio = (evalLatency - targets.maxLatencyMs) / Math.max(1, targets.maxLatencyMs);
    performance = Math.max(15, Math.round(92 - overRatio * 70));
  } else {
    // Bonus headroom for ultra-low latency
    const headroom = (targets.maxLatencyMs - evalLatency) / Math.max(1, targets.maxLatencyMs);
    performance = Math.min(100, Math.round(88 + headroom * 12));
  }
  // Bonus for Hybrid RAG (Vector DB + BM25) & Reranker in RAG scenarios
  const hasVector = nodes.some((n) => n.data.type === "VECTOR_DB");
  const hasBm25 = nodes.some((n) => n.data.type === "BM25_SEARCH");
  const hasReranker = nodes.some((n) => n.data.type === "RERANKER");
  if (scenario.requiresRag && hasVector && hasBm25) {
    performance = Math.min(100, performance + 4);
  }
  if (scenario.requiresRag && hasReranker) {
    performance = Math.min(100, performance + 3);
  }
  if (warnings.includes("complex-on-lightweight")) {
    performance = Math.max(15, performance - 25);
  }
  if (warnings.includes("missing-vector-db")) {
    performance = Math.max(15, performance - 20);
  }

  // 2. Cost Efficiency (25%)
  const cost = metrics.estimatedMonthlyCostUsd;
  let costEfficiency = 100;
  if (cost > targets.maxMonthlyCostUsd) {
    const overRatio = (cost - targets.maxMonthlyCostUsd) / Math.max(1, targets.maxMonthlyCostUsd);
    costEfficiency = Math.max(10, Math.round(85 - overRatio * 65));
  } else {
    const savingsRatio = (targets.maxMonthlyCostUsd - cost) / Math.max(1, targets.maxMonthlyCostUsd);
    costEfficiency = Math.min(100, Math.round(85 + savingsRatio * 15));
  }

  // 3. Resilience (25%)
  const worstAvail = summary ? summary.minAvailabilityPct : metrics.successRatePct;
  const avgAvail = (worstAvail * 0.6 + metrics.successRatePct * 0.4);
  let resilience = Math.max(10, Math.min(95, Math.round(avgAvail)));
  if (avgAvail < targets.minAvailabilityPct) {
    const deficit = targets.minAvailabilityPct - avgAvail;
    resilience = Math.max(15, Math.round(88 - deficit * 3.2));
  } else {
    resilience = 92;
  }
  const hasFallback = nodes.some(
    (n) => n.data.type === "FALLBACK_BREAKER" && n.data.config.enabled !== false
  );
  const hasQueue = nodes.some((n) => n.data.type === "ASYNC_QUEUE");
  const obsNode = nodes.find((n) => n.data.type === "LLMOPS_OBSERVABILITY");
  if (summary?.chaosTested && worstAvail >= targets.minAvailabilityPct - 2) {
    resilience = Math.min(100, resilience + 8);
  } else if (hasFallback || hasQueue) {
    resilience = Math.min(100, resilience + 4);
  }
  if (obsNode && (obsNode.data.config.evalSamplingPct ?? 50) >= 50) {
    resilience = Math.min(100, resilience + 3);
  }

  // 4. Security (25%)
  const worstLeak = summary ? summary.peakSecurityLeakPct : metrics.securityLeakRatePct;
  const evalLeak = Math.max(metrics.securityLeakRatePct, worstLeak * 0.7);
  let security = 100;
  if (evalLeak <= targets.maxSecurityLeakPct) {
    security = evalLeak === 0 ? 100 : 96;
  } else {
    const excess = evalLeak - targets.maxSecurityLeakPct;
    security = Math.max(10, Math.round(82 - excess * 14));
  }
  if (warnings.includes("missing-output-guardrail")) {
    security = Math.max(15, security - 10);
  }
  if (obsNode && obsNode.data.config.auditTrail !== false) {
    security = Math.min(100, security + 4);
  }
  if (nodes.some((n) => n.data.type === "PII_VAULT" || n.data.type === "PRIVATE_LLM")) {
    security = Math.min(100, security + 3);
  }

  const overallScore = Math.round(
    (performance + costEfficiency + resilience + security) / 4
  );
  const grade: ARBReport["grade"] =
    overallScore >= 90
      ? "S"
      : overallScore >= 80
        ? "A"
        : overallScore >= 65
          ? "B"
          : "C";

  return {
    overallScore,
    grade,
    dimensions: {
      performance,
      costEfficiency,
      resilience,
      security,
    },
  };
}
