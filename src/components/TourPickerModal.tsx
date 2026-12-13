"use client";

import { BookOpen, Compass, Play, X } from "lucide-react";
import { SCENARIO_TUTORIALS } from "@/data/tutorials";
import { t } from "@/lib/i18n";
import { useArchSimStore } from "@/store/useArchSimStore";

export function TourPickerModal() {
  const { locale, tourPickerOpen, setTourPickerOpen, startTutorial } = useArchSimStore();

  if (!tourPickerOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(9, 9, 11, 0.5)", backdropFilter: "blur(3px)" }}
      onClick={() => setTourPickerOpen(false)}
    >
      <div
        className="w-full max-w-xl rounded-2xl border p-5 shadow-2xl space-y-4"
        style={{ background: "var(--bg-panel)", borderColor: "var(--border-strong)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span
              className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ background: "var(--brand-soft)", color: "var(--brand-text)" }}
            >
              <Compass className="w-4 h-4" />
            </span>
            <div>
              <h3 className="text-sm font-semibold">{t(locale, "tutorialPickerTitle")}</h3>
              <p className="text-[11px] mt-0.5" style={{ color: "var(--text-muted)" }}>
                {t(locale, "tutorialPickerDesc")}
              </p>
            </div>
          </div>
          <button
            onClick={() => setTourPickerOpen(false)}
            className="p-1 rounded-md cursor-pointer"
            style={{ color: "var(--text-muted)" }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2.5">
          {SCENARIO_TUTORIALS.map((tour, idx) => (
            <div
              key={tour.scenarioId}
              className="p-3.5 rounded-xl border flex items-center justify-between gap-4 transition-colors"
              style={{ background: "var(--bg-canvas)", borderColor: "var(--border-main)" }}
            >
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className="w-5 h-5 rounded-full text-[11px] font-mono font-semibold flex items-center justify-center shrink-0"
                    style={{ background: "var(--brand)", color: "#FFFFFF" }}
                  >
                    {idx + 1}
                  </span>
                  <span className="text-xs font-semibold">
                    {locale === "zh" ? tour.nameZh : tour.nameEn}
                  </span>
                  <span
                    className="px-2 py-0.5 rounded-full text-[10px] font-mono"
                    style={{ background: "var(--brand-soft)", color: "var(--brand-text)" }}
                  >
                    {locale === "zh" ? tour.badgeZh : tour.badgeEn}
                  </span>
                </div>
                <p className="text-[11px] leading-relaxed pl-7" style={{ color: "var(--text-secondary)" }}>
                  {locale === "zh" ? tour.summaryZh : tour.summaryEn}
                </p>
              </div>

              <button
                onClick={() => startTutorial(tour.scenarioId)}
                className="px-3 py-2 rounded-lg text-xs font-semibold text-white flex items-center gap-1.5 shrink-0 cursor-pointer transition-opacity hover:opacity-90"
                style={{ background: "var(--brand)" }}
              >
                <Play className="w-3 h-3 fill-current" />
                <span>{t(locale, "startTour")}</span>
              </button>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between pt-1 text-[11px]" style={{ color: "var(--text-muted)" }}>
          <span className="flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5" />
            {locale === "zh"
              ? "提示：引导过程中高亮区域保持完全可点击，可边看边操作。"
              : "Tip: Highlighted areas stay 100% interactive while you follow each step."}
          </span>
          <button
            onClick={() => setTourPickerOpen(false)}
            className="px-3 py-1 rounded-md border cursor-pointer"
            style={{
              background: "var(--bg-subtle)",
              borderColor: "var(--border-main)",
              color: "var(--text-primary)",
            }}
          >
            {t(locale, "close")}
          </button>
        </div>
      </div>
    </div>
  );
}
