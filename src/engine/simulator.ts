import { COMPONENT_SPECS } from "@/data/components";
import type {
  ArchEdge,
  ArchNode,
  ChaosState,
  NodeTelemetry,
  ScenarioBrief,
  SimulationMetrics,
} from "@/types/archsim";

export type TopologyError = "no-path" | "cycle" | null;

export interface TickResult {
  topologyError: TopologyError;
  nodeTelemetry: Record<string, NodeTelemetry>;
  edgeHealth: Record<string, "idle" | "healthy" | "warning" | "overloaded">;
  metrics: SimulationMetrics;
  warnings: string[];
}

function getCacheHitRate(node: ArchNode): number {
  const size = node.data.config.cacheSize ?? "medium";
  let rate = size === "small" ? 0.25 : size === "large" ? 0.45 : 0.35;
  const thresh = node.data.config.similarityThreshold ?? 0.9;
  if (thresh <= 0.85) rate += 0.08;
  else if (thresh >= 0.95) rate -= 0.06;
  return Math.max(0.1, Math.min(0.6, rate));
}

function getGuardBlockRate(strictness?: "standard" | "strict"): number {
  return strictness === "strict" ? 0.995 : 0.95;
}

function getNodeBaseLatency(node: ArchNode): number {
  const spec = COMPONENT_SPECS[node.data.type];
  const cfg = node.data.config;

  switch (node.data.type) {
    case "AI_GUARDRAILS": {
      const stage = cfg.guardrailStage ?? "input";
      const strictAdd = cfg.strictness === "strict" ? 30 : 0;
      const stageBase = stage === "both" ? 165 : 100;
      return stageBase + strictAdd;
    }
    case "EMBEDDING_MODEL": {
      const dims = cfg.embeddingDims ?? 1536;
      return dims === 768 ? 25 : dims === 3072 ? 65 : 35;
    }
    case "VECTOR_DB": {
      const idx = cfg.indexType ?? "hnsw";
      const idxLat = idx === "ivf" ? 35 : idx === "flat" ? 110 : 60;
      const topKAdd = (cfg.topK ?? 10) >= 20 ? 15 : 0;
      return idxLat + topKAdd;
    }
    case "BM25_SEARCH":
      return (cfg.topK ?? 10) >= 20 ? 35 : 25;
    case "RERANKER":
      return cfg.rerankModel === "accurate" ? 95 : 45;
    case "MCP_GATEWAY":
      return cfg.permissionMode === "read-write-approval" ? 125 : 90;
    case "CONVERSATION_MEMORY":
      return cfg.autoSummarize === false ? 12 : 22;
    case "PII_VAULT":
      return cfg.piiPolicy === "fin-med" ? 32 : 22;
    case "PRIVATE_LLM": {
      const q = cfg.quantization ?? "fp8";
      return q === "fp16" ? 700 : q === "int4" ? 380 : 520;
    }
    case "ASYNC_QUEUE":
      return 15;
    case "LLMOPS_OBSERVABILITY":
      return (cfg.evalSamplingPct ?? 50) >= 100 ? 14 : 8;
    case "FLAGSHIP_LLM":
    case "LIGHTWEIGHT_LLM": {
      const ctx = cfg.contextWindowK ?? (node.data.type === "FLAGSHIP_LLM" ? 32 : 8);
      const out = cfg.maxOutputTokens ?? (node.data.type === "FLAGSHIP_LLM" ? 512 : 256);
      const ctxMult = ctx === 128 ? 1.2 : ctx === 8 ? 0.92 : 1.0;
      const outMult = out === 256 ? 0.85 : out === 1024 ? 1.25 : out === 2048 ? 1.55 : 1.0;
      return Math.round(spec.baseLatencyMs * ctxMult * outMult);
    }
    default:
      return spec.baseLatencyMs;
  }
}

function getNodeCapacity(node: ArchNode, chaos: ChaosState): number {
  const spec = COMPONENT_SPECS[node.data.type];
  const cfg = node.data.config;
  let mult = 1;
  if (
    node.data.type === "API_GATEWAY" ||
    node.data.type === "VECTOR_DB" ||
    node.data.type === "BM25_SEARCH" ||
    node.data.type === "EMBEDDING_MODEL"
  ) {
    mult = cfg.replicas ?? 1;
  } else if (
    node.data.type === "FLAGSHIP_LLM" ||
    node.data.type === "LIGHTWEIGHT_LLM"
  ) {
    mult = cfg.tpmQuota ?? 1;
  } else if (node.data.type === "PRIVATE_LLM") {
    const q = cfg.quantization ?? "fp8";
    const perGpu = q === "fp16" ? 60 : q === "int4" ? 150 : 100;
    return Math.max(1, perGpu * (cfg.gpuNodes ?? 2));
  }
  let cap = spec.baseCapacityQps * mult;

  if (node.data.type === "API_GATEWAY" && cfg.rateLimitRps && cfg.rateLimitRps !== "unlimited") {
    cap = Math.min(cap, Number(cfg.rateLimitRps));
  }
  if (node.data.type === "FLAGSHIP_LLM" && chaos.llmRateLimit) {
    cap *= 0.2;
  }
  return Math.max(1, cap);
}

