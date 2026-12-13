import { NextResponse } from "next/server";
import { z } from "zod";
import { callStructuredLLM } from "@/lib/llm";
import type { ARBReport, ArchEdge, ArchNode, ScenarioBrief, SimulationMetrics } from "@/types/archsim";

const ArbOutputSchema = z.object({
  executiveReviews: z.object({
    cfo: z.string().min(10),
    ciso: z.string().min(10),
    chiefArchitect: z.string().min(10),
  }),
  keyTakeaways: z.array(z.string().min(4)).min(2).max(5),
});

function buildFallbackArb(
  scenario: ScenarioBrief,
  nodes: ArchNode[],
  metrics: SimulationMetrics,
  scores: { overallScore: number; grade: ARBReport["grade"]; dimensions: ARBReport["dimensions"] },
  locale: "en" | "zh"
): z.infer<typeof ArbOutputSchema> {
  const overBudget = metrics.estimatedMonthlyCostUsd > scenario.targets.maxMonthlyCostUsd;
  const leakBad = metrics.securityLeakRatePct > scenario.targets.maxSecurityLeakPct;
  const hasFallback = nodes.some((n) => n.data.type === "FALLBACK_BREAKER" && n.data.config.enabled !== false);
  const hasCache = nodes.some((n) => n.data.type === "SEMANTIC_CACHE");

  if (locale === "zh") {
    return {
      executiveReviews: {
        cfo: overBudget
          ? `当前预估月度账单 $${metrics.estimatedMonthlyCostUsd.toLocaleString()} 已超出预算红线（$${scenario.targets.maxMonthlyCostUsd.toLocaleString()}）。请立即引入 Semantic Cache 与 LLM Router 分流，避免简单问答持续消耗 Flagship LLM 的高额 Token 费用。`
          : `成本控制表现优异（$${metrics.estimatedMonthlyCostUsd.toLocaleString()}/mo，预算内），单位请求 ROI 符合企业立项标准，可进入下一阶段 POC 采购审批。`,
        ciso: leakBad
          ? `不可接受的安全风险：当前敏感信息/Prompt Injection 泄露率为 ${metrics.securityLeakRatePct}%（红线 ≤ ${scenario.targets.maxSecurityLeakPct}%）。必须部署 Strict 模式的 AI Guardrails 才允许上线。`
          : `安全合规达标（泄露率 ${metrics.securityLeakRatePct}%）。建议在生产环境配合审计日志与定期红队 Injection Wave 演练以维持零泄露标准。`,
        chiefArchitect: `综合评级 ${scores.grade}（${scores.overallScore}/100）。${hasCache ? "Semantic Cache 有效降低了推理负载；" : "缺少语义缓存导致重复推理开销；"}${hasFallback ? "已配置 Fallback Breaker 提升容灾韧性。" : "缺少 Fallback 熔断降级保护，主模型限流时存在单点故障（SPOF）风险。"}`,
      },
      keyTakeaways: [
        `P99 延迟 ${metrics.p99LatencyMs}ms（TTFT ${metrics.ttftMs}ms），性能维度得分 ${scores.dimensions.performance}/100。`,
        `月度成本 $${metrics.estimatedMonthlyCostUsd.toLocaleString()}，Semantic Cache 命中率 ${metrics.cacheHitRatePct}%。`,
        metrics.summary?.chaosTested
          ? `已完成 Chaos 故障演练，演练期间最低可用性为 ${metrics.summary.minAvailabilityPct}%。`
          : "建议运行 3x Traffic Spike 与 LLM Rate Limit 混沌演练以充分验证韧性。",
      ],
    };
  }

  return {
    executiveReviews: {
      cfo: overBudget
        ? `Projected spend of $${metrics.estimatedMonthlyCostUsd.toLocaleString()}/mo breaches the $${scenario.targets.maxMonthlyCostUsd.toLocaleString()} cap. Introduce Semantic Cache and LLM Router to shift simple queries off Flagship LLM before budget sign-off.`
        : `Strong unit economics at $${metrics.estimatedMonthlyCostUsd.toLocaleString()}/mo (within the $${scenario.targets.maxMonthlyCostUsd.toLocaleString()} budget). Token ROI is well-positioned for executive approval.`,
      ciso: leakBad
        ? `Compliance blocker: ${metrics.securityLeakRatePct}% PII/Prompt Injection exposure exceeds the ${scenario.targets.maxSecurityLeakPct}% ceiling. Deploy AI Guardrails in Strict mode upstream of all LLM endpoints.`
        : `Security posture meets enterprise compliance (${metrics.securityLeakRatePct}% leak rate). Maintain Strict AI Guardrails and periodic Injection Wave drills in production.`,
      chiefArchitect: `Overall Grade ${scores.grade} (${scores.overallScore}/100). ${hasCache ? "Semantic Cache is actively reducing inference load." : "No Semantic Cache is present, increasing downstream pressure."} ${hasFallback ? "Fallback Breaker mitigates single-point model throttling." : "No Fallback Circuit Breaker is configured, leaving a SPOF under primary LLM rate limits."}`,
    },
    keyTakeaways: [
      `P99 latency at ${metrics.p99LatencyMs}ms (TTFT ${metrics.ttftMs}ms) — Performance score ${scores.dimensions.performance}/100.`,
      `Estimated monthly cost $${metrics.estimatedMonthlyCostUsd.toLocaleString()}/mo with ${metrics.cacheHitRatePct}% Semantic Cache hit rate.`,
      metrics.summary?.chaosTested
        ? `Chaos Drills executed; minimum availability held at ${metrics.summary.minAvailabilityPct}%.`
        : "Run 3x Traffic Spike and LLM Rate Limit Chaos Drills to validate production resilience.",
    ],
  };
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const scenario = body.scenario as ScenarioBrief;
    const nodes = (body.nodes ?? []) as ArchNode[];
    const edges = (body.edges ?? []) as ArchEdge[];
    const metrics = body.metrics as SimulationMetrics;
    const scores = body.scores as {
      overallScore: number;
      grade: ARBReport["grade"];
      dimensions: ARBReport["dimensions"];
    };
    const locale: "en" | "zh" = body.locale === "zh" ? "zh" : "en";
    const preferredProvider = body.preferredProvider === "deepseek" ? "deepseek" : "xiaomi-mimo";
    const allowBackup = body.allowBackup !== false;

    if (!scenario || !metrics || !scores) {
      return NextResponse.json({ error: "Missing scenario, metrics, or scores" }, { status: 400 });
    }

    const langRule =
      locale === "zh"
        ? "Write executiveReviews and keyTakeaways in sharp, realistic Chinese executive prose (keep technical terms like P99, TTFT, Token, ROI, PII, Prompt Injection, SPOF, RAG, Semantic Cache, LLM Router, Fallback Breaker, Chaos in English)."
        : "Write executiveReviews and keyTakeaways in sharp, realistic enterprise executive English.";

    const topology = {
      nodes: nodes.map((n) => ({ type: n.data.type, config: n.data.config, status: n.data.telemetry?.status })),
      edgesCount: edges.length,
    };

    const { data, source, model } = await callStructuredLLM({
      system: `You are an Enterprise Architecture Review Board (ARB) panel consisting of a CFO, CISO, and Chief Architect evaluating a GenAI architecture simulation.
The objective scores have ALREADY been calculated deterministically — do NOT contradict them; explain them sharply from each executive persona's perspective.
${langRule}
Return JSON with exact keys:
{
  "executiveReviews": { "cfo": string (2-3 sentences), "ciso": string (2-3 sentences), "chiefArchitect": string (2-3 sentences) },
  "keyTakeaways": string[] (3 concise bullet takeaways)
}`,
      prompt: JSON.stringify({ scenario, topology, metrics, scores }),
      schema: ArbOutputSchema,
      fallback: () => buildFallbackArb(scenario, nodes, metrics, scores, locale),
      preferredProvider,
      allowBackup,
    });

    return NextResponse.json({ ...data, source, model });
  } catch (err) {
    console.error("[/api/arb/evaluate] error:", err);
    return NextResponse.json({ error: "Failed to generate ARB evaluation" }, { status: 500 });
  }
}
