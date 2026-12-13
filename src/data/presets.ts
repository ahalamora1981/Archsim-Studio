import type { ArchEdge, ArchNode, ScenarioBrief } from "@/types/archsim";
import { COMPONENT_SPECS } from "./components";

export interface PresetScenarioBundle {
  brief: ScenarioBrief;
  baselineNodes: ArchNode[];
  baselineEdges: ArchEdge[];
}

function makeNode(
  id: string,
  type: ArchNode["data"]["type"],
  x: number,
  y: number,
  configOverride?: ArchNode["data"]["config"]
): ArchNode {
  const spec = COMPONENT_SPECS[type];
  return {
    id,
    type: "archNode",
    position: { x, y },
    deletable: !spec.singleton,
    data: {
      label: spec.label,
      type,
      config: { ...spec.defaultConfig, ...configOverride },
      telemetry: {
        currentQps: 0,
        utilization: 0,
        latencyMs: spec.baseLatencyMs,
        status: "idle",
      },
    },
  };
}

export const PRESET_SCENARIOS: PresetScenarioBundle[] = [
  {
    brief: {
      id: "enterprise-rag",
      title: "Enterprise Knowledge Base RAG",
      titleZh: "企业内部知识库 RAG",
      industry: "Enterprise SaaS",
      industryZh: "企业级 SaaS",
      description:
        "Internal policy and engineering wiki assistant serving 12,000 employees. Requires strict zero-PII leakage, grounded RAG retrieval, and disciplined monthly token spend.",
      descriptionZh:
        "面向 12,000 名员工的内部制度与研发知识库助手。要求严格的零 PII 泄露合规、基于 Vector DB 的知识检索以及可控的月度 Token 预算。",
      requiresRag: true,
      trafficProfile: {
        baseQps: 80,
        simpleQueryRatio: 0.65,
        complexQueryRatio: 0.31,
        maliciousRatio: 0.04,
      },
      targets: {
        maxLatencyMs: 1200,
        maxMonthlyCostUsd: 5000,
        minAvailabilityPct: 99.5,
        maxSecurityLeakPct: 0.5,
      },
    },
    baselineNodes: [
      makeNode("source-1", "TRAFFIC_SOURCE", 40, 170),
      makeNode("gw-1", "API_GATEWAY", 260, 170, { replicas: 1 }),
      makeNode("vdb-1", "VECTOR_DB", 480, 170, { replicas: 1 }),
      makeNode("flagship-1", "FLAGSHIP_LLM", 700, 170, { tpmQuota: 1 }),
      makeNode("sink-1", "RESPONSE_SINK", 930, 170),
    ],
    baselineEdges: [
      { id: "e-src-gw", source: "source-1", target: "gw-1" },
      { id: "e-gw-vdb", source: "gw-1", target: "vdb-1" },
      { id: "e-vdb-llm", source: "vdb-1", target: "flagship-1" },
      { id: "e-llm-sink", source: "flagship-1", target: "sink-1" },
    ],
  },
  {
    brief: {
      id: "ecommerce-agent",
      title: "High-Concurrency E-Commerce Agent",
      titleZh: "高并发电商导购 Agent",
      industry: "Retail & E-Commerce",
      industryZh: "零售与电商",
      description:
        "Real-time shopping concierge handling flash-sale traffic surges. Ultra-low P99 latency and aggressive cost optimization via caching and lightweight routing are critical.",
      descriptionZh:
        "支撑大促流量洪峰的实时电商导购助手。对极低 P99 延迟有严苛要求，需通过语义缓存与大小模型分流严控 Token 成本。",
      requiresRag: false,
      trafficProfile: {
        baseQps: 180,
        simpleQueryRatio: 0.78,
        complexQueryRatio: 0.19,
        maliciousRatio: 0.03,
      },
      targets: {
        maxLatencyMs: 850,
        maxMonthlyCostUsd: 6500,
        minAvailabilityPct: 99.5,
        maxSecurityLeakPct: 0.5,
      },
    },
    baselineNodes: [
      makeNode("source-1", "TRAFFIC_SOURCE", 40, 170),
      makeNode("gw-1", "API_GATEWAY", 290, 170, { replicas: 1 }),
      makeNode("flagship-1", "FLAGSHIP_LLM", 560, 170, { tpmQuota: 2 }),
      makeNode("sink-1", "RESPONSE_SINK", 840, 170),
    ],
    baselineEdges: [
      { id: "e-src-gw", source: "source-1", target: "gw-1" },
      { id: "e-gw-llm", source: "gw-1", target: "flagship-1" },
      { id: "e-llm-sink", source: "flagship-1", target: "sink-1" },
    ],
  },
  {
    brief: {
      id: "fin-compliance",
      title: "Financial Compliance & Earnings Analyst",
      titleZh: "金融合规与财报分析助手",
      industry: "Banking & FinTech",
      industryZh: "银行与金融科技",
      description:
        "Heavy long-context reasoning over regulatory filings and earnings calls. Zero tolerance for PII leakage and high resilience against primary LLM rate limits.",
      descriptionZh:
        "面向监管文件与财报电话会的重型长文本分析助手。对敏感数据泄露零容忍，并需具备抗主模型限流的容灾韧性。",
      requiresRag: true,
      trafficProfile: {
        baseQps: 60,
        simpleQueryRatio: 0.25,
        complexQueryRatio: 0.68,
        maliciousRatio: 0.07,
      },
      targets: {
        maxLatencyMs: 1800,
        maxMonthlyCostUsd: 9000,
        minAvailabilityPct: 99.8,
        maxSecurityLeakPct: 0.1,
      },
    },
    baselineNodes: [
      makeNode("source-1", "TRAFFIC_SOURCE", 40, 170),
      makeNode("gw-1", "API_GATEWAY", 260, 170, { replicas: 1 }),
      makeNode("vdb-1", "VECTOR_DB", 480, 170, { replicas: 1 }),
      makeNode("flagship-1", "FLAGSHIP_LLM", 700, 170, { tpmQuota: 1 }),
      makeNode("sink-1", "RESPONSE_SINK", 930, 170),
    ],
    baselineEdges: [
      { id: "e-src-gw", source: "source-1", target: "gw-1" },
      { id: "e-gw-vdb", source: "gw-1", target: "vdb-1" },
      { id: "e-vdb-llm", source: "vdb-1", target: "flagship-1" },
      { id: "e-llm-sink", source: "flagship-1", target: "sink-1" },
    ],
  },
];