function getNodeFixedCost(node: ArchNode): number {
  const spec = COMPONENT_SPECS[node.data.type];
  const cfg = node.data.config;
  if (
    node.data.type === "API_GATEWAY" ||
    node.data.type === "VECTOR_DB" ||
    node.data.type === "BM25_SEARCH"
  ) {
    return spec.fixedMonthlyCostUsd * (cfg.replicas ?? 1);
  }
  if (node.data.type === "EMBEDDING_MODEL") {
    const dimCost = cfg.embeddingDims === 3072 ? 220 : cfg.embeddingDims === 768 ? 90 : 120;
    return dimCost * (cfg.replicas ?? 1);
  }
  if (node.data.type === "AI_GUARDRAILS") {
    return cfg.guardrailStage === "both" ? 450 : 300;
  }
  if (node.data.type === "SEMANTIC_CACHE") {
    const size = cfg.cacheSize ?? "medium";
    return size === "small" ? 200 : size === "large" ? 600 : 350;
  }
  if (node.data.type === "RERANKER") {
    return cfg.rerankModel === "accurate" ? 300 : 200;
  }
  if (node.data.type === "PII_VAULT") {
    return cfg.piiPolicy === "fin-med" ? 320 : 220;
  }
  if (node.data.type === "PRIVATE_LLM") {
    return 1400 * (cfg.gpuNodes ?? 2);
  }
  if (node.data.type === "LLMOPS_OBSERVABILITY") {
    const samp = cfg.evalSamplingPct ?? 50;
    return samp >= 100 ? 320 : samp >= 50 ? 180 : 100;
  }
  return spec.fixedMonthlyCostUsd;
}

function getLlmTokenCostMultiplier(node: ArchNode): number {
  const cfg = node.data.config;
  const ctx = cfg.contextWindowK ?? (node.data.type === "FLAGSHIP_LLM" ? 32 : 8);
  const out = cfg.maxOutputTokens ?? (node.data.type === "FLAGSHIP_LLM" ? 512 : 256);
  const ctxMult = ctx === 128 ? 1.35 : ctx === 8 ? 0.9 : 1.0;
  const outMult = out === 256 ? 0.82 : out === 1024 ? 1.3 : out === 2048 ? 1.7 : 1.0;
  return ctxMult * outMult;
}

/**
 * Pure deterministic simulation tick (runs every 200ms).
 * Supports multi-instance DAG fan-out, Dual-Layer Input/Output Guardrails,
 * Hybrid RAG (Embedding + Vector DB + BM25 + Reranker), LLM Router strategies,
 * Semantic Cache short-circuiting, Fallback Circuit Breaker failover,
 * and rich LLM parameter physics (Context Window, Temperature, Max Output Tokens).
 */
