"use client";

import { AlertCircle, Lightbulb, Loader2, Sparkles, TrendingUp, Wrench, X } from "lucide-react";
import { t } from "@/lib/i18n";
import { useArchSimStore } from "@/store/useArchSimStore";

export function HintModal() {
  const {
    locale,
    hintModalOpen,
    isFetchingHint,
    latestHint,
    hintsRemaining,
    setHintModalOpen,
  } = useArchSimStore();

  if (!hintModalOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(9, 9, 11, 0.5)", backdropFilter: "blur(3px)" }}
      onClick={() => !isFetchingHint && setHintModalOpen(false)}
    >
      <div
        className="w-full max-w-md rounded-2xl border p-5 shadow-2xl space-y-4"
        style={{ background: "var(--bg-panel)", borderColor: "var(--border-strong)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span
              className="w-7 h-7 rounded-lg flex items-center justify-center"
              style={{ background: "var(--amber-bg)", color: "var(--amber-text)" }}
            >
              <Lightbulb className="w-4 h-4" />
            </span>
            <div>
              <h3 className="text-sm font-semibold">{t(locale, "hintModalTitle")}</h3>
              <div className="text-[11px] font-mono" style={{ color: "var(--text-muted)" }}>
                {t(locale, "hints")}: {hintsRemaining}/3
              </div>
            </div>
          </div>
          <button
            onClick={() => !isFetchingHint && setHintModalOpen(false)}
            className="p-1 rounded-md cursor-pointer"
            style={{ color: "var(--text-muted)" }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isFetchingHint ? (
          <div
            className="py-10 flex flex-col items-center justify-center gap-2.5 text-xs"
            style={{ color: "var(--text-secondary)" }}
          >
            <Loader2 className="w-5 h-5 animate-spin" style={{ color: "var(--brand)" }} />
            <span>{t(locale, "hintLoading")}</span>
          </div>
        ) : !latestHint ? (
          <div
            className="p-4 rounded-xl border text-xs text-center"
            style={{
              background: "var(--bg-canvas)",
              borderColor: "var(--border-main)",
              color: "var(--text-secondary)",
            }}
          >
            {t(locale, "hintExhausted")}
          </div>
        ) : (
          <div className="space-y-2.5 text-xs">
            <div
              className="p-3 rounded-xl border space-y-1"
              style={{
                background: "var(--rose-bg)",
                borderColor: "var(--rose-border)",
                color: "var(--rose-text)",
              }}
            >
              <div className="font-semibold flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>{t(locale, "hintIssue")}</span>
              </div>
              <p className="leading-relaxed">{latestHint.issueIdentified}</p>
            </div>

            <div
              className="p-3 rounded-xl border space-y-1"
              style={{
                background: "var(--bg-canvas)",
                borderColor: "var(--border-main)",
                color: "var(--text-primary)",
              }}
            >
              <div className="font-semibold flex items-center gap-1.5" style={{ color: "var(--brand-text)" }}>
                <Wrench className="w-3.5 h-3.5" />
                <span>{t(locale, "hintAction")}</span>
              </div>
              <p className="leading-relaxed">{latestHint.suggestedAction}</p>
            </div>

            <div
              className="p-3 rounded-xl border space-y-1"
              style={{
                background: "var(--emerald-bg)",
                borderColor: "var(--emerald-border)",
                color: "var(--emerald-text)",
              }}
            >
              <div className="font-semibold flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5" />
                <span>{t(locale, "hintImpact")}</span>
              </div>
              <p className="leading-relaxed">{latestHint.expectedImpact}</p>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono border"
                style={{
                  background: "var(--bg-subtle)",
                  borderColor: "var(--border-main)",
                  color: "var(--text-muted)",
                }}
              >
                <Sparkles className="w-2.5 h-2.5" />
                {latestHint.source === "live-ai"
                  ? `${t(locale, "liveAiBadge")} · ${latestHint.model ?? ""}`
                  : t(locale, "fallbackBadge")}
              </span>
              <button
                onClick={() => setHintModalOpen(false)}
                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer"
                style={{ background: "var(--brand)" }}
              >
                {t(locale, "close")}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
