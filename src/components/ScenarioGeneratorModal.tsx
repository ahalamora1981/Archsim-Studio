"use client";

import { useState } from "react";
import { Loader2, Sparkles, X } from "lucide-react";
import { t } from "@/lib/i18n";
import { useArchSimStore } from "@/store/useArchSimStore";

const QUICK_PROMPTS = {
  en: [
    "Real-time sales copilot for 5,000 reps, monthly budget under $3,000, zero leakage of customer phone numbers.",
    "Healthcare clinical trial RAG assistant for 800 doctors, strict HIPAA/PII protection, P99 under 1.4s.",
    "Global customer support triage bot handling 220 QPS during peak launches, low latency under 900ms.",
  ],
  zh: [
    "给 5000 名销售做一个实时话术助手，月预算不超过 $3000，绝不能泄露客户手机号。",
    "面向 800 名医生的医疗临床知识库 RAG 助手，严格零 PII 泄露，P99 延迟低于 1.4 秒。",
    "全球电商客服分诊机器人，高峰期 220 QPS，要求延迟低于 900ms 且严控 Token 账单。",
  ],
};

export function ScenarioGeneratorModal() {
  const {
    locale,
    scenarioModalOpen,
    isGeneratingScenario,
    setScenarioModalOpen,
    generateCustomScenario,
  } = useArchSimStore();

  const [prompt, setPrompt] = useState("");

  if (!scenarioModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || isGeneratingScenario) return;
    await generateCustomScenario(prompt.trim());
    setPrompt("");
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(9, 9, 11, 0.5)", backdropFilter: "blur(3px)" }}
      onClick={() => !isGeneratingScenario && setScenarioModalOpen(false)}
    >
      <div
        className="w-full max-w-lg rounded-2xl border p-5 shadow-2xl space-y-4"
        style={{ background: "var(--bg-panel)", borderColor: "var(--border-strong)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span
              className="w-7 h-7 rounded-lg flex items-center justify-center"
              style={{ background: "var(--brand-soft)", color: "var(--brand-text)" }}
            >
              <Sparkles className="w-4 h-4" />
            </span>
            <h3 className="text-sm font-semibold">{t(locale, "scenarioModalTitle")}</h3>
          </div>
          <button
            onClick={() => !isGeneratingScenario && setScenarioModalOpen(false)}
            className="p-1 rounded-md cursor-pointer"
            style={{ color: "var(--text-muted)" }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>
          {t(locale, "scenarioModalDesc")}
        </p>

        <form onSubmit={handleSubmit} className="space-y-3">
          <textarea
            rows={4}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={t(locale, "scenarioPlaceholder")}
            className="w-full rounded-xl border p-3 text-xs leading-relaxed outline-none resize-none"
            style={{
              background: "var(--bg-canvas)",
              borderColor: "var(--border-strong)",
              color: "var(--text-primary)",
            }}
          />

          <div className="space-y-1.5">
            <div className="text-[11px] font-medium" style={{ color: "var(--text-muted)" }}>
              {locale === "zh" ? "快速示例" : "Quick Examples"}
            </div>
            <div className="flex flex-col gap-1.5">
              {QUICK_PROMPTS[locale].map((ex, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setPrompt(ex)}
                  className="text-left text-[11px] px-2.5 py-1.5 rounded-lg border cursor-pointer transition-colors truncate"
                  style={{
                    background: "var(--bg-subtle)",
                    borderColor: "var(--border-main)",
                    color: "var(--text-secondary)",
                  }}
                >
                  {ex}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setScenarioModalOpen(false)}
              disabled={isGeneratingScenario}
              className="px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer"
              style={{
                background: "var(--bg-panel)",
                borderColor: "var(--border-main)",
                color: "var(--text-secondary)",
              }}
            >
              {t(locale, "close")}
            </button>
            <button
              type="submit"
              disabled={!prompt.trim() || isGeneratingScenario}
              className="px-4 py-1.5 rounded-lg text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              style={{ background: "var(--brand)" }}
            >
              {isGeneratingScenario ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>{t(locale, "generatingScenario")}</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{t(locale, "generateScenarioBtn")}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
