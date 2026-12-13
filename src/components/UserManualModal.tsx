"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Award,
  BookOpen,
  Cpu,
  DollarSign,
  Gauge,
  Layers,
  ShieldCheck,
  Sparkles,
  X,
  Zap,
} from "lucide-react";
import { COMPONENT_SPECS } from "@/data/components";
import { t } from "@/lib/i18n";
import { useArchSimStore } from "@/store/useArchSimStore";
import type { ComponentType } from "@/types/archsim";
import { ComponentIcon } from "./ComponentIcon";

type ManualTab = "components" | "playbook" | "patterns";

const COMPONENT_ORDER: ComponentType[] = [
  "TRAFFIC_SOURCE",
  "API_GATEWAY",
  "AI_GUARDRAILS",
  "PII_VAULT",
  "SEMANTIC_CACHE",
  "LLM_ROUTER",
  "MCP_GATEWAY",
  "CONVERSATION_MEMORY",
  "EMBEDDING_MODEL",
  "VECTOR_DB",
  "BM25_SEARCH",
  "RERANKER",
  "FLAGSHIP_LLM",
  "LIGHTWEIGHT_LLM",
  "PRIVATE_LLM",
  "FALLBACK_BREAKER",
  "ASYNC_QUEUE",
  "LLMOPS_OBSERVABILITY",
  "RESPONSE_SINK",
];

