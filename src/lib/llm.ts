import { createOpenAI } from "@ai-sdk/openai";
import { generateText } from "ai";
import type { z } from "zod";

export type PreferredLLMProvider = "xiaomi-mimo" | "deepseek";

export interface LLMResult<T> {
  data: T;
  source: "live-ai" | "fallback";
  model: string;
}

interface ProviderCandidate {
  id: PreferredLLMProvider;
  label: string;
  baseURL: string;
  model: string;
  apiKey: string;
}

function extractJsonBlock(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) {
    return fenced[1].trim();
  }
  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

function getProviderCandidates(
  preferred: PreferredLLMProvider = "xiaomi-mimo",
  allowBackup = true
): ProviderCandidate[] {
  const all: ProviderCandidate[] = [];

  const primaryKey = process.env.LLM_API_KEY?.trim();
  if (primaryKey) {
    const providerId: PreferredLLMProvider =
      process.env.LLM_PROVIDER?.trim() === "deepseek" ? "deepseek" : "xiaomi-mimo";
    all.push({
      id: providerId,
      label: providerId,
      baseURL: process.env.LLM_BASE_URL?.trim() || "https://api.xiaomimimo.com/v1",
      model: process.env.LLM_MODEL?.trim() || "mimo-v2.6-flash",
      apiKey: primaryKey,
    });
  }

  const backupKey = process.env.LLM_BACKUP_API_KEY?.trim();
  if (backupKey) {
    const backupId: PreferredLLMProvider =
      process.env.LLM_BACKUP_PROVIDER?.trim() === "xiaomi-mimo" ? "xiaomi-mimo" : "deepseek";
    all.push({
      id: backupId,
      label: backupId,
      baseURL: process.env.LLM_BACKUP_BASE_URL?.trim() || "https://api.deepseek.com",
      model: process.env.LLM_BACKUP_MODEL?.trim() || "deepseek-flash",
      apiKey: backupKey,
    });
  }

  // Order so the user's preferred provider from Settings runs FIRST
  const sorted = [
    ...all.filter((c) => c.id === preferred),
    ...(allowBackup ? all.filter((c) => c.id !== preferred) : []),
  ];

  return sorted;
}

/**
 * Runtime-selectable 3-tier Live-First Failover Chain:
 *   1) User-selected Primary Live AI (default: Xiaomi MiMo, or DeepSeek)
 *   2) Backup Live AI (when allowBackup=true)
 *   3) Deterministic local rule fallback
 */
export async function callStructuredLLM<T>({
  system,
  prompt,
  schema,
  fallback,
  preferredProvider = "xiaomi-mimo",
  allowBackup = true,
}: {
  system: string;
  prompt: string;
  schema: z.ZodType<T>;
  fallback: () => T;
  preferredProvider?: PreferredLLMProvider;
  allowBackup?: boolean;
}): Promise<LLMResult<T>> {
  const candidates = getProviderCandidates(preferredProvider, allowBackup);
  const timeoutMs = Number(process.env.LLM_TIMEOUT_MS || "15000");

  for (const candidate of candidates) {
    try {
      const provider = createOpenAI({
        baseURL: candidate.baseURL,
        apiKey: candidate.apiKey,
        compatibility: "compatible",
      });

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);

      try {
        const result = await generateText({
          model: provider.chat(candidate.model),
          system: `${system}\n\nIMPORTANT: Respond with ONLY a valid JSON object matching the requested schema. Do not include markdown fences, comments, or extra prose.`,
          prompt,
          temperature: 0.35,
          abortSignal: controller.signal,
        });

        const jsonStr = extractJsonBlock(result.text);
        const parsed = JSON.parse(jsonStr);
        const validated = schema.safeParse(parsed);

        if (validated.success) {
          return {
            data: validated.data,
            source: "live-ai",
            model: candidate.model,
          };
        }
        console.warn(
          `[ArchSim LLM] Schema validation failed on ${candidate.label} (${candidate.model}):`,
          validated.error.issues
        );
      } finally {
        clearTimeout(timer);
      }
    } catch (err) {
      console.warn(
        `[ArchSim LLM] Live AI call failed on ${candidate.label} (${candidate.model}), trying next:`,
        err
      );
    }
  }

  return {
    data: fallback(),
    source: "fallback",
    model: "local-rules",
  };
}
