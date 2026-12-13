"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, Sparkles, Wand2, X } from "lucide-react";
import { SCENARIO_TUTORIALS } from "@/data/tutorials";
import { t } from "@/lib/i18n";
import { useArchSimStore } from "@/store/useArchSimStore";

interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export function TourOverlay() {
  const {
    locale,
    activeTutorialId,
    tutorialStepIndex,
    nextTutorialStep,
    prevTutorialStep,
    closeTutorial,
    applyOptimizedTopology,
  } = useArchSimStore();

  const cardRef = useRef<HTMLDivElement | null>(null);
  const [rect, setRect] = useState<Rect | null>(null);
  const [cardSize, setCardSize] = useState({ w: 360, h: 280 });
  const [viewport, setViewport] = useState({ w: 1280, h: 800 });

  const tutorial = SCENARIO_TUTORIALS.find((tu) => tu.scenarioId === activeTutorialId);
  const step = tutorial?.steps[tutorialStepIndex];

  useEffect(() => {
    if (!step) {
      setRect(null);
      return;
    }

    const measure = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
      const el = document.querySelector(`[data-tour="${step.target}"]`);
      if (el) {
        const r = el.getBoundingClientRect();
        setRect({
          top: Math.max(0, r.top - 4),
          left: Math.max(0, r.left - 4),
          width: r.width + 8,
          height: r.height + 8,
        });
      } else {
        setRect(null);
      }
    };

    measure();
    const timer = setTimeout(measure, 120);
    window.addEventListener("resize", measure);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", measure);
    };
  }, [step]);

  useLayoutEffect(() => {
    if (!cardRef.current) return;
    const r = cardRef.current.getBoundingClientRect();
    if (r.height > 0 && (Math.abs(r.height - cardSize.h) > 2 || Math.abs(r.width - cardSize.w) > 2)) {
      setCardSize({ w: r.width, h: r.height });
    }
  }, [step, locale, tutorialStepIndex, cardSize.h, cardSize.w]);

  if (!tutorial || !step) return null;

  const isFirst = tutorialStepIndex === 0;
  const isLast = tutorialStepIndex === tutorial.steps.length - 1;

  const pad = 16;
  const cardW = cardSize.w || 360;
  const cardH = cardSize.h || 280;

  let cardTop = Math.max(76, (viewport.h - cardH) / 2);
  let cardLeft = Math.max(pad, (viewport.w - cardW) / 2);

  if (rect) {
    const spaceTop = rect.top;
    const spaceBottom = viewport.h - (rect.top + rect.height);
    const spaceRight = viewport.w - (rect.left + rect.width);
    const spaceLeft = rect.left;

    // For bottom-floating bars (like chaos-bar), strongly prefer placing directly above
    const preferAbove = step.target === "chaos-bar" || rect.top > viewport.h * 0.65;

    if (preferAbove && spaceTop >= cardH + pad * 2) {
      cardTop = rect.top - cardH - 16;
      cardLeft = rect.left + rect.width / 2 - cardW / 2;
    } else if (spaceRight >= cardW + 24) {
      cardLeft = rect.left + rect.width + 16;
      cardTop = rect.top;
    } else if (spaceLeft >= cardW + 24) {
      cardLeft = rect.left - cardW - 16;
      cardTop = rect.top;
    } else if (spaceBottom >= cardH + 24) {
      cardTop = rect.top + rect.height + 16;
      cardLeft = rect.left + rect.width / 2 - cardW / 2;
    } else if (spaceTop >= cardH + 24) {
      cardTop = rect.top - cardH - 16;
      cardLeft = rect.left + rect.width / 2 - cardW / 2;
    }
  }

  // Hard viewport clamping so Back / Next buttons are ALWAYS 100% visible
  cardTop = Math.min(Math.max(pad, cardTop), Math.max(pad, viewport.h - cardH - pad));
  cardLeft = Math.min(Math.max(pad, cardLeft), Math.max(pad, viewport.w - cardW - pad));

  const maskColor = "rgba(9, 9, 11, 0.45)";

  return (
    <div className="fixed inset-0 z-40 pointer-events-none">
      {/* 4-Panel Spotlight Cutout — target element stays 100% clickable! */}
      {rect && (
        <>
          <div
            className="fixed left-0 top-0 right-0 pointer-events-auto transition-all duration-200"
            style={{ height: rect.top, background: maskColor }}
          />
          <div
            className="fixed left-0 pointer-events-auto transition-all duration-200"
            style={{
              top: rect.top,
              width: rect.left,
              height: rect.height,
              background: maskColor,
            }}
          />
          <div
            className="fixed right-0 pointer-events-auto transition-all duration-200"
            style={{
              top: rect.top,
              left: rect.left + rect.width,
              height: rect.height,
              background: maskColor,
            }}
          />
          <div
            className="fixed left-0 bottom-0 right-0 pointer-events-auto transition-all duration-200"
            style={{ top: rect.top + rect.height, background: maskColor }}
          />

          {/* Glowing Spotlight Ring */}
          <div
            className="fixed rounded-xl pointer-events-none transition-all duration-200"
            style={{
              top: rect.top,
              left: rect.left,
              width: rect.width,
              height: rect.height,
              boxShadow: "0 0 0 2.5px #2563EB, 0 0 0 6px rgba(37, 99, 235, 0.25)",
            }}
          />
        </>
      )}

      {/* Floating Interactive Guide Card */}
      <div
        ref={cardRef}
        className="fixed z-50 w-[360px] max-w-[calc(100vw-32px)] max-h-[calc(100vh-32px)] overflow-y-auto rounded-2xl border p-4 shadow-2xl pointer-events-auto space-y-3 transition-all duration-200"
        style={{
          top: cardTop,
          left: cardLeft,
          background: "var(--bg-panel)",
          borderColor: "var(--brand)",
        }}
      >
        {/* Header & Progress */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className="px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold"
              style={{ background: "var(--brand)", color: "#FFFFFF" }}
            >
              {t(locale, "stepOf")} {tutorialStepIndex + 1} / {tutorial.steps.length}
            </span>
            <span className="text-[11px] truncate max-w-[170px]" style={{ color: "var(--text-muted)" }}>
              {locale === "zh" ? tutorial.nameZh : tutorial.nameEn}
            </span>
          </div>
          <button
            onClick={closeTutorial}
            className="p-1 rounded-md cursor-pointer"
            style={{ color: "var(--text-muted)" }}
            title={t(locale, "exitTour")}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Step Progress Dots */}
        <div className="flex items-center gap-1">
          {tutorial.steps.map((s, idx) => (
            <div
              key={s.id}
              className="h-1 flex-1 rounded-full transition-colors"
              style={{
                background:
                  idx <= tutorialStepIndex ? "var(--brand)" : "var(--border-main)",
              }}
            />
          ))}
        </div>

        {/* Title & Body */}
        <div className="space-y-1.5">
          <h4 className="text-sm font-semibold">
            {locale === "zh" ? step.titleZh : step.titleEn}
          </h4>
          <p className="text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>
            {locale === "zh" ? step.bodyZh : step.bodyEn}
          </p>
        </div>

        {/* Action Hint Pill */}
        <div
          className="p-2.5 rounded-lg border text-[11px] flex items-start gap-2"
          style={{
            background: "var(--brand-soft)",
            borderColor: "var(--border-main)",
            color: "var(--brand-text)",
          }}
        >
          <Sparkles className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>{locale === "zh" ? step.actionHintZh : step.actionHintEn}</span>
        </div>

        {/* Optional One-Click Reference Architecture Helper */}
        {step.canAutoApplyTopology && (
          <button
            onClick={() => applyOptimizedTopology(tutorial.scenarioId)}
            className="w-full py-2 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-opacity hover:opacity-90"
            style={{
              background: "var(--emerald-bg)",
              borderColor: "var(--emerald-border)",
              color: "var(--emerald-text)",
            }}
          >
            <Wand2 className="w-3.5 h-3.5" />
            <span>{t(locale, "applyOptimalBtn")}</span>
          </button>
        )}

        {/* Footer Navigation */}
        <div className="flex items-center justify-between pt-1">
          <button
            onClick={prevTutorialStep}
            disabled={isFirst}
            className="px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            style={{
              background: "var(--bg-subtle)",
              borderColor: "var(--border-main)",
              color: "var(--text-primary)",
            }}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{t(locale, "prevStep")}</span>
          </button>

          <button
            onClick={nextTutorialStep}
            className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
            style={{ background: isLast ? "#10B981" : "var(--brand)" }}
          >
            {isLast ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{t(locale, "finishTour")}</span>
              </>
            ) : (
              <>
                <span>{t(locale, "nextStep")}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