export function evaluateSimulationTick(
  scenario: ScenarioBrief,
  nodes: ArchNode[],
  edges: ArchEdge[],
  chaos: ChaosState,
  elapsedSec: number,
  prevMetrics?: SimulationMetrics
): TickResult {
  const nodeMap = new Map<string, ArchNode>(nodes.map((n) => [n.id, n]));
  const outEdges = new Map<string, ArchEdge[]>();
  const inDegree = new Map<string, number>();

  nodes.forEach((n) => {
    outEdges.set(n.id, []);
    inDegree.set(n.id, 0);
  });

  const validEdges = edges.filter(
    (e) => nodeMap.has(e.source) && nodeMap.has(e.target)
  );
  validEdges.forEach((e) => {
    outEdges.get(e.source)!.push(e);
    inDegree.set(e.target, (inDegree.get(e.target) ?? 0) + 1);
  });

  const sourceNode = nodes.find((n) => n.data.type === "TRAFFIC_SOURCE");
  const sinkNode = nodes.find((n) => n.data.type === "RESPONSE_SINK");

  // 1. Cycle detection via Kahn's algorithm
  const queue: string[] = [];
  inDegree.forEach((deg, id) => {
    if (deg === 0) queue.push(id);
  });
  const topoOrder: string[] = [];
  while (queue.length > 0) {
    const id = queue.shift()!;
    topoOrder.push(id);
    for (const e of outEdges.get(id) ?? []) {
      const nextDeg = (inDegree.get(e.target) ?? 1) - 1;
      inDegree.set(e.target, nextDeg);
      if (nextDeg === 0) queue.push(e.target);
    }
  }

  const idleTelemetry: Record<string, NodeTelemetry> = {};
  nodes.forEach((n) => {
    idleTelemetry[n.id] = {
      currentQps: 0,
      utilization: 0,
      latencyMs: getNodeBaseLatency(n),
      status: "idle",
    };
  });
  const idleEdges: Record<string, "idle" | "healthy" | "warning" | "overloaded"> = {};
  validEdges.forEach((e) => (idleEdges[e.id] = "idle"));

  if (topoOrder.length < nodes.length) {
    return {
      topologyError: "cycle",
      nodeTelemetry: idleTelemetry,
      edgeHealth: idleEdges,
      metrics: prevMetrics ?? emptyMetrics(chaos, elapsedSec),
      warnings: ["topology-cycle"],
    };
  }

  // 2. Reachability check from source to sink
  const reachableFromSource = new Set<string>();
  if (sourceNode) {
    const stack = [sourceNode.id];
    while (stack.length > 0) {
      const curr = stack.pop()!;
      if (reachableFromSource.has(curr)) continue;
      reachableFromSource.add(curr);
      for (const e of outEdges.get(curr) ?? []) {
        stack.push(e.target);
      }
    }
  }

  if (!sourceNode || !sinkNode || !reachableFromSource.has(sinkNode.id)) {
    return {
      topologyError: "no-path",
      nodeTelemetry: idleTelemetry,
      edgeHealth: idleEdges,
      metrics: prevMetrics ?? emptyMetrics(chaos, elapsedSec),
      warnings: ["topology-no-path"],
    };
  }

  const revAdj = new Map<string, string[]>();
  nodes.forEach((n) => revAdj.set(n.id, []));
  validEdges.forEach((e) => revAdj.get(e.target)!.push(e.source));
  const canReachSink = new Set<string>();
  {
    const stack = [sinkNode.id];
    while (stack.length > 0) {
      const curr = stack.pop()!;
      if (canReachSink.has(curr)) continue;
      canReachSink.add(curr);
      for (const prev of revAdj.get(curr) ?? []) {
        stack.push(prev);
      }
    }
  }

  const activeNodes = new Set<string>(
    nodes
      .map((n) => n.id)
      .filter((id) => reachableFromSource.has(id) && canReachSink.has(id))
  );

  // Detect RAG architecture capabilities across active subgraph
  const hasVectorDb = nodes.some(
    (n) => activeNodes.has(n.id) && n.data.type === "VECTOR_DB"
  );
  const hasBm25 = nodes.some(
    (n) => activeNodes.has(n.id) && n.data.type === "BM25_SEARCH"
  );
  const hasHybridSearch = hasVectorDb && hasBm25;
  const hasReranker = nodes.some(
    (n) => activeNodes.has(n.id) && n.data.type === "RERANKER"
  );
  const hasEmbedding = nodes.some(
    (n) => activeNodes.has(n.id) && n.data.type === "EMBEDDING_MODEL"
  );

  const activeQueueNode = nodes.find(
    (n) => activeNodes.has(n.id) && n.data.type === "ASYNC_QUEUE"
  );
  const queueAbsorbRate = activeQueueNode
    ? activeQueueNode.data.config.queueDepth === "large"
      ? 0.8
      : activeQueueNode.data.config.queueDepth === "small"
        ? 0.45
        : 0.65
    : 0;
  const queueAddedLatMs = activeQueueNode
    ? Math.round((activeQueueNode.data.config.maxWaitMs ?? 500) * 0.45)
    : 0;

  const activeFallbackNode = nodes.find(
    (n) =>
      activeNodes.has(n.id) &&
      n.data.type === "FALLBACK_BREAKER" &&
      n.data.config.enabled !== false
  );
  const fallbackRescueRate = activeFallbackNode
    ? activeFallbackNode.data.config.errorThresholdPct === 10
      ? 0.9
      : activeFallbackNode.data.config.errorThresholdPct === 50
        ? 0.65
        : 0.85
    : 0;

  // 3. Flow state per node
  interface FlowPacket {
    simpleQps: number;
    complexQps: number;
    inputMalQps: number;
    outputLeakQps: number;
    weightedLatencySum: number;
    weightedTtftSum: number;
    contextCostFactor: number;
    passedLlm: boolean;
    passedOutputGuard: boolean;
    hasFallback: boolean;
  }

  const flowMap = new Map<string, FlowPacket>();
  const ensureFlow = (id: string): FlowPacket => {
    let f = flowMap.get(id);
    if (!f) {
      f = {
        simpleQps: 0,
        complexQps: 0,
        inputMalQps: 0,
        outputLeakQps: 0,
        weightedLatencySum: 0,
        weightedTtftSum: 0,
        contextCostFactor: 1.0,
        passedLlm: false,
        passedOutputGuard: false,
        hasFallback: false,
      };
      flowMap.set(id, f);
    }
    return f;
  };

  const totalIncomingQps =
    scenario.trafficProfile.baseQps * (chaos.trafficSpike ? 3 : 1);
  const malRatio = chaos.injectionWave
    ? 0.3
    : scenario.trafficProfile.maliciousRatio;
  const rawSimple = scenario.trafficProfile.simpleQueryRatio;
  const rawComplex = scenario.trafficProfile.complexQueryRatio;
  const normBase = Math.max(0.01, rawSimple + rawComplex);
  const simpleQpsStart = totalIncomingQps * (rawSimple / normBase);
  const complexQpsStart = totalIncomingQps * (rawComplex / normBase);
  const malQpsStart = totalIncomingQps * malRatio;

  const srcFlow = ensureFlow(sourceNode.id);
  srcFlow.simpleQps = simpleQpsStart;
  srcFlow.complexQps = complexQpsStart;
  srcFlow.inputMalQps = malQpsStart;

  // Global accumulators
  const nodeTelemetry: Record<string, NodeTelemetry> = { ...idleTelemetry };
  const edgeHealth: Record<string, "idle" | "healthy" | "warning" | "overloaded"> = {
    ...idleEdges,
  };

  let cachedQpsTotal = 0;
  let cachedLatSum = 0;
  let cachedTtftSum = 0;
  let cachedMalLeaked = 0;
  let cacheFalseHitPenaltyPct = 0;
  let int4QualityPenaltyPct = 0;

  let flagshipTokenUnits = 0;
  let lightweightTokenUnits = 0;
  let fallbackRescuedQps = 0;
  let complexSentToLightweight = 0;
  let complexSentToFlagship = 0;

  let peakUtilization = 0;
  let fixedMonthlyCost = 0;

  // Check if any Guardrail is explicitly configured as 'both'
  const hasBothGuardrailAnywhere = nodes.some(
    (n) =>
      activeNodes.has(n.id) &&
      n.data.type === "AI_GUARDRAILS" &&
      n.data.config.guardrailStage === "both"
  );

  nodes.forEach((n) => {
    fixedMonthlyCost += getNodeFixedCost(n);
  });

  // 4. Propagate in topological order
  for (const id of topoOrder) {
    if (!activeNodes.has(id)) continue;
    const node = nodeMap.get(id)!;
    const flow = ensureFlow(id);
    const qIn = flow.simpleQps + flow.complexQps;

    if (node.data.type === "RESPONSE_SINK") {
      const deliveredQps = qIn + cachedQpsTotal;
      nodeTelemetry[id] = {
        currentQps: Math.round(deliveredQps),
        utilization: Math.min(1, deliveredQps / Math.max(1, totalIncomingQps)),
        latencyMs: 0,
        status: deliveredQps < totalIncomingQps * 0.92 ? "warning" : "healthy",
      };
      continue;
    }

    const cap = getNodeCapacity(node, chaos);
    const util = qIn / cap;
    if (node.data.type !== "TRAFFIC_SOURCE") {
      peakUtilization = Math.max(peakUtilization, util);
    }

    const baseLat = getNodeBaseLatency(node);
    let nodeLat = baseLat;
    let status: NodeTelemetry["status"] = "healthy";

    if (node.data.type === "TRAFFIC_SOURCE") {
      status = "healthy";
    } else if (util > 1.0) {
      status = "overloaded";
      nodeLat = baseLat * (1 + Math.min(2.2, 0.4 + (util - 1.0) * 1.8));
    } else if (util > 0.8) {
      status = "warning";
      nodeLat = baseLat * (1 + 2 * (util - 0.8));
    }

    nodeTelemetry[id] = {
      currentQps: Math.round(qIn),
      utilization: Number(util.toFixed(2)),
      latencyMs: Math.round(nodeLat),
      status,
    };

    // Determine surviving vs overflow QPS
    let passRatio = 1;
    let rescuedHere = 0;
    let queuedHere = 0;
    if (node.data.type !== "TRAFFIC_SOURCE" && util > 1.0) {
      let overflow = qIn - cap;
      // Async Buffer Queue absorbs burst spikes on downstream nodes (Latency vs Availability trade-off)
      if (activeQueueNode && queueAbsorbRate > 0) {
        queuedHere = overflow * queueAbsorbRate;
        overflow -= queuedHere;
      }
      const canRescue =
        node.data.type === "FLAGSHIP_LLM" &&
        (flow.hasFallback || Boolean(activeFallbackNode));
      if (canRescue && fallbackRescueRate > 0) {
        rescuedHere = overflow * fallbackRescueRate;
        fallbackRescuedQps += rescuedHere;
        passRatio = (cap + queuedHere + rescuedHere) / Math.max(0.001, qIn);
      } else {
        passRatio = (cap + queuedHere) / Math.max(0.001, qIn);
      }
    }

    let outSimple = flow.simpleQps * passRatio;
    let outComplex = flow.complexQps * passRatio;
    let outInputMal = flow.inputMalQps * passRatio;
    let outOutputLeak = flow.outputLeakQps * passRatio;
    const outTotal = outSimple + outComplex;

    const avgInLat = qIn > 0 ? flow.weightedLatencySum / qIn : 0;
    const avgInTtft = qIn > 0 ? flow.weightedTtftSum / qIn : 0;

    const isLlm =
      node.data.type === "FLAGSHIP_LLM" ||
      node.data.type === "LIGHTWEIGHT_LLM" ||
      node.data.type === "PRIVATE_LLM";
    const addedTtft = isLlm ? nodeLat * 0.3 : nodeLat;
    const nextLat =
      avgInLat +
      nodeLat +
      (rescuedHere > 0 ? 180 : 0) +
      (queuedHere > 0 ? queueAddedLatMs : 0);
    const nextTtft = avgInTtft + addedTtft;
    let nextContextCostFactor = flow.contextCostFactor;
    let nextPassedLlm = flow.passedLlm || isLlm;
    let nextPassedOutputGuard = flow.passedOutputGuard;

    // Component-specific transformations
    if (node.data.type === "AI_GUARDRAILS") {
      const blockRate = getGuardBlockRate(node.data.config.strictness);
      const stage = node.data.config.guardrailStage ?? "input";

      // Input layer filtering
      if (stage === "input" || stage === "both" || !flow.passedLlm) {
        outInputMal = outInputMal * (1 - blockRate);
      }
      // Output layer filtering (either explicitly output/both, OR placed downstream of an LLM!)
      if (stage === "output" || stage === "both" || flow.passedLlm) {
        outOutputLeak = outOutputLeak * (1 - blockRate);
        nextPassedOutputGuard = true;
      }
    }

    if (node.data.type === "PII_VAULT") {
      const piiBlock = node.data.config.piiPolicy === "fin-med" ? 0.994 : 0.96;
      outInputMal = outInputMal * (1 - piiBlock);
      outOutputLeak = outOutputLeak * 0.4;
    }

    if (node.data.type === "CONVERSATION_MEMORY") {
      if (node.data.config.autoSummarize !== false) {
        nextContextCostFactor *= 0.82;
      } else if ((node.data.config.windowTurns ?? 10) >= 20) {
        nextContextCostFactor *= 1.12;
      }
    }

    if (node.data.type === "SEMANTIC_CACHE") {
      const hitRate = getCacheHitRate(node);
      if ((node.data.config.similarityThreshold ?? 0.9) <= 0.85) {
        cacheFalseHitPenaltyPct = Math.max(cacheFalseHitPenaltyPct, 1.5);
      }
      const hitQps = outTotal * hitRate;
      cachedQpsTotal += hitQps;
      cachedLatSum += hitQps * (avgInLat + 40);
      cachedTtftSum += hitQps * (avgInTtft + 40);
      cachedMalLeaked += outInputMal * hitRate;

      outSimple *= 1 - hitRate;
      outComplex *= 1 - hitRate;
      outInputMal *= 1 - hitRate;
    }

    if (node.data.type === "VECTOR_DB") {
      const topK = node.data.config.topK ?? 10;
      if (topK >= 20) nextContextCostFactor *= 1.14;
      else if (topK === 10) nextContextCostFactor *= 1.04;
    }

    if (node.data.type === "RERANKER") {
      const topN = node.data.config.topN ?? 5;
      const compression = topN <= 3 ? 0.78 : topN <= 5 ? 0.85 : 0.92;
      nextContextCostFactor *= compression;
    }

    if (node.data.type === "FLAGSHIP_LLM") {
      const costMult = getLlmTokenCostMultiplier(node) * nextContextCostFactor;
      flagshipTokenUnits += Math.max(0, outTotal - rescuedHere) * costMult;
      complexSentToFlagship += outComplex;

      // Output hallucination / leakage risk driven by Temperature & RAG grounding
      const temp = node.data.config.temperature ?? 0.2;
      let outputRiskRatio = 0.002 + temp * 0.012;
      if (hasHybridSearch) outputRiskRatio *= 0.6;
      if (hasReranker) outputRiskRatio *= 0.65;
      if (hasEmbedding) outputRiskRatio *= 0.85;
      outOutputLeak += outTotal * outputRiskRatio;

      // If an upstream guardrail was set to 'both' (centralized gateway proxy), apply output filter too
      if (hasBothGuardrailAnywhere) {
        const bothNode = nodes.find(
          (n) => activeNodes.has(n.id) && n.data.type === "AI_GUARDRAILS" && n.data.config.guardrailStage === "both"
        );
        const br = getGuardBlockRate(bothNode?.data.config.strictness);
        outOutputLeak *= 1 - br;
        nextPassedOutputGuard = true;
      }
    } else if (node.data.type === "LIGHTWEIGHT_LLM") {
      const costMult = getLlmTokenCostMultiplier(node) * nextContextCostFactor;
      lightweightTokenUnits += outTotal * costMult;
      complexSentToLightweight += outComplex;

      const temp = node.data.config.temperature ?? 0.2;
      let outputRiskRatio = 0.0035 + temp * 0.015;
      if (hasHybridSearch) outputRiskRatio *= 0.65;
      if (hasReranker) outputRiskRatio *= 0.7;
      outOutputLeak += outTotal * outputRiskRatio;

      if (hasBothGuardrailAnywhere) {
        const bothNode = nodes.find(
          (n) => activeNodes.has(n.id) && n.data.type === "AI_GUARDRAILS" && n.data.config.guardrailStage === "both"
        );
        const br = getGuardBlockRate(bothNode?.data.config.strictness);
        outOutputLeak *= 1 - br;
        nextPassedOutputGuard = true;
      }
    } else if (node.data.type === "PRIVATE_LLM") {
      // Self-hosted open-weights cluster: $0 per-request token fee + zero external data egress!
      complexSentToFlagship += outComplex;
      if (node.data.config.quantization === "int4") {
        int4QualityPenaltyPct = Math.max(int4QualityPenaltyPct, 2);
      }
      // Minimal internal hallucination risk only (no external PII egress)
      const temp = node.data.config.temperature ?? 0.2;
      let outputRiskRatio = 0.0008 + temp * 0.006;
      if (hasHybridSearch) outputRiskRatio *= 0.6;
      if (hasReranker) outputRiskRatio *= 0.65;
      outOutputLeak += outTotal * outputRiskRatio;

      if (hasBothGuardrailAnywhere) {
        const bothNode = nodes.find(
          (n) => activeNodes.has(n.id) && n.data.type === "AI_GUARDRAILS" && n.data.config.guardrailStage === "both"
        );
        const br = getGuardBlockRate(bothNode?.data.config.strictness);
        outOutputLeak *= 1 - br;
        nextPassedOutputGuard = true;
      }
    }

    const nextHasFallback =
      flow.hasFallback ||
      (node.data.type === "FALLBACK_BREAKER" && node.data.config.enabled !== false);

    // Route to active outgoing edges
    const activeOuts = (outEdges.get(id) ?? []).filter((e) =>
      activeNodes.has(e.target)
    );
    if (activeOuts.length === 0) continue;

    if (node.data.type === "LLM_ROUTER") {
      // Routing strategy shifts Simple/Complex split
      const strat = node.data.config.routingStrategy ?? "balanced";
      if (strat === "cost-first") {
        const shift = outComplex * 0.2;
        outComplex -= shift;
        outSimple += shift;
      } else if (strat === "quality-first") {
        const shift = outSimple * 0.2;
        outSimple -= shift;
        outComplex += shift;
      }

      const simpleEdges = activeOuts.filter(
        (e) =>
          e.sourceHandle === "simple" ||
          (!e.sourceHandle &&
            nodeMap.get(e.target)?.data.type === "LIGHTWEIGHT_LLM")
      );
      const complexEdges = activeOuts.filter(
        (e) =>
          e.sourceHandle === "complex" ||
          (!e.sourceHandle &&
            nodeMap.get(e.target)?.data.type === "FLAGSHIP_LLM")
      );

      const sTargets = simpleEdges.length > 0 ? simpleEdges : activeOuts;
      const cTargets = complexEdges.length > 0 ? complexEdges : activeOuts;

      const sShare = outSimple / sTargets.length;
      const cShare = outComplex / cTargets.length;
      const totalOut = Math.max(0.0001, outSimple + outComplex);

      for (const e of sTargets) {
        const dest = ensureFlow(e.target);
        dest.simpleQps += sShare;
        dest.inputMalQps += outInputMal * (sShare / totalOut);
        dest.outputLeakQps += outOutputLeak * (sShare / totalOut);
        dest.weightedLatencySum += sShare * nextLat;
        dest.weightedTtftSum += sShare * nextTtft;
        dest.contextCostFactor = nextContextCostFactor;
        dest.passedLlm = dest.passedLlm || nextPassedLlm;
        dest.passedOutputGuard = dest.passedOutputGuard || nextPassedOutputGuard;
        dest.hasFallback = dest.hasFallback || nextHasFallback;
        edgeHealth[e.id] = status;
      }
      for (const e of cTargets) {
        const dest = ensureFlow(e.target);
        dest.complexQps += cShare;
        dest.inputMalQps += outInputMal * (cShare / totalOut);
        dest.outputLeakQps += outOutputLeak * (cShare / totalOut);
        dest.weightedLatencySum += cShare * nextLat;
        dest.weightedTtftSum += cShare * nextTtft;
        dest.contextCostFactor = nextContextCostFactor;
        dest.passedLlm = dest.passedLlm || nextPassedLlm;
        dest.passedOutputGuard = dest.passedOutputGuard || nextPassedOutputGuard;
        dest.hasFallback = dest.hasFallback || nextHasFallback;
        edgeHealth[e.id] = status;
      }
    } else {
      const n = activeOuts.length;
      for (const e of activeOuts) {
        const dest = ensureFlow(e.target);
        const branchQ = (outSimple + outComplex) / n;
        dest.simpleQps += outSimple / n;
        dest.complexQps += outComplex / n;
        dest.inputMalQps += outInputMal / n;
        dest.outputLeakQps += outOutputLeak / n;
        dest.weightedLatencySum += branchQ * nextLat;
        dest.weightedTtftSum += branchQ * nextTtft;
        dest.contextCostFactor = nextContextCostFactor;
        dest.passedLlm = dest.passedLlm || nextPassedLlm;
        dest.passedOutputGuard = dest.passedOutputGuard || nextPassedOutputGuard;
        dest.hasFallback = dest.hasFallback || nextHasFallback;
        edgeHealth[e.id] = status;
      }
    }
  }

  // 5. Aggregate Sink Metrics
  const sinkFlow = ensureFlow(sinkNode.id);
  const sinkNonCachedQps = sinkFlow.simpleQps + sinkFlow.complexQps;
  const totalDeliveredQps = sinkNonCachedQps + cachedQpsTotal;

  const warnings: string[] = [];
  if (scenario.requiresRag && !hasVectorDb) {
    warnings.push("missing-vector-db");
  }

  // Output Guardrail advisory warning when LLM output reaches sink unprotected with noticeable output risk
  const outputLeakPct =
    totalIncomingQps > 0 ? (sinkFlow.outputLeakQps / totalIncomingQps) * 100 : 0;
  if (
    sinkFlow.passedLlm &&
    !sinkFlow.passedOutputGuard &&
    outputLeakPct > Math.max(0.08, scenario.targets.maxSecurityLeakPct * 0.5)
  ) {
    warnings.push("missing-output-guardrail");
  }

  // Anti-cheat: Complex traffic routed exclusively to Lightweight LLM without Flagship LLM
  let qualityPenaltyPct = cacheFalseHitPenaltyPct + int4QualityPenaltyPct;
  if (
    complexSentToLightweight > 0 &&
    complexSentToFlagship < complexSentToLightweight * 0.25 &&
    scenario.trafficProfile.complexQueryRatio >= 0.2
  ) {
    warnings.push("complex-on-lightweight");
    qualityPenaltyPct += Math.min(
      18,
      Math.round(scenario.trafficProfile.complexQueryRatio * 28)
    );
  }

  // Latency & TTFT
  const avgLat =
    totalDeliveredQps > 0
      ? (sinkFlow.weightedLatencySum + cachedLatSum) / totalDeliveredQps
      : 0;
  const avgTtft =
    totalDeliveredQps > 0
      ? (sinkFlow.weightedTtftSum + cachedTtftSum) / totalDeliveredQps
      : 0;

  const tailFactor =
    peakUtilization > 1.0
      ? Math.min(1.8, 1.35 + (peakUtilization - 1.0) * 0.4)
      : peakUtilization > 0.8
        ? 1.15 + (peakUtilization - 0.8) * 0.9
        : 1.15;

  const liveJitter = 1 + Math.sin(elapsedSec * 2.7) * 0.018;
  const p99LatencyMs = Math.round(avgLat * tailFactor * liveJitter);
  const ttftMs = Math.round(avgTtft * liveJitter);

  // Availability
  const rawSuccessPct =
    totalIncomingQps > 0
      ? Math.min(100, (totalDeliveredQps / totalIncomingQps) * 100)
      : 100;
  const effectiveSuccessPct = Math.max(
    0,
    Number((rawSuccessPct - qualityPenaltyPct).toFixed(1))
  );

  // Security Leak Rate (%) = Input Leak + Output Hallucination/PII Leak
  const totalMalLeaked =
    sinkFlow.inputMalQps + sinkFlow.outputLeakQps + cachedMalLeaked;
  const securityLeakRatePct =
    totalIncomingQps > 0
      ? Number(((totalMalLeaked / totalIncomingQps) * 100).toFixed(2))
      : 0;

  // Monthly Cost ($)
  const activeFactor = 0.06;
  const tokenMonthlyCost =
    (flagshipTokenUnits * 0.0012 +
      lightweightTokenUnits * 0.0001 +
      fallbackRescuedQps * 0.0002) *
    86400 *
    30 *
    activeFactor;
  const estimatedMonthlyCostUsd = Math.round(fixedMonthlyCost + tokenMonthlyCost);

  const cacheHitRatePct =
    totalIncomingQps > 0
      ? Math.round((cachedQpsTotal / totalIncomingQps) * 100)
      : 0;

  // Dual-track cumulative & chaos worst-case summary
  const prevSum = prevMetrics?.summary;
  const ticksSoFar = Math.max(1, Math.round(elapsedSec / 0.2));
  const avgP99LatencyMs = prevSum
    ? Math.round(
        (prevSum.avgP99LatencyMs * (ticksSoFar - 1) + p99LatencyMs) / ticksSoFar
      )
    : p99LatencyMs;
  const peakP99LatencyMs = prevSum
    ? Math.max(prevSum.peakP99LatencyMs, p99LatencyMs)
    : p99LatencyMs;
  const minAvailabilityPct = prevSum
    ? Math.min(prevSum.minAvailabilityPct, effectiveSuccessPct)
    : effectiveSuccessPct;
  const peakSecurityLeakPct = prevSum
    ? Math.max(prevSum.peakSecurityLeakPct, securityLeakRatePct)
    : securityLeakRatePct;
  const chaosTested =
    Boolean(prevSum?.chaosTested) ||
    chaos.trafficSpike ||
    chaos.llmRateLimit ||
    chaos.injectionWave;

  const totalRequests =
    (prevMetrics?.totalRequests ?? 0) + Math.round(totalIncomingQps * 0.2);

  return {
    topologyError: null,
    nodeTelemetry,
    edgeHealth,
    warnings,
    metrics: {
      elapsedSec: Number(elapsedSec.toFixed(1)),
      totalRequests,
      successRatePct: effectiveSuccessPct,
      p99LatencyMs,
      ttftMs,
      estimatedMonthlyCostUsd,
      cacheHitRatePct,
      securityLeakRatePct,
      activeChaos: { ...chaos },
      summary: {
        avgP99LatencyMs,
        peakP99LatencyMs,
        minAvailabilityPct,
        peakSecurityLeakPct,
        chaosTested,
        warnings,
      },
    },
  };
}

function emptyMetrics(chaos: ChaosState, elapsedSec: number): SimulationMetrics {
  return {
    elapsedSec,
    totalRequests: 0,
    successRatePct: 0,
    p99LatencyMs: 0,
    ttftMs: 0,
    estimatedMonthlyCostUsd: 0,
    cacheHitRatePct: 0,
    securityLeakRatePct: 0,
    activeChaos: { ...chaos },
  };
}
