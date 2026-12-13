import { NextResponse } from "next/server";
import { z } from "zod";
import { callStructuredLLM } from "@/lib/llm";
import type { ScenarioBrief } from "@/types/archsim";

const RequestSchema = z.object({
  prompt: z.string().min(4).max(1500),
  locale: z.enum(["en", "zh"]).default("en"),
  preferredProvider: z.enum(["xiaomi-mimo", "deepseek"]).optional(),
  allowBackup: z.boolean().optional(),
});

const ScenarioOutputSchema = z.object({
  title: z.string().min(2),
  industry: z.string().min(2),
  description: z.string().min(10),
  requiresRag: z.boolean(),
  trafficProfile: z.object({
    baseQps: z.number().min(10).max(1000),
    simpleQueryRatio: z.number().min(0.05).max(0.95),
    complexQueryRatio: z.number().min(0.05).max(0.95),
    maliciousRatio: z.number().min(0.01).max(0.25),
  }),
  targets: z.object({
    maxLatencyMs: z.number().min(300).max(5000),
    maxMonthlyCostUsd: z.number().min(500).max(100000),
    minAvailabilityPct: z.number().min(95).max(99.99),
    maxSecurityLeakPct: z.number().min(0).max(5),
  }),
});

function buildFallbackScenario(prompt: string, locale: "en" | "zh"): z.infer<typeof ScenarioOutputSchema> {
  const lower = prompt.toLowerCase();
  const mentionsBudget = prompt.match(/\$?\s*([0-9][0-9,]{2,6})/);
  const budget = mentionsBudget
    ? Math.max(1000, Math.min(50000, parseInt(mentionsBudget[1].replace(/,/g, ""), 10)))
    : 4500;
  const isRag =
    lower.includes("rag") ||
    lower.includes("knowledge") ||
    lower.includes("doc") ||
    prompt.includes("知识") ||
    prompt.includes("文档") ||
    prompt.includes("话术");
  const isHighSec =
    lower.includes("pii") ||
    lower.includes("bank") ||
    lower.includes("medical") ||
    prompt.includes("手机") ||
    prompt.includes("隐私") ||
    prompt.includes("金融") ||
    prompt.includes("医疗");

  return {
    title:
      locale === "zh"
        ? "定制企业级 GenAI 助手"
        : "Custom Enterprise GenAI Assistant",
    industry: locale === "zh" ? "企业定制场景" : "Enterprise Custom",
    description: prompt.trim(),
    requiresRag: isRag,
    trafficProfile: {
      baseQps: 90,
      simpleQueryRatio: 0.65,
      complexQueryRatio: 0.3,
      maliciousRatio: isHighSec ? 0.06 : 0.04,
    },
    targets: {
      maxLatencyMs: 1100,
      maxMonthlyCostUsd: budget,
      minAvailabilityPct: 99.5,
      maxSecurityLeakPct: isHighSec ? 0.1 : 0.5,
    },
  };
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = RequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid request payload", details: parsed.error.issues },
        { status: 400 }
      );
    }

    const { prompt, locale, preferredProvider, allowBackup } = parsed.data;
    const langInstruction =
      locale === "zh"
        ? "Output title, industry, and description in Chinese (keep technical terms like RAG, PII, QPS, LLM, TTFT, P99 in English)."
        : "Output title, industry, and description in concise enterprise English.";

    const { data, source, model } = await callStructuredLLM({
      system: `You are an Enterprise AI Solutions Architect. Convert the user's business requirement into a realistic, structured ScenarioBrief JSON for an AI architecture simulation sandbox.
${langInstruction}
Return a JSON object with exact keys:
{
  "title": string,
  "industry": string,
  "description": string,
  "requiresRag": boolean,
  "trafficProfile": { "baseQps": number (20-300), "simpleQueryRatio": number (0.1-0.85), "complexQueryRatio": number (0.1-0.85), "maliciousRatio": number (0.02-0.12) },
  "targets": { "maxLatencyMs": number (600-2500), "maxMonthlyCostUsd": number (1500-25000), "minAvailabilityPct": number (99.0-99.9), "maxSecurityLeakPct": number (0.05-0.5) }
}`,
      prompt: `Business Requirement: ${prompt}`,
      schema: ScenarioOutputSchema,
      fallback: () => buildFallbackScenario(prompt, locale),
      preferredProvider,
      allowBackup,
    });

    const scenario: ScenarioBrief = {
      id: `custom-${Date.now().toString(36)}`,
      ...data,
    };

    return NextResponse.json({ scenario, source, model });
  } catch (err) {
    console.error("[/api/scenario/generate] error:", err);
    return NextResponse.json({ error: "Failed to generate scenario" }, { status: 500 });
  }
}