const COMPONENT_TIPS: Record<ComponentType, { en: string; zh: string }> = {
  TRAFFIC_SOURCE: {
    en: "Fixed ingress node. Emits base QPS (multiplied 3x during Traffic Spike Chaos).",
    zh: "画布固定入口节点。按场景画像发射基准 QPS（开启 3x Traffic Spike 时瞬间翻 3 倍）。",
  },
  API_GATEWAY: {
    en: "Scale replicas (1–10x) when peak QPS exceeds 400; optional Rate Limit Cap protects downstream.",
    zh: "峰值并发超 400 QPS 时调高 Replicas (1–10x)，支持配置限流上限 (Rate Limit) 保护下游。",
  },
  AI_GUARDRAILS: {
    en: "Dual-layer protection! Place one upstream (Input: blocks Injection/PII) and one after LLMs (Output: blocks hallucinations/leaks), or set Layer='Both'.",
    zh: "支持输入 + 输出双层防护！建议在入口放一个（Input 防注入）并在大模型回复用户前再放一个（Output 防幻觉与泄露），或单节点设为 Both。",
  },
  PII_VAULT: {
    en: "Masks or reversibly tokenizes sensitive PII before public LLM calls (99.4% block in Fin/Med mode, +25ms) without rejecting legitimate requests.",
    zh: "隐私脱敏与可逆还原保险库：在请求发往外部模型前自动替换敏感 PII（Fin/Med 模式 99.4% 脱敏、仅 +25ms），合规且不拒单。",
  },
  SEMANTIC_CACHE: {
    en: "Auto-short-circuits 25%–45% of traffic at 40ms and $0 token cost. Tune Similarity Threshold (0.85 higher hit vs 0.95 exact).",
    zh: "核心省钱提速利器！命中后自动以 40ms、0 Token 费用短路返回；可调相似度阈值（0.85 高命中 / 0.95 精准）。",
  },
  MCP_GATEWAY: {
    en: "Secure MCP & Function Calling proxy connecting Agents to internal ERP/CRM APIs with configurable retries and read-write approval.",
    zh: "Agent 工具调用与 MCP 网关：安全接入内部 ERP/CRM API，支持超时、重试与读写权限管控。",
  },
  CONVERSATION_MEMORY: {
    en: "Manages multi-turn session history. Enabling Auto-Summarize cuts downstream LLM token cost by 18%!",
    zh: "会话记忆管理：开启「自动摘要压缩」可直接压低 18% 多轮对话输入 Token 账单！",
  },
  EMBEDDING_MODEL: {
    en: "Encodes queries into 768/1536/3072d dense vectors before Vector DB, boosting semantic recall and reducing hallucinations.",
    zh: "在 Vector DB 前将查询转为 768/1536/3072 维稠密向量，提升语义召回率并降低模型幻觉。",
  },
  VECTOR_DB: {
    en: "Dense semantic search (IVF/HNSW/Flat + Top-K). Pair in parallel with BM25 Search to activate Hybrid Search!",
    zh: "稠密向量语义检索（可调 IVF/HNSW/Flat 与 Top-K），与 BM25 并联即可激活混合检索增益！",
  },
  BM25_SEARCH: {
    en: "Fast lexical/sparse keyword search (+25ms). Combining BM25 + Vector DB cuts output hallucination risk by 40% and boosts ARB Performance!",
    zh: "高速稀疏关键词检索（+25ms）。与 Vector DB 组合做稀疏+稠密混合检索，可降低 40% 幻觉风险并获得 ARB 性能加分！",
  },
  RERANKER: {
    en: "Cross-encoder fusion & Top-N compression (Top-3/5/10): trims noisy chunks to cut downstream LLM token cost by up to 22%!",
    zh: "交叉编码器精排与融合：将检索结果压缩至 Top-3/5/10，最高可削减下游大模型 22% Token 账单并大幅减少幻觉！",
  },
  LLM_ROUTER: {
    en: "Dual output handles (Simple → Lightweight, Complex → Flagship) with Balanced / Cost-First / Quality-First strategies.",
    zh: "双输出端口分流器，支持 Balanced / Cost-First / Quality-First 策略微调大小模型流量配比。",
  },
  LIGHTWEIGHT_LLM: {
    en: "12x cheaper and 3.4x faster than Flagship. Tune Context Window (8–128K), Temperature (keep ≤0.2 for compliance), and Max Output Tokens.",
    zh: "成本仅旗舰的 1/12、速度快 3.4 倍。支持调优 Context Window、Temperature（合规建议 ≤0.2）与最大输出 Token。",
  },
  FLAGSHIP_LLM: {
    en: "Frontier reasoning model. Keep Temperature low (0.0–0.2) to minimize output leaks; avoid oversized 128K/2048 tokens unless needed.",
    zh: "旗舰推理模型。降低 Temperature (0.0–0.2) 可压低输出泄露风险，避免无谓设置过大 Context/Output 造成延迟与成本飙升。",
  },
  PRIVATE_LLM: {
    en: "Self-hosted open-weights GPU cluster (vLLM / DeepSeek / Qwen): $0 per-token fee & zero external data egress, fixed $1,400/GPU/mo. Great for high QPS or strict data sovereignty!",
    zh: "私有化开源模型集群（vLLM / DeepSeek / Qwen）：零按次 Token 费用、零数据出境泄露风险，按 $1,400/GPU 包月计费，高并发与强合规场景性价比极高！",
  },
  FALLBACK_BREAKER: {
    en: "Circuit breaker rescuing 65%–90% of Flagship LLM overflow (based on Trip Threshold 10%/20%/50%) during spikes or throttling.",
    zh: "熔断容灾开关：按 10%/20%/50% 触发阈值自动救回 65%–90% 旗舰模型溢出流量。",
  },
  ASYNC_QUEUE: {
    en: "Load-leveling buffer (Kafka / SQS) that absorbs 45%–80% of 3x Traffic Spike overflows to preserve Availability at slight queuing latency cost.",
    zh: "异步削峰缓冲队列（Kafka / SQS）：洪峰期吸收 45%–80% 溢出流量保住可用性，用少量排队延迟换取高韧性。",
  },
  LLMOPS_OBSERVABILITY: {
    en: "Async tracing, token attribution, compliance audit logs (+4 ARB Security), and online evaluation (+3 ARB Resilience) at minimal +8ms overhead.",
    zh: "企业级 LLMOps 可观测与审计代理：极低 +8ms 开销，开启合规审计与在线抽检可直接获得 ARB 安全与韧性加分。",
  },
  RESPONSE_SINK: {
    en: "Fixed egress node. Aggregates delivered QPS, P99/TTFT latency, availability, and combined Input + Output security leakage.",
    zh: "画布固定终点节点，汇总端到端吞吐、延迟、可用性与输入+输出双层安全泄露指标。",
  },
};

