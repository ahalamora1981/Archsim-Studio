import { NextResponse } from "next/server";
import { z } from "zod";
import { callStructuredLLM } from "@/lib/llm";
import type { ArchEdge, ArchNode, ScenarioBrief, SimulationMetrics } from "@/types/archsim";

const HintOutputSchema = z.object({
  issueIdentified: z.string().min(5),
  suggestedAction: z.string().min(5),
  expectedImpact: z.string().min(5),
});

function buildFallbackHint(
  scenario: ScenarioBrief,
  nodes: ArchNode[],
  metrics: SimulationMetrics,
  locale: "en" | "zh"
): z.infer<typeof HintOutputSchema> {
  const hasGuard = nodes.some((n) => n.data.type === "AI_GUARDRAILS");
  const hasCache = nodes.some((n) => n.data.type === "SEMANTIC_CACHE");
  const hasRouter = nodes.some((n) => n.data.type === "LLM_ROUTER");
  const hasLight = nodes.some((n) => n.data.type === "LIGHTWEIGHT_LLM");
  const hasVdb = nodes.some((n) => n.data.type === "VECTOR_DB");
  const hasFallback = nodes.some((n) => n.data.type === "FALLBACK_BREAKER");

  if (scenario.requiresRag && !hasVdb) {
    return locale === "zh"
      ? {
          issueIdentified: "当前 RAG 场景链路中缺少 Vector DB 知识检索组件。",
          suggestedAction: "在模型推理之前拖入并连接 Vector DB 节点，并根据 QPS 调整 Replicas。",
          expectedImpact: "消除 RAG 缺失告警并显著提升 ARB 性能与合规得分。",
        }
      : {
          issueIdentified: "Missing Vector DB in a RAG-required scenario topology.",
          suggestedAction: "Insert a Vector DB node upstream of your LLM tier and scale replicas to match QPS.",
          expectedImpact: "Eliminates the missing-RAG penalty and boosts ARB performance score.",
        };
  }

  if (!hasGuard && metrics.securityLeakRatePct > scenario.targets.maxSecurityLeakPct) {
    return locale === "zh"
      ? {
          issueIdentified: `安全泄露率高达 ${metrics.securityLeakRatePct}%（红线 ≤ ${scenario.targets.maxSecurityLeakPct}%），恶意 Prompt 与 PII 未受防护。`,
          suggestedAction: "在 API Gateway 之后插入 AI Guardrails 节点，并将 Strictness 设为 Strict（99.5% 拦截率）。",
          expectedImpact: "将安全泄露率压低至红线以内，同时在 Injection Wave 混沌演练中保持安全合规。",
        }
      : {
          issueIdentified: `Security leak rate is ${metrics.securityLeakRatePct}% (target ≤ ${scenario.targets.maxSecurityLeakPct}%), exposing PII and Prompt Injection traffic.`,
          suggestedAction: "Place an AI Guardrails node after API Gateway and configure Strictness to Strict (99.5% block rate).",
          expectedImpact: "Drops security leakage below target threshold and protects against Injection Wave chaos drills.",
        };
  }

  if ((!hasCache || !hasRouter || !hasLight) && metrics.estimatedMonthlyCostUsd > scenario.targets.maxMonthlyCostUsd) {
    return locale === "zh"
      ? {
          issueIdentified: `预估月度成本 $${metrics.estimatedMonthlyCostUsd.toLocaleString()} 超出预算上限 $${scenario.targets.maxMonthlyCostUsd.toLocaleString()}，大量简单请求直接消耗昂贵的 Flagship LLM。`,
          suggestedAction: "串联 Semantic Cache（Large 规格）+ LLM Router，并将 Simple 端口连至 Lightweight LLM、Complex 端口连至 Flagship LLM。",
          expectedImpact: "可削减 50%–70% Token 账单，并大幅降低 P99 延迟与旗舰模型负载。",
        }
      : {
          issueIdentified: `Estimated monthly cost ($${metrics.estimatedMonthlyCostUsd.toLocaleString()}) exceeds budget ($${scenario.targets.maxMonthlyCostUsd.toLocaleString()}) due to routing simple traffic directly to Flagship LLM.`,
          suggestedAction: "Add Semantic Cache (Large) followed by LLM Router, wiring Simple → Lightweight LLM and Complex → Flagship LLM.",
          expectedImpact: "Cuts monthly token spend by 50%–70% while lowering P99 latency and Flagship LLM saturation.",
        };
  }

  if (!hasFallback || metrics.successRatePct < scenario.targets.minAvailabilityPct) {
    return locale === "zh"
      ? {
          issueIdentified: `可用性（${metrics.successRatePct}%）未达到 ${scenario.targets.minAvailabilityPct}% 红线，模型节点存在过载或限流单点风险。`,
          suggestedAction: "提高 Flagship LLM 的 TPM Quota（或并联多个实例），并接入 Fallback Breaker 熔断降级节点。",
          expectedImpact: "消除排队丢包并在 3x Traffic Spike / LLM Rate Limit 演练下保持高可用。",
        }
      : {
          issueIdentified: `Availability (${metrics.successRatePct}%) is below target (${scenario.targets.minAvailabilityPct}%) due to model saturation or lack of failover.`,
          suggestedAction: "Scale Flagship LLM TPM Quota (or parallelize instances) and add a Fallback Breaker node.",
          expectedImpact: "Eliminates queuing drops and protects availability during 3x Traffic Spike and LLM Rate Limit drills.",
        };
  }

  return locale === "zh"
    ? {
        issueIdentified: "当前架构基本健康，可进一步验证极端混沌场景下的韧性表现。",
        suggestedAction: "尝试在运行中同时开启 3x Traffic Spike 与 LLM Rate Limit，确认 Fallback 与配额冗余是否充足。",
        expectedImpact: "通过混沌演练可获得 ARB 韧性维度额外加分，冲击 S 级评级。",
      }
    : {
        issueIdentified: "Your architecture meets core baseline targets; stress-testing resilience is the next step.",
        suggestedAction: "Run a Chaos Drill (3x Traffic Spike + LLM Rate Limit) to verify quota headroom and Fallback failover.",
        expectedImpact: "Passing Chaos Drills unlocks bonus ARB Resilience points toward an S grade.",
      };
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const scenario = body.scenario as ScenarioBrief;
    const nodes = (body.nodes ?? []) as ArchNode[];
    const edges = (body.edges ?? []) as ArchEdge[];
    const metrics = body.metrics as SimulationMetrics;
    const locale: "en" | "zh" = body.locale === "zh" ? "zh" : "en";
    const preferredProvider = body.preferredProvider === "deepseek" ? "deepseek" : "xiaomi-mimo";
    const allowBackup = body.allowBackup !== false;

    if (!scenario || !metrics) {
      return NextResponse.json({ error: "Missing scenario or metrics" }, { status: 400 });
    }

    const topologySummary = {
      components: nodes.map((n) => ({
        id: n.id,
        type: n.data.type,
        config: n.data.config,
        utilization: n.data.telemetry?.utilization ?? 0,
        status: n.data.telemetry?.status ?? "idle",
      })),
      connections: edges.map((e) => `${e.source}(${e.sourceHandle ?? "out"}) -> ${e.target}`),
    };

    const langRule =
      locale === "zh"
        ? "Write all 3 fields in concise Chinese, keeping technical terms (P99, TTFT, QPS, RAG, PII, Semantic Cache, LLM Router, Flagship LLM, Lightweight LLM, AI Guardrails, Fallback Breaker, Vector DB) in English."
        : "Write all 3 fields in crisp, actionable Enterprise Architect English.";

    const { data, source, model } = await callStructuredLLM({
      system: `You are a Principal AI Solutions Architect coaching a user in ArchSim Studio.
Give ONE surgical, high-impact architectural hint based on the gap between current SimulationMetrics and ScenarioBrief targets.
${langRule}
Return JSON with exact keys: { "issueIdentified": string, "suggestedAction": string, "expectedImpact": string }`,
      prompt: JSON.stringify({ scenario, topologySummary, metrics }),
      schema: HintOutputSchema,
      fallback: () => buildFallbackHint(scenario, nodes, metrics, locale),
      preferredProvider,
      allowBackup,
    });

    return NextResponse.json({ ...data, source, model });
  } catch (err) {
    console.error("[/api/hint] error:", err);
    return NextResponse.json({ error: "Failed to generate hint" }, { status: 500 });
  }
}
