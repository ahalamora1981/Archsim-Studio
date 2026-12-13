import type { Edge, Node } from "@xyflow/react";

export type Locale = "en" | "zh";
export type ThemeMode = "light" | "dark";
export type RightTab = "brief" | "inspector" | "arb";

export interface ScenarioBrief {
  id: string;
  title: string;
  titleZh?: string;
  industry: string;
  industryZh?: string;
  description: string;
  descriptionZh?: string;
  requiresRag: boolean;
  trafficProfile: {
    baseQps: number;
    simpleQueryRatio: number; // 0 - 1
    complexQueryRatio: number; // 0 - 1
    maliciousRatio: number; // 0 - 1
  };
  targets: {
    maxLatencyMs: number;
    maxMonthlyCostUsd: number;
    minAvailabilityPct: number; // e.g., 99.5
    maxSecurityLeakPct: number; // e.g., 0.5
  };
}

export type ComponentType =
  | "TRAFFIC_SOURCE"
  | "API_GATEWAY"
  | "AI_GUARDRAILS"
  | "PII_VAULT"
  | "SEMANTIC_CACHE"
  | "LLM_ROUTER"
  | "MCP_GATEWAY"
  | "CONVERSATION_MEMORY"
  | "EMBEDDING_MODEL"
  | "VECTOR_DB"
  | "BM25_SEARCH"
  | "RERANKER"
  | "FLAGSHIP_LLM"
  | "LIGHTWEIGHT_LLM"
  | "PRIVATE_LLM"
  | "FALLBACK_BREAKER"
  | "ASYNC_QUEUE"
  | "LLMOPS_OBSERVABILITY"
  | "RESPONSE_SINK";

export type ComponentCategory =
  | "edge"
  | "gateway_security"
  | "orchestration"
  | "rag_retrieval"
  | "model_inference"
  | "resilience_ops";

export interface ArchNodeConfig {
  // Scaling
  replicas?: number; // 1 - 10
  tpmQuota?: number; // 1 - 5
  gpuNodes?: number; // 1 - 8 (Private LLM)
  // API Gateway
  rateLimitRps?: "unlimited" | "150" | "300" | "600";
  // AI Guardrails (Input / Output / Both)
  guardrailStage?: "input" | "output" | "both";
  strictness?: "standard" | "strict";
  // PII Redaction Vault
  redactionMode?: "mask" | "tokenize";
  piiPolicy?: "standard" | "fin-med";
  // Semantic Cache
  cacheSize?: "small" | "medium" | "large";
  similarityThreshold?: number; // 0.85 | 0.90 | 0.95
  // LLM Router
  routingStrategy?: "balanced" | "cost-first" | "quality-first";
  // MCP / Tool Gateway
  timeoutMs?: 1000 | 3000 | 5000;
  maxRetries?: 0 | 1 | 3;
  permissionMode?: "read-only" | "read-write-approval";
  // Conversation Memory
  windowTurns?: 5 | 10 | 20;
  autoSummarize?: boolean;
  // Embedding Model
  embeddingDims?: 768 | 1536 | 3072;
  // Vector DB & BM25
  indexType?: "hnsw" | "ivf" | "flat";
  topK?: 5 | 10 | 20;
  // Reranker
  topN?: 3 | 5 | 10;
  rerankModel?: "fast" | "accurate";
  // LLMs & Private LLM
  contextWindowK?: 8 | 32 | 128;
  temperature?: number; // 0.0 - 1.0
  maxOutputTokens?: 256 | 512 | 1024 | 2048;
  quantization?: "fp16" | "fp8" | "int4";
  // Fallback Breaker
  enabled?: boolean;
  errorThresholdPct?: 10 | 20 | 50;
  // Async Buffer Queue
  queueDepth?: "small" | "medium" | "large";
  maxWaitMs?: 200 | 500 | 1000;
  // LLMOps Observability
  evalSamplingPct?: 10 | 50 | 100;
  auditTrail?: boolean;
}

export interface NodeTelemetry {
  currentQps: number;
  utilization: number; // 0 - 1.5+ (>1 overloaded)
  latencyMs: number;
  status: "idle" | "healthy" | "warning" | "overloaded";
}

export interface ArchNodeData extends Record<string, unknown> {
  label: string;
  type: ComponentType;
  config: ArchNodeConfig;
  telemetry?: NodeTelemetry;
}

export type ArchNode = Node<ArchNodeData>;
export type ArchEdge = Edge;

export interface ChaosState {
  trafficSpike: boolean;
  llmRateLimit: boolean;
  injectionWave: boolean;
}

export interface SimulationMetrics {
  elapsedSec: number;
  totalRequests: number;
  successRatePct: number;
  p99LatencyMs: number;
  ttftMs: number;
  estimatedMonthlyCostUsd: number;
  cacheHitRatePct: number;
  securityLeakRatePct: number;
  summary?: {
    avgP99LatencyMs: number;
    peakP99LatencyMs: number;
    minAvailabilityPct: number;
    peakSecurityLeakPct: number;
    chaosTested: boolean;
    warnings: string[];
  };
  activeChaos: ChaosState;
}

export interface ARBReport {
  overallScore: number;
  grade: "S" | "A" | "B" | "C";
  dimensions: {
    performance: number;
    costEfficiency: number;
    resilience: number;
    security: number;
  };
  executiveReviews: {
    cfo: string;
    ciso: string;
    chiefArchitect: string;
  };
  keyTakeaways: string[];
  source: "live-ai" | "fallback";
}

export interface ArchSnapshot {
  id: string;
  name: string;
  createdAt: string;
  scenarioId: string;
  nodes: ArchNode[];
  edges: ArchEdge[];
  metrics: SimulationMetrics;
  overallScore?: number;
}