export function UserManualModal() {
  const { locale, manualModalOpen, setManualModalOpen } = useArchSimStore();
  const [tab, setTab] = useState<ManualTab>("playbook");

  if (!manualModalOpen) return null;

  const isZh = locale === "zh";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(9, 9, 11, 0.55)", backdropFilter: "blur(3px)" }}
      onClick={() => setManualModalOpen(false)}
    >
      <div
        className="w-full max-w-3xl max-h-[86vh] rounded-2xl border shadow-2xl flex flex-col overflow-hidden"
        style={{ background: "var(--bg-panel)", borderColor: "var(--border-strong)" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="px-5 py-4 border-b flex items-center justify-between shrink-0"
          style={{ borderColor: "var(--border-main)" }}
        >
          <div className="flex items-center gap-3">
            <span
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{ background: "var(--brand-soft)", color: "var(--brand-text)" }}
            >
              <BookOpen className="w-4.5 h-4.5" />
            </span>
            <div>
              <h2 className="text-sm font-semibold">{t(locale, "manualTitle")}</h2>
              <p className="text-[11px] mt-0.5" style={{ color: "var(--text-muted)" }}>
                {t(locale, "manualSubtitle")}
              </p>
            </div>
          </div>
          <button
            onClick={() => setManualModalOpen(false)}
            className="p-1.5 rounded-lg cursor-pointer"
            style={{ color: "var(--text-muted)" }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div
          className="px-5 border-b flex items-center gap-1 shrink-0 text-xs font-medium"
          style={{ borderColor: "var(--border-main)", background: "var(--bg-canvas)" }}
        >
          <TabBtn
            active={tab === "playbook"}
            onClick={() => setTab("playbook")}
            icon={<Gauge className="w-3.5 h-3.5" />}
            label={isZh ? "四大 KPI 调优攻略" : "KPI Optimization Playbook"}
          />
          <TabBtn
            active={tab === "components"}
            onClick={() => setTab("components")}
            icon={<Cpu className="w-3.5 h-3.5" />}
            label={isZh ? "19 大组件百科" : "19 Components Reference"}
          />
          <TabBtn
            active={tab === "patterns"}
            onClick={() => setTab("patterns")}
            icon={<Award className="w-3.5 h-3.5" />}
            label={isZh ? "黄金架构与 S 级技巧" : "Golden Patterns & Pro Tips"}
          />
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
          {/* TAB 1: KPI OPTIMIZATION PLAYBOOK */}
          {tab === "playbook" && (
            <div className="space-y-3.5">
              <div
                className="p-3.5 rounded-xl border flex items-start gap-2.5"
                style={{
                  background: "var(--brand-soft)",
                  borderColor: "var(--border-main)",
                  color: "var(--brand-text)",
                }}
              >
                <Sparkles className="w-4 h-4 shrink-0 mt-0.5" />
                <div className="leading-relaxed">
                  {isZh
                    ? "核心心法：单独调大某个节点参数往往无法同时让 4 项指标转绿！企业级 GenAI 架构的精髓在于「缓存短路 + 大小模型分流 + 前置安全护栏 + 熔断容灾」四位一体协同优化。"
                    : "Core Principle: Scaling a single node rarely turns all 4 KPIs green. Enterprise GenAI optimization requires combining Semantic Caching + Dual-Port Model Routing + Strict Guardrails + Circuit Breaker Failover."}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <StrategyCard
                  icon={<DollarSign className="w-4 h-4" />}
                  accent="var(--emerald-text)"
                  accentBg="var(--emerald-bg)"
                  title={isZh ? "1. 如何压低月度成本 (Monthly Cost)" : "1. Slashing Monthly Cost"}
                  why={
                    isZh
                      ? "原因：Flagship LLM 单次推理成本（$0.0012）是 Lightweight LLM（$0.0001）的 12 倍。直连旗舰模型会让简单问答白白烧钱。"
                      : "Root Cause: Flagship LLM ($0.0012/req) costs 12x more than Lightweight LLM ($0.0001/req). Sending simple FAQs to Flagship burns the budget."
                  }
                  steps={
                    isZh
                      ? [
                          "加入 Semantic Cache 并设为 Large（45% 命中请求零 Token 费用）。",
                          "加入 LLM Router，将 Simple 端口连向 Lightweight LLM、Complex 端口连向 Flagship LLM。",
                          "避免过度堆砌无用的高副本数（每个 API Gateway / Vector DB 副本都会增加固定月费）。",
                        ]
                      : [
                          "Add Semantic Cache set to Large (45% of traffic returns at $0 LLM token cost).",
                          "Add LLM Router wiring Simple → Lightweight LLM and Complex → Flagship LLM.",
                          "Avoid over-provisioning replicas you don't need (each Gateway/Vector DB replica adds fixed monthly infra cost).",
                        ]
                  }
                />

                <StrategyCard
                  icon={<Gauge className="w-4 h-4" />}
                  accent="var(--brand-text)"
                  accentBg="var(--brand-soft)"
                  title={isZh ? "2. 如何降低 P99 延迟与 TTFT" : "2. Lowering P99 Latency & TTFT"}
                  why={
                    isZh
                      ? "原因：任何节点负载 >80% 就会触发非线性排队延迟；同时 Flagship LLM 基础延迟高达 1,200ms。"
                      : "Root Cause: Any node above 80% utilization suffers nonlinear queuing penalties, and Flagship LLM has a heavy 1,200ms base latency."
                  }
                  steps={
                    isZh
                      ? [
                          "Semantic Cache 命中延迟仅 40ms，能大幅拉低全链路加权平均延迟。",
                          "通过 LLM Router 把 65%–78% 简单请求分流给 350ms 的 Lightweight LLM。",
                          "观察画布节点负载条：只要出现黄色（>80%）或红色（>100%），立刻调高该节点的 Replicas / TPM Quota 或并联同类型节点分担流量。",
                        ]
                      : [
                          "Semantic Cache hits return in 40ms, dramatically pulling down weighted end-to-end P99.",
                          "Route simple queries to Lightweight LLM (350ms vs 1,200ms).",
                          "Watch node load bars: whenever a node turns yellow (>80%) or red (>100%), increase Replicas / TPM Quota or add a parallel instance.",
                        ]
                  }
                />

                <StrategyCard
                  icon={<Zap className="w-4 h-4" />}
                  accent="var(--amber-text)"
                  accentBg="var(--amber-bg)"
                  title={isZh ? "3. 如何保障高可用 (Availability)" : "3. Guaranteeing Availability"}
                  why={
                    isZh
                      ? "原因：当流入 QPS 超过节点容量上限（负载 >100%）时，超出部分会直接丢包；开启混沌演练时更容易击穿单点。"
                      : "Root Cause: Traffic exceeding 100% node capacity is dropped immediately — especially during 3x Traffic Spike or LLM Rate Limit chaos drills."
                  }
                  steps={
                    isZh
                      ? [
                          "在 Flagship LLM 前串联 Fallback Breaker（保持 ON），主模型过载或被限流时可自动救回 85% 溢出流量。",
                          "大促/洪峰场景下，将 API Gateway 调至 2–3x Replicas、Vector DB 调至 2x Replicas。",
                          "切勿只用 Lightweight LLM 承接重型复杂推理（会触发质量惩罚导致有效可用性暴跌）。",
                        ]
                      : [
                          "Place Fallback Breaker (ON) ahead of Flagship LLM — rescues 85% of overflow during saturation or LLM Rate Limit drills.",
                          "Scale API Gateway (2–3x) and Vector DB (2x) so traffic spikes don't saturate upstream tiers.",
                          "Never route complex workloads exclusively to Lightweight LLM (triggers quality penalty on effective availability).",
                        ]
                  }
                />

                <StrategyCard
                  icon={<ShieldCheck className="w-4 h-4" />}
                  accent="var(--rose-text)"
                  accentBg="var(--rose-bg)"
                  title={isZh ? "4. 如何实现零泄露 (Security Leak)" : "4. Achieving Zero Security Leak"}
                  why={
                    isZh
                      ? "原因：未经护栏过滤的流量会将 3%–7%（攻击波时高达 30%）的 PII 与 Prompt Injection 直接暴露给下游。"
                      : "Root Cause: Unfiltered traffic leaks 3%–7% PII/Prompt Injection (spiking to 30% during Injection Wave chaos drills)."
                  }
                  steps={
                    isZh
                      ? [
                          "在 API Gateway 之后、所有缓存和模型之前串联 AI Guardrails。",
                          "点击 AI Guardrails 节点，在右侧 Inspector 将严格度切换为 Strict（99.5% 拦截率），轻松通过金融 ≤0.1% 严苛红线！",
                          "确保所有通往模型的路径都经过 Guardrails，不要留出未受保护的旁路。",
                        ]
                      : [
                          "Insert AI Guardrails right after API Gateway — upstream of Semantic Cache and all LLMs.",
                          "Click AI Guardrails and set Strictness to Strict (99.5% block rate) in Inspector — required for ≤0.1% FinTech redlines!",
                          "Ensure every path toward LLMs passes through Guardrails with no unprotected bypass.",
                        ]
                  }
                />
              </div>
            </div>
          )}

          {/* TAB 2: 10 COMPONENTS REFERENCE */}
          {tab === "components" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {COMPONENT_ORDER.map((type) => {
                const spec = COMPONENT_SPECS[type];
                const tip = COMPONENT_TIPS[type];
                return (
                  <div
                    key={type}
                    className="p-3.5 rounded-xl border space-y-2"
                    style={{ background: "var(--bg-canvas)", borderColor: "var(--border-main)" }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                          style={{ background: `${spec.accentColor}1A`, color: spec.accentColor }}
                        >
                          <ComponentIcon type={type} className="w-4 h-4" />
                        </span>
                        <div>
                          <div className="font-semibold text-xs">{spec.label}</div>
                          <div className="text-[10px] font-mono" style={{ color: "var(--text-muted)" }}>
                            {spec.specsShort}
                          </div>
                        </div>
                      </div>
                      {spec.singleton && (
                        <span
                          className="px-1.5 py-0.5 rounded text-[10px] font-mono"
                          style={{ background: "var(--bg-subtle)", color: "var(--text-muted)" }}
                        >
                          Fixed
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                      {isZh ? tip.zh : tip.en}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 3: GOLDEN PATTERNS & PRO TIPS */}
          {tab === "patterns" && (
            <div className="space-y-4">
              {/* Golden Topology Diagram */}
              <div
                className="p-4 rounded-xl border space-y-2.5"
                style={{ background: "var(--bg-canvas)", borderColor: "var(--border-main)" }}
              >
                <div className="font-semibold flex items-center gap-2">
                  <Layers className="w-4 h-4" style={{ color: "var(--brand-text)" }} />
                  <span>{isZh ? "通用企业级黄金参考拓扑" : "Golden Enterprise Reference Topology"}</span>
                </div>
                <div
                  className="p-3 rounded-lg border font-mono text-[11px] leading-relaxed overflow-x-auto whitespace-pre"
                  style={{
                    background: "var(--bg-panel)",
                    borderColor: "var(--border-main)",
                    color: "var(--text-primary)",
                  }}
                >
{`Traffic Source
  └─► API Gateway (2-3x)
        └─► AI Guardrails [Input · Strict]
              └─► Semantic Cache (Large) ──[Hit 45% → 40ms]──► Response Sink
                    ├─► Embedding Model ──► Vector DB (HNSW) ─┐
                    └─► BM25 Search (Sparse) ─────────────────┴─► Reranker (Top-5, -15% $)
                                                                      └─► LLM Router
                                                                            ├─ Simple  ──► Lightweight LLM (T=0.1) ──────┐
                                                                            └─ Complex ──► Fallback ──► Flagship (T=0.1) ┴─► AI Guardrails [Output · Strict] ──► Response Sink`}
                </div>
              </div>

              {/* Anti-Cheat & Scoring Rules */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div
                  className="p-3.5 rounded-xl border space-y-2"
                  style={{
                    background: "var(--rose-bg)",
                    borderColor: "var(--rose-border)",
                    color: "var(--rose-text)",
                  }}
                >
                  <div className="font-semibold flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4" />
                    <span>{isZh ? "必须注意的 2 条防作弊约束" : "2 Architecture Integrity Rules"}</span>
                  </div>
                  <ul className="space-y-1.5 text-[11px] leading-relaxed list-disc pl-4">
                    <li>
                      {isZh
                        ? "RAG 约束：若场景标注需要 RAG，链路上必须包含 Vector DB，否则触发告警且性能分 -20。"
                        : "RAG Integrity: RAG-required scenarios must include a Vector DB on an active path, or face a -20 Performance penalty."}
                    </li>
                    <li>
                      {isZh
                        ? "模型复杂度约束：若复杂请求占比 ≥20% 却全部只连给 Lightweight LLM（没有 Flagship LLM 承接），将触发能力不足惩罚（可用性最高 -18%，性能分 -25）。"
                        : "Complexity Match: Routing ≥20% complex traffic exclusively to Lightweight LLM without Flagship LLM incurs an accuracy penalty (up to -18% availability, -25 Performance)."}
                    </li>
                  </ul>
                </div>

                <div
                  className="p-3.5 rounded-xl border space-y-2"
                  style={{
                    background: "var(--emerald-bg)",
                    borderColor: "var(--emerald-border)",
                    color: "var(--emerald-text)",
                  }}
                >
                  <div className="font-semibold flex items-center gap-1.5">
                    <Award className="w-4 h-4" />
                    <span>{isZh ? "冲击 ARB S 级 (≥90分) 秘诀" : "How to Reach ARB Grade S (≥90)"}</span>
                  </div>
                  <ul className="space-y-1.5 text-[11px] leading-relaxed list-disc pl-4">
                    <li>
                      {isZh
                        ? "横向并联技巧：除了调高单节点 Replicas / TPM，你也可以拖入多个同类组件并联（引擎自动均分下游流量）。"
                        : "Parallel Scaling Tip: Besides tuning Replicas/TPM, you can drag multiple instances of the same component in parallel — the engine splits fan-out QPS evenly."}
                    </li>
                    <li>
                      {isZh
                        ? "混沌加分：在仿真期间开启 Chaos 开关并守住高可用，可解锁最高 +8 分的 ARB 韧性维度加分！"
                        : "Chaos Resilience Bonus: Running a Chaos Drill while maintaining availability unlocks up to +8 bonus points in ARB Resilience!"}
                    </li>
                    <li>
                      {isZh
                        ? "售前演示流：先跑 v0 存 v1 → 优化后跑混沌存 v2 → 展示 Diff 降本幅度 → 生成 ARB 报告并导出 ADR (.md)。"
                        : "Pre-Sales Flow: Run v0 & save v1 → Optimize & run Chaos → Save v2 to show ROI Diff → Generate ARB Report & export ADR (.md)."}
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function TabBtn({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      className="px-3.5 py-2.5 border-b-2 flex items-center gap-1.5 cursor-pointer transition-colors"
      style={{
        borderColor: active ? "var(--brand)" : "transparent",
        color: active ? "var(--brand-text)" : "var(--text-secondary)",
      }}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}

function StrategyCard({
  icon,
  accent,
  accentBg,
  title,
  why,
  steps,
}: {
  icon: React.ReactNode;
  accent: string;
  accentBg: string;
  title: string;
  why: string;
  steps: string[];
}) {
  return (
    <div
      className="p-3.5 rounded-xl border space-y-2"
      style={{ background: "var(--bg-canvas)", borderColor: "var(--border-main)" }}
    >
      <div className="flex items-center gap-2">
        <span
          className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
          style={{ background: accentBg, color: accent }}
        >
          {icon}
        </span>
        <span className="font-semibold text-xs">{title}</span>
      </div>
      <p className="text-[11px] leading-relaxed" style={{ color: "var(--text-muted)" }}>
        {why}
      </p>
      <ul className="space-y-1 text-[11px] leading-relaxed list-disc pl-4" style={{ color: "var(--text-primary)" }}>
        {steps.map((s, i) => (
          <li key={i}>{s}</li>
        ))}
      </ul>
    </div>
  );
}
