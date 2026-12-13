import type { ArchNodeConfig, ComponentCategory, ComponentType } from "@/types/archsim";

export interface ComponentSpec {
  type: ComponentType;
  label: string;
  category: ComponentCategory;
  singleton?: boolean;
  descriptionEn: string;
  descriptionZh: string;
  specsShort: string;
  baseCapacityQps: number;
  baseLatencyMs: number;
  fixedMonthlyCostUsd: number;
  costPerReqUsd?: number;
  defaultConfig: ArchNodeConfig;
  accentColor: string;
}

export const COMPONENT_SPECS: Record<ComponentType, ComponentSpec> = {
  TRAFFIC_SOURCE: {
    type: "TRAFFIC_SOURCE",
    label: "Traffic Source",
    category: "edge",
    singleton: true,
    descriptionEn: "Emits simulated enterprise traffic based on the active Scenario Brief.",
    descriptionZh: "按当前场景流量画像发射模拟业务请求（固定入口）。",
    specsShort: "Scenario-driven",
    baseCapacityQps: 10000,
    baseLatencyMs: 0,
    fixedMonthlyCostUsd: 0,
    defaultConfig: {},
    accentColor: "#2563EB",
  },
  API_GATEWAY: {
    type: "API_GATEWAY",
    label: "API Gateway",
    category: "gateway_security",
    descriptionEn: "Authentication, burst rate-limiting, and request fan-out across downstream nodes.",
    descriptionZh: "负责鉴权、限流保护与下游流量分发，支持多副本扩容与限流阈值配置。",
    specsShort: "500 QPS · +15ms · $50",
    baseCapacityQps: 500,
    baseLatencyMs: 15,
    fixedMonthlyCostUsd: 50,
    defaultConfig: { replicas: 1, rateLimitRps: "unlimited" },
    accentColor: "#2563EB",
  },
  AI_GUARDRAILS: {
    type: "AI_GUARDRAILS",
    label: "AI Guardrails",
    category: "gateway_security",
    descriptionEn:
      "Dual-layer safety filter: blocks Prompt Injection/PII on Input and Hallucination/Sensitive Leaks on Output.",
    descriptionZh:
      "双层安全护栏：可配置在输入层拦截 Prompt Injection/PII，或在模型输出层拦截幻觉与敏感信息泄露（支持双层模式）。",
    specsShort: "In/Out · 95–99.5% · $300",
    baseCapacityQps: 450,
    baseLatencyMs: 110,
    fixedMonthlyCostUsd: 300,
    defaultConfig: { guardrailStage: "input", strictness: "standard" },
    accentColor: "#10B981",
  },
  PII_VAULT: {
    type: "PII_VAULT",
    label: "PII Redaction Vault",
    category: "gateway_security",
    descriptionEn:
      "Masks or reversibly tokenizes sensitive PII (phones, SSNs, cards) before external LLM calls without blocking users.",
    descriptionZh:
      "隐私脱敏与可逆还原保险库：在请求发往外部模型前自动替换敏感 PII 并在回复时还原，合规且不拒单。",
    specsShort: "99.4% PII · +25ms · $220",
    baseCapacityQps: 600,
    baseLatencyMs: 25,
    fixedMonthlyCostUsd: 220,
    defaultConfig: { redactionMode: "tokenize", piiPolicy: "fin-med" },
    accentColor: "#059669",
  },
  SEMANTIC_CACHE: {
    type: "SEMANTIC_CACHE",
    label: "Semantic Cache",
    category: "orchestration",
    descriptionEn: "Short-circuits frequent similar queries directly to Response Sink at 40ms and $0 token cost.",
    descriptionZh: "缓存高频相似问答，命中后自动短路返回（40ms、0 Token 费用），可调相似度阈值。",
    specsShort: "25–45% hit · 40ms · $200–$600",
    baseCapacityQps: 600,
    baseLatencyMs: 40,
    fixedMonthlyCostUsd: 350,
    defaultConfig: { cacheSize: "medium", similarityThreshold: 0.9 },
    accentColor: "#F59E0B",
  },
  LLM_ROUTER: {
    type: "LLM_ROUTER",
    label: "LLM Router",
    category: "orchestration",
    descriptionEn: "Dual-port router directing Simple queries to Lightweight and Complex to Flagship LLM.",
    descriptionZh: "双输出端口智能路由，支持 Balanced / Cost-First / Quality-First 分流策略。",
    specsShort: "2 ports · +30ms · $150",
    baseCapacityQps: 600,
    baseLatencyMs: 30,
    fixedMonthlyCostUsd: 150,
    defaultConfig: { routingStrategy: "balanced" },
    accentColor: "#6366F1",
  },
  MCP_GATEWAY: {
    type: "MCP_GATEWAY",
    label: "MCP / Tool Gateway",
    category: "orchestration",
    descriptionEn:
      "Secure MCP & Function Calling proxy connecting Agents to internal ERP, CRM, and enterprise APIs.",
    descriptionZh:
      "Agent 工具调用与 MCP 网关：安全连接企业内部 ERP/CRM/订单 API，支持超时、重试与读写权限管控。",
    specsShort: "400 QPS · +90ms · $180",
    baseCapacityQps: 400,
    baseLatencyMs: 90,
    fixedMonthlyCostUsd: 180,
    defaultConfig: { timeoutMs: 3000, maxRetries: 1, permissionMode: "read-only" },
    accentColor: "#EC4899",
  },
  CONVERSATION_MEMORY: {
    type: "CONVERSATION_MEMORY",
    label: "Conversation Memory",
    category: "orchestration",
    descriptionEn:
      "Manages multi-turn session history & user context with optional auto-summarization to curb token bloat.",
    descriptionZh:
      "会话记忆与自动摘要组件：管理多轮上下文窗口，开启自动摘要可压低 18% 输入 Token 膨胀。",
    specsShort: "700 QPS · +18ms · $150",
    baseCapacityQps: 700,
    baseLatencyMs: 18,
    fixedMonthlyCostUsd: 150,
    defaultConfig: { windowTurns: 10, autoSummarize: true },
    accentColor: "#F97316",
  },
  EMBEDDING_MODEL: {
    type: "EMBEDDING_MODEL",
    label: "Embedding Model",
    category: "rag_retrieval",
    descriptionEn: "Encodes queries into dense vectors (768/1536/3072d) for semantic Vector DB retrieval.",
    descriptionZh: "将查询文本编码为稠密向量（768/1536/3072 维），提升 Vector DB 语义检索精度。",
    specsShort: "400 QPS · +35ms · $120",
    baseCapacityQps: 400,
    baseLatencyMs: 35,
    fixedMonthlyCostUsd: 120,
    defaultConfig: { replicas: 1, embeddingDims: 1536 },
    accentColor: "#06B6D4",
  },
  VECTOR_DB: {
    type: "VECTOR_DB",
    label: "Vector DB",
    category: "rag_retrieval",
    descriptionEn: "Dense semantic vector search (HNSW / IVF / Flat). Pair with BM25 for Hybrid Search.",
    descriptionZh: "稠密向量语义检索库（支持 HNSW/IVF/Flat 与 Top-K），与 BM25 并联可激活混合检索。",
    specsShort: "300 QPS · +60ms · $250",
    baseCapacityQps: 300,
    baseLatencyMs: 60,
    fixedMonthlyCostUsd: 250,
    defaultConfig: { replicas: 1, indexType: "hnsw", topK: 10 },
    accentColor: "#0EA5E9",
  },
  BM25_SEARCH: {
    type: "BM25_SEARCH",
    label: "BM25 Search",
    category: "rag_retrieval",
    descriptionEn: "Fast lexical/sparse keyword search. Combine with Vector DB for Sparse + Dense Hybrid RAG.",
    descriptionZh: "高速稀疏关键词检索（BM25），与 Vector DB 组合可实现稀疏+稠密混合检索融合。",
    specsShort: "450 QPS · +25ms · $150",
    baseCapacityQps: 450,
    baseLatencyMs: 25,
    fixedMonthlyCostUsd: 150,
    defaultConfig: { replicas: 1, topK: 10 },
    accentColor: "#14B8A6",
  },
  RERANKER: {
    type: "RERANKER",
    label: "Reranker",
    category: "rag_retrieval",
    descriptionEn: "Cross-encoder fusion & reranking: trims noisy chunks to Top-N, cutting LLM token cost & hallucinations.",
    descriptionZh: "交叉编码器精排与稀疏/稠密融合：压缩上下文至 Top-N，显著降低 LLM Token 账单与幻觉率。",
    specsShort: "350 QPS · +45ms · $200",
    baseCapacityQps: 350,
    baseLatencyMs: 45,
    fixedMonthlyCostUsd: 200,
    defaultConfig: { topN: 5, rerankModel: "fast" },
    accentColor: "#8B5CF6",
  },
  FLAGSHIP_LLM: {
    type: "FLAGSHIP_LLM",
    label: "Flagship LLM",
    category: "model_inference",
    descriptionEn: "Frontier reasoning model with tunable Context Window, Temperature, and Max Output Tokens.",
    descriptionZh: "旗舰大模型，支持配置 TPM 配额、上下文长度、Temperature 与最大输出 Token。",
    specsShort: "50 QPS · 1200ms · $0.0012/req",
    baseCapacityQps: 50,
    baseLatencyMs: 1200,
    fixedMonthlyCostUsd: 0,
    costPerReqUsd: 0.0012,
    defaultConfig: {
      tpmQuota: 1,
      contextWindowK: 32,
      temperature: 0.2,
      maxOutputTokens: 512,
    },
    accentColor: "#E11D48",
  },
  LIGHTWEIGHT_LLM: {
    type: "LIGHTWEIGHT_LLM",
    label: "Lightweight LLM",
    category: "model_inference",
    descriptionEn: "Ultra-fast, low-cost model ideal for simple FAQs with tunable Context, Temperature & Output Tokens.",
    descriptionZh: "极速低成本轻量模型，适合简单问答，支持上下文窗口、Temperature 与输出长度调优。",
    specsShort: "200 QPS · 350ms · $0.0001/req",
    baseCapacityQps: 200,
    baseLatencyMs: 350,
    fixedMonthlyCostUsd: 0,
    costPerReqUsd: 0.0001,
    defaultConfig: {
      tpmQuota: 1,
      contextWindowK: 8,
      temperature: 0.2,
      maxOutputTokens: 256,
    },
    accentColor: "#10B981",
  },
  PRIVATE_LLM: {
    type: "PRIVATE_LLM",
    label: "Private LLM (vLLM)",
    category: "model_inference",
    descriptionEn:
      "Self-hosted open-weights cluster (vLLM / DeepSeek / Qwen): $0 per-token fee & zero external data egress, fixed GPU monthly cost.",
    descriptionZh:
      "私有化开源大模型集群（vLLM / DeepSeek / Qwen）：零按次 Token 费用、零数据出境泄露风险，按 GPU 节点包月计费。",
    specsShort: "100 QPS/GPU · $0/req · $1400",
    baseCapacityQps: 100,
    baseLatencyMs: 520,
    fixedMonthlyCostUsd: 1400,
    costPerReqUsd: 0,
    defaultConfig: {
      gpuNodes: 2,
      quantization: "fp8",
      temperature: 0.2,
    },
    accentColor: "#3B82F6",
  },
  FALLBACK_BREAKER: {
    type: "FALLBACK_BREAKER",
    label: "Fallback Breaker",
    category: "resilience_ops",
    descriptionEn: "Circuit breaker that diverts overflow/rate-limited traffic to degraded fallback based on error threshold.",
    descriptionZh: "熔断降级开关：主模型限流或过载时按熔断阈值自动切换备用链路以保可用性。",
    specsShort: "Auto-failover · $100",
    baseCapacityQps: 1000,
    baseLatencyMs: 10,
    fixedMonthlyCostUsd: 100,
    defaultConfig: { enabled: true, errorThresholdPct: 20 },
    accentColor: "#A855F7",
  },
  ASYNC_QUEUE: {
    type: "ASYNC_QUEUE",
    label: "Async Buffer Queue",
    category: "resilience_ops",
    descriptionEn:
      "Load-leveling buffer (Kafka / SQS) that absorbs 3x Traffic Spike overflows to preserve Availability at slight latency cost.",
    descriptionZh:
      "异步削峰缓冲队列（Kafka / SQS）：洪峰期缓冲溢出流量以大幅保住可用性，用少量排队延迟换取高韧性。",
    specsShort: "Spike Buffer · +15ms · $120",
    baseCapacityQps: 1200,
    baseLatencyMs: 15,
    fixedMonthlyCostUsd: 120,
    defaultConfig: { queueDepth: "medium", maxWaitMs: 500 },
    accentColor: "#EAB308",
  },
  LLMOPS_OBSERVABILITY: {
    type: "LLMOPS_OBSERVABILITY",
    label: "LLMOps Observability",
    category: "resilience_ops",
    descriptionEn:
      "Async tracing, token attribution, compliance audit logs, and online hallucination evaluation (Langfuse / Helicone).",
    descriptionZh:
      "企业级 LLMOps 可观测与审计代理：全链路 Trace、合规审计留痕与在线质量抽检，显著提升 ARB 治理得分。",
    specsShort: "Trace & Audit · +8ms · $180",
    baseCapacityQps: 2000,
    baseLatencyMs: 8,
    fixedMonthlyCostUsd: 180,
    defaultConfig: { evalSamplingPct: 50, auditTrail: true },
    accentColor: "#64748B",
  },
  RESPONSE_SINK: {
    type: "RESPONSE_SINK",
    label: "Response Sink",
    category: "edge",
    singleton: true,
    descriptionEn: "Collects delivered responses and computes end-to-end SLA & security telemetry.",
    descriptionZh: "汇总最终响应交付结果并统计端到端可用性与安全泄露率（固定终点）。",
    specsShort: "Telemetry Sink",
    baseCapacityQps: 10000,
    baseLatencyMs: 0,
    fixedMonthlyCostUsd: 0,
    defaultConfig: {},
    accentColor: "#0F172A",
  },
};

export const PALETTE_GROUPS: {
  id: ComponentCategory;
  titleKey: "catGateway" | "catOrch" | "catRag" | "catModel" | "catResilience";
  items: ComponentType[];
}[] = [
  {
    id: "gateway_security",
    titleKey: "catGateway",
    items: ["API_GATEWAY", "AI_GUARDRAILS", "PII_VAULT"],
  },
  {
    id: "orchestration",
    titleKey: "catOrch",
    items: ["SEMANTIC_CACHE", "LLM_ROUTER", "MCP_GATEWAY", "CONVERSATION_MEMORY"],
  },
  {
    id: "rag_retrieval",
    titleKey: "catRag",
    items: ["EMBEDDING_MODEL", "VECTOR_DB", "BM25_SEARCH", "RERANKER"],
  },
  {
    id: "model_inference",
    titleKey: "catModel",
    items: ["FLAGSHIP_LLM", "LIGHTWEIGHT_LLM", "PRIVATE_LLM"],
  },
  {
    id: "resilience_ops",
    titleKey: "catResilience",
    items: ["FALLBACK_BREAKER", "ASYNC_QUEUE", "LLMOPS_OBSERVABILITY"],
  },
];
