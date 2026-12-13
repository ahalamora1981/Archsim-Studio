import { COMPONENT_SPECS } from "@/data/components";
import type { ArchEdge, ArchNode, ComponentType, RightTab } from "@/types/archsim";

export type TourTargetId =
  | "right-panel"
  | "btn-run"
  | "btn-snapshot"
  | "btn-hint"
  | "left-palette"
  | "canvas-area"
  | "chaos-bar"
  | "tab-arb";

export interface TutorialStep {
  id: string;
  target: TourTargetId;
  preferredTab?: RightTab;
  titleEn: string;
  titleZh: string;
  bodyEn: string;
  bodyZh: string;
  actionHintEn: string;
  actionHintZh: string;
  canAutoApplyTopology?: boolean;
}

export interface ScenarioTutorial {
  scenarioId: string;
  nameEn: string;
  nameZh: string;
  badgeEn: string;
  badgeZh: string;
  summaryEn: string;
  summaryZh: string;
  steps: TutorialStep[];
  optimizedNodes: ArchNode[];
  optimizedEdges: ArchEdge[];
}

function mkNode(
  id: string,
  type: ComponentType,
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

export const SCENARIO_TUTORIALS: ScenarioTutorial[] = [
  // =========================================================================
  // 1. Enterprise Knowledge Base RAG
  // =========================================================================
  {
    scenarioId: "enterprise-rag",
    nameEn: "Enterprise Knowledge Base RAG",
    nameZh: "企业内部知识库 RAG 实战教程",
    badgeEn: "7 Steps · Cost + PII + RAG",
    badgeZh: "7 步 · 降本 + 零泄露 + RAG",
    summaryEn:
      "Turn an over-budget, PII-leaking RAG baseline into a compliant Grade-S architecture using Guardrails, Semantic Cache, and Dual-Port LLM Routing.",
    summaryZh:
      "从预算爆表、存在 PII 泄露的 v0 初始架构出发，通过安全护栏、语义缓存与大小模型路由，一步步优化为 S 级合规方案。",
    steps: [
      {
        id: "rag-1",
        target: "right-panel",
        preferredTab: "brief",
        titleEn: "Step 1 · Review the Scenario Brief & Redlines",
        titleZh: "第 1 步 · 审阅需求单与验收红线",
        bodyEn:
          "This RAG workload serves 80 QPS (65% simple FAQs, 31% complex queries, 4% PII/attacks). Notice the 4 hard redlines: P99 ≤ 1,200ms, Cost ≤ $5,000/mo, Availability ≥ 99.5%, and Security Leak ≤ 0.5% — plus Vector DB is mandatory.",
        bodyZh:
          "该 RAG 场景基准流量为 80 QPS（65% 简单问答、31% 复杂检索、4% PII/攻击）。右侧列出了 4 项硬性红线：P99 ≤ 1,200ms、月度成本 ≤ $5,000、可用性 ≥ 99.5%、安全泄露 ≤ 0.5%，且必须保留 Vector DB。",
        actionHintEn: "Inspect the 4 KPI targets in the Brief panel, then click Next.",
        actionHintZh: "浏览右侧 Brief 面板中的 4 项 KPI 红线后，点击「下一步」。",
      },
      {
        id: "rag-2",
        target: "btn-run",
        titleEn: "Step 2 · Run Baseline v0 Simulation",
        titleZh: "第 2 步 · 运行 v0 初始架构仿真",
        bodyEn:
          "Click Run Simulation to stress-test the default v0 topology. You'll immediately see Flagship LLM turn red (160% overloaded), Monthly Cost spike past $14,000/mo, and Security Leak fail at 4.0%.",
        bodyZh:
          "点击「运行仿真」对默认 v0 架构进行压测。你会立刻看到 Flagship LLM 变红过载（160% 负载）、月度账单飙升至 $14,000+，且安全泄露率高达 4.0% 触犯红线。",
        actionHintEn: "Click Run Simulation above, watch telemetry for 2–3 seconds, then click Next.",
        actionHintZh: "点击高亮的「运行仿真」按钮观察 2–3 秒，再点击「下一步」。",
      },
      {
        id: "rag-3",
        target: "btn-snapshot",
        titleEn: "Step 3 · Save Baseline Snapshot (v1)",
        titleZh: "第 3 步 · 保存初始版本快照 (v1)",
        bodyEn:
          "Always capture a v1 snapshot of your baseline before making changes. Later, this lets you show executives an objective v1 → v2 cost and latency reduction diff.",
        bodyZh:
          "在动手改造架构前，先保存一份 v1 快照。稍后完成优化后，我们可以直接向客户展示客观的 v1 → v2 成本降幅与延迟提升。",
        actionHintEn: "Click Snapshot to save v1, then click Next.",
        actionHintZh: "点击高亮的「保存快照」存为 v1，然后点击「下一步」。",
      },
      {
        id: "rag-4",
        target: "btn-hint",
        titleEn: "Step 4 · Consult the AI Architect (Optional)",
        titleZh: "第 4 步 · 求助 AI 架构师提示",
        bodyEn:
          "Each scenario includes 3 AI Architect Hints. Clicking Hints sends your live topology and bottlenecks to the LLM for one surgical, actionable recommendation.",
        bodyZh:
          "每个场景内置 3 次 AI 架构师提示额度。点击后，AI 会读取你的当前拓扑与瓶颈指标，给出一条精准的架构优化方向。",
        actionHintEn: "Try clicking Hints (3/3) to see a live diagnosis, or proceed to Next.",
        actionHintZh: "可以点击高亮的「提示 (3/3)」体验 AI 诊断，或直接进入下一步。",
      },
      {
        id: "rag-5",
        target: "left-palette",
        titleEn: "Step 5 · Architect the Optimized RAG Pipeline",
        titleZh: "第 5 步 · 搭建优化后的企业级 RAG 链路",
        bodyEn:
          "To pass every KPI: add AI Guardrails (Strict, 99.5% block), Semantic Cache (Large, 45% hit), LLM Router (Simple → Lightweight LLM, Complex → Flagship LLM), keep Vector DB, and add Fallback Breaker. You can drag & wire them manually — or click 'Apply Optimal Topology' below to see it assembled instantly!",
        bodyZh:
          "要让全部 KPI 转绿：串联 AI Guardrails (Strict)、Semantic Cache (Large)、Vector DB 与 LLM Router（Simple 端口连 Lightweight LLM、Complex 端口连 Flagship LLM），并加上 Fallback Breaker。你可以手动从左侧拖拽连线，也可以直接点击下方「一键装配参考架构」体验！",
        actionHintEn: "Drag components from the left palette or click 'Apply Optimal Topology', then re-run Simulation.",
        actionHintZh: "手动从左侧拖拽连线，或点击下方「一键装配参考架构」，然后重新运行仿真。",
        canAutoApplyTopology: true,
      },
      {
        id: "rag-6",
        target: "chaos-bar",
        titleEn: "Step 6 · Run Chaos Drills & Save v2 Snapshot",
        titleZh: "第 6 步 · 注入混沌故障演练并保存 v2",
        bodyEn:
          "While the optimized architecture is simulating, toggle Injection Wave and 3x Traffic Spike in the Chaos bar to verify zero PII breach and high availability under pressure. Then click Snapshot to save v2!",
        bodyZh:
          "在仿真运行状态下，点击底部的「安全攻击波」或「3倍流量洪峰」验证系统韧性；确认全部指标稳健后，再次点击顶部「保存快照」存为 v2。",
        actionHintEn: "Toggle a Chaos switch, click Snapshot to save v2, then click Next.",
        actionHintZh: "尝试切换底部 Chaos 开关，并点击顶部保存 v2 快照，再点击「下一步」。",
      },
      {
        id: "rag-7",
        target: "tab-arb",
        preferredTab: "arb",
        titleEn: "Step 7 · Generate ARB Report, Diff & Export ADR",
        titleZh: "第 7 步 · 生成 ARB 评审报告并导出 ADR",
        bodyEn:
          "In the ARB & Diff tab, click 'Generate ARB Report' to get your Grade S/A radar chart and CFO / CISO / Chief Architect reviews. Scroll down to view your v1 → v2 Diff and export the Markdown ADR!",
        bodyZh:
          "在右侧「评审与对比」面板点击「生成 ARB 评审报告」，查看 S/A 级四维雷达图与三位高管点评；下方可直观对比 v1 → v2 收益，并一键导出 Markdown 格式 ADR 文档！",
        actionHintEn: "Click Generate ARB Report & Export ADR (.md) to complete this walkthrough!",
        actionHintZh: "点击「生成 ARB 评审报告」与「导出 ADR (.md)」，完成全部演练！",
      },
    ],
    optimizedNodes: [
      mkNode("source-1", "TRAFFIC_SOURCE", 20, 190),
      mkNode("gw-1", "API_GATEWAY", 220, 190, { replicas: 2 }),
      mkNode("guard-in", "AI_GUARDRAILS", 420, 100, { guardrailStage: "input", strictness: "strict" }),
      mkNode("cache-1", "SEMANTIC_CACHE", 420, 280, { cacheSize: "large", similarityThreshold: 0.9 }),
      mkNode("emb-1", "EMBEDDING_MODEL", 630, 110, { replicas: 1, embeddingDims: 1536 }),
      mkNode("vdb-1", "VECTOR_DB", 840, 110, { replicas: 2, indexType: "hnsw", topK: 10 }),
      mkNode("bm25-1", "BM25_SEARCH", 840, 275, { replicas: 1, topK: 10 }),
      mkNode("rerank-1", "RERANKER", 1050, 190, { topN: 5, rerankModel: "fast" }),
      mkNode("router-1", "LLM_ROUTER", 1260, 190, { routingStrategy: "balanced" }),
      mkNode("lite-1", "LIGHTWEIGHT_LLM", 1480, 90, { tpmQuota: 2, temperature: 0.1, maxOutputTokens: 256 }),
      mkNode("fb-1", "FALLBACK_BREAKER", 1480, 280, { enabled: true, errorThresholdPct: 10 }),
      mkNode("flagship-1", "FLAGSHIP_LLM", 1690, 280, { tpmQuota: 2, contextWindowK: 32, temperature: 0.1, maxOutputTokens: 512 }),
      mkNode("guard-out", "AI_GUARDRAILS", 1900, 190, { guardrailStage: "output", strictness: "strict" }),
      mkNode("sink-1", "RESPONSE_SINK", 2110, 190),
    ],
    optimizedEdges: [
      { id: "opt-rag-1", source: "source-1", target: "gw-1" },
      { id: "opt-rag-2", source: "gw-1", target: "guard-in" },
      { id: "opt-rag-3", source: "guard-in", target: "cache-1" },
      { id: "opt-rag-4", source: "cache-1", target: "emb-1" },
      { id: "opt-rag-5", source: "cache-1", target: "bm25-1" },
      { id: "opt-rag-6", source: "emb-1", target: "vdb-1" },
      { id: "opt-rag-7", source: "vdb-1", target: "rerank-1" },
      { id: "opt-rag-8", source: "bm25-1", target: "rerank-1" },
      { id: "opt-rag-9", source: "rerank-1", target: "router-1" },
      { id: "opt-rag-10", source: "router-1", sourceHandle: "simple", target: "lite-1" },
      { id: "opt-rag-11", source: "router-1", sourceHandle: "complex", target: "fb-1" },
      { id: "opt-rag-12", source: "fb-1", target: "flagship-1" },
      { id: "opt-rag-13", source: "lite-1", target: "guard-out" },
      { id: "opt-rag-14", source: "flagship-1", target: "guard-out" },
      { id: "opt-rag-15", source: "guard-out", target: "sink-1" },
    ],
  },

  // =========================================================================
  // 2. High-Concurrency E-Commerce Agent
  // =========================================================================
  {
    scenarioId: "ecommerce-agent",
    nameEn: "High-Concurrency E-Commerce Agent",
    nameZh: "高并发电商导购 Agent 实战教程",
    badgeEn: "7 Steps · 180 QPS + <850ms P99",
    badgeZh: "7 步 · 180 QPS + 极低延迟",
    summaryEn:
      "Master flash-sale concurrency (180 QPS) and ultra-low P99 latency (≤850ms) by offloading 78% simple shopping queries via Semantic Cache and Lightweight LLM.",
    summaryZh:
      "应对 180 QPS 大促并发与 ≤850ms 极低延迟挑战，利用大规格语义缓存与轻量模型分流 78% 简单导购问答。",
    steps: [
      {
        id: "ecom-1",
        target: "right-panel",
        preferredTab: "brief",
        titleEn: "Step 1 · Understand the Flash-Sale Traffic Profile",
        titleZh: "第 1 步 · 分析电商大促流量画像",
        bodyEn:
          "This shopping concierge handles 180 QPS — 78% are simple product/shipping FAQs! The latency bar is tight (P99 ≤ 850ms) and monthly budget is capped at $6,500.",
        bodyZh:
          "电商导购基准并发高达 180 QPS，其中 78% 是简单商品/物流咨询！延迟红线极严（P99 ≤ 850ms），月度预算上限 $6,500。",
        actionHintEn: "Review the 78% Simple query bar in Brief, then click Next.",
        actionHintZh: "查看右侧流量画像中高达 78% 的简单请求占比，点击「下一步」。",
      },
      {
        id: "ecom-2",
        target: "btn-run",
        titleEn: "Step 2 · Run Baseline v0 to See Latency & Cost Spike",
        titleZh: "第 2 步 · 运行 v0 暴露延迟与成本崩溃",
        bodyEn:
          "Click Run Simulation on v0. Sending 180 QPS straight to Flagship LLM saturates the model (180% load), pushes P99 past 2,500ms, and explodes monthly cost above $15,000.",
        bodyZh:
          "点击「运行仿真」。180 QPS 直接涌向 Flagship LLM 会瞬间打满配额（180% 负载），P99 飙破 2,500ms 且月度成本爆表。",
        actionHintEn: "Click Run Simulation, observe the red alerts, then click Next.",
        actionHintZh: "点击高亮的「运行仿真」观察红灯告警，然后点击「下一步」。",
      },
      {
        id: "ecom-3",
        target: "btn-snapshot",
        titleEn: "Step 3 · Save v1 Snapshot",
        titleZh: "第 3 步 · 保存 v1 基线快照",
        bodyEn:
          "Capture v1 now so we can quantify the exact latency and cost improvement after introducing Semantic Cache and Dual-Port LLM Routing.",
        bodyZh:
          "先保存 v1 基线快照，用于稍后量化语义缓存与大小模型路由带来的巨大收益。",
        actionHintEn: "Click Snapshot to record v1, then click Next.",
        actionHintZh: "点击「保存快照」存为 v1，再点击「下一步」。",
      },
      {
        id: "ecom-4",
        target: "left-palette",
        titleEn: "Step 4 · Offload 78% Traffic with Cache + Router + Lightweight LLM",
        titleZh: "第 4 步 · 缓存 + 路由 + 轻量模型分流 78% 流量",
        bodyEn:
          "Scale API Gateway to 2x replicas, add AI Guardrails (Strict), Semantic Cache (Large, 45% short-circuit at 40ms!), and LLM Router sending Simple queries to Lightweight LLM (2x TPM) and Complex queries to Fallback Breaker → Flagship LLM (2x TPM).",
        bodyZh:
          "将 API Gateway 扩至 2 副本，接入 AI Guardrails (Strict)、Semantic Cache (Large，45% 请求 40ms 短路返回！) 与 LLM Router，Simple 走 Lightweight LLM (2x TPM)，Complex 走 Fallback Breaker → Flagship LLM (2x TPM)。",
        actionHintEn: "Build it manually or click 'Apply Optimal Topology', then run Simulation to see P99 drop under 850ms!",
        actionHintZh: "手动搭建或点击下方「一键装配参考架构」，再重新运行仿真即可看到 P99 降至 850ms 以下！",
        canAutoApplyTopology: true,
      },
      {
        id: "ecom-5",
        target: "canvas-area",
        titleEn: "Step 5 · Inspect Live Node Telemetry & Recharts",
        titleZh: "第 5 步 · 观察节点负载条与实时遥测曲线",
        bodyEn:
          "Notice how Semantic Cache short-circuits 45% of requests before they ever touch an LLM, and Lightweight LLM absorbs the bulk of remaining traffic at 350ms and $0.001/req.",
        bodyZh:
          "观察画布节点：Semantic Cache 提前拦截了 45% 高频问答，剩余简单请求由 350ms 极速且低价的 Lightweight LLM 承接，底部折线图瞬间平稳。",
        actionHintEn: "Click any node to inspect its live config, then click Next.",
        actionHintZh: "可点击任意节点查看参数配置，随后点击「下一步」。",
      },
      {
        id: "ecom-6",
        target: "chaos-bar",
        titleEn: "Step 6 · Survive 3x Flash-Sale Traffic Spike & Save v2",
        titleZh: "第 6 步 · 演练 3 倍大促洪峰并保存 v2",
        bodyEn:
          "Toggle '3x Traffic Spike' (540 QPS!) during simulation to prove your API Gateway replicas and Fallback Breaker hold availability high. Then click Snapshot to save v2!",
        bodyZh:
          "在运行中点击「3倍流量洪峰」（瞬间 540 QPS！），验证多副本网关与 Fallback 熔断保护；随后点击顶部保存 v2 快照。",
        actionHintEn: "Toggle 3x Traffic Spike, save v2 Snapshot, then click Next.",
        actionHintZh: "开启「3倍流量洪峰」演练，保存 v2 快照，再点击「下一步」。",
      },
      {
        id: "ecom-7",
        target: "tab-arb",
        preferredTab: "arb",
        titleEn: "Step 7 · Generate ARB Evaluation & Export ADR",
        titleZh: "第 7 步 · 生成 ARB 报告并导出售前 ADR",
        bodyEn:
          "Click 'Generate ARB Report' to review CFO/CISO/Architect feedback, inspect the v1 → v2 Diff showing massive latency and cost savings, and export your Markdown ADR.",
        bodyZh:
          "点击「生成 ARB 评审报告」获取三位高管点评，查看 v1 → v2 成本与延迟巨幅下降的 Diff 对比，并一键导出 ADR 文档。",
        actionHintEn: "Generate ARB Report and Export ADR (.md) to wrap up!",
        actionHintZh: "点击生成 ARB 报告并导出 ADR (.md) 完成教程！",
      },
    ],
    optimizedNodes: [
      mkNode("source-1", "TRAFFIC_SOURCE", 20, 180),
      mkNode("gw-1", "API_GATEWAY", 220, 180, { replicas: 3 }),
      mkNode("guard-1", "AI_GUARDRAILS", 420, 100, { guardrailStage: "both", strictness: "strict" }),
      mkNode("cache-1", "SEMANTIC_CACHE", 420, 260, { cacheSize: "large", similarityThreshold: 0.9 }),
      mkNode("router-1", "LLM_ROUTER", 640, 180, { routingStrategy: "balanced" }),
      mkNode("lite-1", "LIGHTWEIGHT_LLM", 870, 80, { tpmQuota: 3, temperature: 0.2, maxOutputTokens: 256 }),
      mkNode("fb-1", "FALLBACK_BREAKER", 870, 270, { enabled: true, errorThresholdPct: 10 }),
      mkNode("flagship-1", "FLAGSHIP_LLM", 1090, 270, { tpmQuota: 2, temperature: 0.2, maxOutputTokens: 512 }),
      mkNode("sink-1", "RESPONSE_SINK", 1310, 180),
    ],
    optimizedEdges: [
      { id: "opt-ec-1", source: "source-1", target: "gw-1" },
      { id: "opt-ec-2", source: "gw-1", target: "guard-1" },
      { id: "opt-ec-3", source: "guard-1", target: "cache-1" },
      { id: "opt-ec-4", source: "cache-1", target: "router-1" },
      { id: "opt-ec-5", source: "router-1", sourceHandle: "simple", target: "lite-1" },
      { id: "opt-ec-6", source: "router-1", sourceHandle: "complex", target: "fb-1" },
      { id: "opt-ec-7", source: "fb-1", target: "flagship-1" },
      { id: "opt-ec-8", source: "lite-1", target: "sink-1" },
      { id: "opt-ec-9", source: "flagship-1", target: "sink-1" },
    ],
  },

  // =========================================================================
  // 3. Financial Compliance & Earnings Analyst
  // =========================================================================
  {
    scenarioId: "fin-compliance",
    nameEn: "Financial Compliance & Earnings Analyst",
    nameZh: "金融合规与财报分析助手实战教程",
    badgeEn: "7 Steps · 0.1% Leak + 68% Complex",
    badgeZh: "7 步 · 极严安全 + 重型长文本",
    summaryEn:
      "Design a zero-compromise FinTech RAG pipeline for heavy long-context reasoning (68% complex), strict ≤0.1% PII leakage, and resilience against primary LLM rate limits.",
    summaryZh:
      "针对 68% 重型复杂推理与 ≤0.1% 严苛安全红线的金融场景，打造抗主模型限流的高可用合规 RAG 架构。",
    steps: [
      {
        id: "fin-1",
        target: "right-panel",
        preferredTab: "brief",
        titleEn: "Step 1 · Review Zero-Tolerance Compliance Targets",
        titleZh: "第 1 步 · 审阅金融零容忍合规红线",
        bodyEn:
          "Unlike e-commerce, 68% of queries here are heavy complex reasoning over financial filings, and 7% contain sensitive PII/attacks! Redlines: Security Leak ≤ 0.1%, Availability ≥ 99.8%, RAG Vector DB required.",
        bodyZh:
          "与电商不同，金融场景 68% 都是重型复杂财报推理，且含 7% 敏感 PII/攻击流量！红线极其严苛：安全泄露 ≤ 0.1%、可用性 ≥ 99.8%、强制要求 Vector DB。",
        actionHintEn: "Check the 0.1% Security Leak and 99.8% Availability targets, then click Next.",
        actionHintZh: "重点关注右侧 0.1% 安全红线与 99.8% 可用性红线，点击「下一步」。",
      },
      {
        id: "fin-2",
        target: "btn-run",
        titleEn: "Step 2 · Run Baseline v0 to Expose Compliance Failure",
        titleZh: "第 2 步 · 运行 v0 暴露严重合规与容量缺口",
        bodyEn:
          "Run v0 simulation. With 7.0% PII leakage (70x over the 0.1% ceiling!) and a 1x Flagship LLM saturated at 120%, both CISO and Chief Architect will block deployment.",
        bodyZh:
          "点击「运行仿真」。7.0% 的安全泄露率超出 0.1% 红线整整 70 倍！同时单配额 Flagship LLM 负载达 120% 出现过载丢包。",
        actionHintEn: "Click Run Simulation, observe the failures, then click Next.",
        actionHintZh: "点击高亮的「运行仿真」观察红灯告警，再点击「下一步」。",
      },
      {
        id: "fin-3",
        target: "btn-snapshot",
        titleEn: "Step 3 · Save Baseline v1 Snapshot",
        titleZh: "第 3 步 · 保存 v1 初始快照",
        bodyEn:
          "Save v1 to document the initial compliance risk and high cost before hardening the architecture.",
        bodyZh:
          "保存 v1 快照，记录优化前的合规风险与成本基线。",
        actionHintEn: "Click Snapshot to save v1, then click Next.",
        actionHintZh: "点击「保存快照」存为 v1，然后点击「下一步」。",
      },
      {
        id: "fin-4",
        target: "left-palette",
        titleEn: "Step 4 · Harden Security, RAG, Quota & Failover",
        titleZh: "第 4 步 · 加固安全护栏、旗舰配额与熔断容灾",
        bodyEn:
          "Note: Do NOT send 68% complex queries only to Lightweight LLM (anti-cheat quality penalty!). Instead: deploy Strict AI Guardrails (99.5% block → 0.04% leak!), Semantic Cache (Medium), Vector DB, LLM Router, Lightweight LLM (1x), and Fallback Breaker → Flagship LLM (3x TPM).",
        bodyZh:
          "注意：切勿把 68% 复杂推理全交给 Lightweight LLM（会触发模型能力不足惩罚！）。正确解法：部署 Strict 模式 AI Guardrails（泄露压至 0.04%）、Semantic Cache (Medium)、Vector DB、LLM Router，并给 Flagship LLM 配 3x TPM 配额 + Fallback Breaker 熔断保护。",
        actionHintEn: "Wire components manually or click 'Apply Optimal Topology', then re-run Simulation.",
        actionHintZh: "手动搭建或点击下方「一键装配参考架构」，然后重新运行仿真。",
        canAutoApplyTopology: true,
      },
      {
        id: "fin-5",
        target: "canvas-area",
        titleEn: "Step 5 · Verify Security ≤ 0.1% & Zero Quality Warnings",
        titleZh: "第 5 步 · 验证 0.04% 超低泄露与无质量告警",
        bodyEn:
          "With Strict AI Guardrails active and Flagship LLM handling all complex filings, security leakage drops from 7.0% to 0.04%, passing the 0.1% banking redline with zero accuracy warnings.",
        bodyZh:
          "Strict 护栏与旗舰模型各司其职后，安全泄露率从 7.0% 骤降至 0.04%（低于 0.1% 银行级红线），且无任何 RAG 或准确率告警。",
        actionHintEn: "Confirm all 4 KPI capsules at the top are green, then click Next.",
        actionHintZh: "确认顶部 4 个 KPI 胶囊全部转绿后，点击「下一步」。",
      },
      {
        id: "fin-6",
        target: "chaos-bar",
        titleEn: "Step 6 · Test LLM Rate Limit & Injection Wave, Save v2",
        titleZh: "第 6 步 · 演练「旗舰模型限流」与「攻击波」并存 v2",
        bodyEn:
          "Toggle 'LLM Rate Limit' (drops Flagship capacity to 20%!) and watch Fallback Breaker rescue overflow requests so availability stays resilient. Then click Snapshot to save v2!",
        bodyZh:
          "点击底部「旗舰模型限流」（容量骤降 80%）与「安全攻击波」，观察 Fallback Breaker 自动接管溢出流量保住可用性！随后点击顶部保存 v2 快照。",
        actionHintEn: "Trigger Chaos Drills, save v2 Snapshot, then click Next.",
        actionHintZh: "开启混沌开关演练并保存 v2 快照，然后点击「下一步」。",
      },
      {
        id: "fin-7",
        target: "tab-arb",
        preferredTab: "arb",
        titleEn: "Step 7 · Executive ARB Sign-Off & ADR Export",
        titleZh: "第 7 步 · 获取 ARB 高管签核并导出 ADR",
        bodyEn:
          "Click 'Generate ARB Report' to see CISO approve your security controls, Chief Architect praise your Fallback failover, and export the final Markdown ADR for client discovery workshops.",
        bodyZh:
          "点击「生成 ARB 评审报告」，查看 CISO 对安全合规的认可与 Chief Architect 对容灾架构的评价，并导出最终 Markdown ADR 用于客户汇报！",
        actionHintEn: "Generate ARB Report & Export ADR (.md) to finish!",
        actionHintZh: "点击生成 ARB 评审报告并导出 ADR (.md) 圆满完成！",
      },
    ],
    optimizedNodes: [
      mkNode("source-1", "TRAFFIC_SOURCE", 20, 190),
      mkNode("gw-1", "API_GATEWAY", 220, 190, { replicas: 2 }),
      mkNode("guard-in", "AI_GUARDRAILS", 420, 100, { guardrailStage: "input", strictness: "strict" }),
      mkNode("cache-1", "SEMANTIC_CACHE", 420, 280, { cacheSize: "medium", similarityThreshold: 0.9 }),
      mkNode("emb-1", "EMBEDDING_MODEL", 630, 110, { replicas: 1, embeddingDims: 1536 }),
      mkNode("vdb-1", "VECTOR_DB", 840, 110, { replicas: 2, indexType: "hnsw", topK: 10 }),
      mkNode("bm25-1", "BM25_SEARCH", 840, 275, { replicas: 1, topK: 10 }),
      mkNode("rerank-1", "RERANKER", 1050, 190, { topN: 5, rerankModel: "fast" }),
      mkNode("router-1", "LLM_ROUTER", 1260, 190, { routingStrategy: "balanced" }),
      mkNode("lite-1", "LIGHTWEIGHT_LLM", 1480, 90, { tpmQuota: 1, temperature: 0.1, maxOutputTokens: 256 }),
      mkNode("fb-1", "FALLBACK_BREAKER", 1480, 280, { enabled: true, errorThresholdPct: 10 }),
      mkNode("flagship-1", "FLAGSHIP_LLM", 1690, 280, { tpmQuota: 3, contextWindowK: 32, temperature: 0.1, maxOutputTokens: 512 }),
      mkNode("guard-out", "AI_GUARDRAILS", 1900, 190, { guardrailStage: "output", strictness: "strict" }),
      mkNode("sink-1", "RESPONSE_SINK", 2110, 190),
    ],
    optimizedEdges: [
      { id: "opt-fin-1", source: "source-1", target: "gw-1" },
      { id: "opt-fin-2", source: "gw-1", target: "guard-in" },
      { id: "opt-fin-3", source: "guard-in", target: "cache-1" },
      { id: "opt-fin-4", source: "cache-1", target: "emb-1" },
      { id: "opt-fin-5", source: "cache-1", target: "bm25-1" },
      { id: "opt-fin-6", source: "emb-1", target: "vdb-1" },
      { id: "opt-fin-7", source: "vdb-1", target: "rerank-1" },
      { id: "opt-fin-8", source: "bm25-1", target: "rerank-1" },
      { id: "opt-fin-9", source: "rerank-1", target: "router-1" },
      { id: "opt-fin-10", source: "router-1", sourceHandle: "simple", target: "lite-1" },
      { id: "opt-fin-11", source: "router-1", sourceHandle: "complex", target: "fb-1" },
      { id: "opt-fin-12", source: "fb-1", target: "flagship-1" },
      { id: "opt-fin-13", source: "lite-1", target: "guard-out" },
      { id: "opt-fin-14", source: "flagship-1", target: "guard-out" },
      { id: "opt-fin-15", source: "guard-out", target: "sink-1" },
    ],
  },
];
