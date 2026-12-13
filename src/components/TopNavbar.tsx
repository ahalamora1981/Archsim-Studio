"use client";

import { BookOpen, Compass, Lightbulb, Moon, Play, Save, Settings, Sparkles, Square, Sun } from "lucide-react";
import { useArchSimStore } from "@/store/useArchSimStore";
import { t } from "@/lib/i18n";
import { MonolithLogo } from "./MonolithLogo";

export function TopNavbar() {
  const {
    locale,
    theme,
    scenarios,
    activeScenarioId,
    hintsRemaining,
    isRunning,
    hasSimulated,
    metrics,
    snapshots,
    toggleLocale,
    toggleTheme,
    selectScenario,
    startSimulation,
    stopSimulation,
    saveSnapshot,
    setScenarioModalOpen,
    setTourPickerOpen,
    setManualModalOpen,
    setSettingsModalOpen,
    requestAiHint,
  } = useArchSimStore();

  const activeScenario = scenarios.find((s) => s.id === activeScenarioId) ?? scenarios[0];
  const scenarioSnapCount = snapshots.filter((sn) => sn.scenarioId === activeScenarioId).length;

  return (
    <header
      className="h-16 shrink-0 flex items-center justify-between px-4 gap-3 border-b select-none"
      style={{ background: "var(--bg-panel)", borderColor: "var(--border-main)" }}
    >
      {/* Left: Brand + Scenario Switcher */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex items-center gap-2.5 shrink-0">
          <MonolithLogo size={32} />
          <div className="leading-tight">
            <div className="text-sm font-semibold tracking-tight">ArchSim Studio</div>
            <div className="text-[11px]" style={{ color: "var(--text-muted)" }}>
              {t(locale, "subtitle")}
            </div>
          </div>
        </div>

        <div className="h-6 w-px shrink-0" style={{ background: "var(--border-main)" }} />

        <div className="flex items-center gap-1.5 min-w-0">
          <select
            value={activeScenarioId}
            onChange={(e) => selectScenario(e.target.value)}
            className="text-xs font-medium rounded-md px-2.5 py-1.5 border outline-none cursor-pointer max-w-[230px] truncate"
            style={{
              background: "var(--bg-subtle)",
              borderColor: "var(--border-main)",
              color: "var(--text-primary)",
            }}
          >
            {scenarios.map((sc) => (
              <option key={sc.id} value={sc.id}>
                {locale === "zh" && sc.titleZh ? sc.titleZh : sc.title}
              </option>
            ))}
          </select>

          <button
            onClick={() => setScenarioModalOpen(true)}
            className="text-xs px-2.5 py-1.5 rounded-md border font-medium flex items-center gap-1.5 cursor-pointer shrink-0 transition-opacity hover:opacity-90"
            style={{
              borderColor: "var(--border-main)",
              color: "var(--brand-text)",
              background: "var(--brand-soft)",
            }}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{t(locale, "aiBrief")}</span>
          </button>

          <button
            onClick={() => setTourPickerOpen(true)}
            className="text-xs px-2.5 py-1.5 rounded-md border font-medium flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
            style={{
              borderColor: "var(--border-main)",
              color: "var(--text-primary)",
              background: "var(--bg-subtle)",
            }}
            title={t(locale, "tutorialPickerTitle")}
          >
            <Compass className="w-3.5 h-3.5" style={{ color: "var(--brand-text)" }} />
            <span className="hidden lg:inline">{t(locale, "tutorialsBtn")}</span>
          </button>

          <button
            onClick={() => setManualModalOpen(true)}
            className="text-xs px-2.5 py-1.5 rounded-md border font-medium flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
            style={{
              borderColor: "var(--border-main)",
              color: "var(--text-primary)",
              background: "var(--bg-subtle)",
            }}
            title={t(locale, "manualTitle")}
          >
            <BookOpen className="w-3.5 h-3.5" style={{ color: "var(--emerald-text)" }} />
            <span className="hidden lg:inline">{t(locale, "manualBtn")}</span>
          </button>
        </div>
      </div>

      {/* Center: 4 Live KPI Capsules */}
      <div className="hidden xl:flex items-center gap-2">
        <KpiCapsule
          label="P99"
          value={
            hasSimulated
              ? `${metrics.p99LatencyMs.toLocaleString()} ms`
              : `≤ ${activeScenario.targets.maxLatencyMs} ms`
          }
          state={
            !hasSimulated
              ? "idle"
              : metrics.p99LatencyMs <= activeScenario.targets.maxLatencyMs
                ? "pass"
                : "fail"
          }
        />
        <KpiCapsule
          label={t(locale, "kpiCost")}
          value={
            hasSimulated
              ? `$${metrics.estimatedMonthlyCostUsd.toLocaleString()}/mo`
              : `≤ $${activeScenario.targets.maxMonthlyCostUsd.toLocaleString()}`
          }
          state={
            !hasSimulated
              ? "idle"
              : metrics.estimatedMonthlyCostUsd <= activeScenario.targets.maxMonthlyCostUsd
                ? "pass"
                : "fail"
          }
        />
        <KpiCapsule
          label={t(locale, "kpiAvail")}
          value={
            hasSimulated
              ? `${metrics.successRatePct}%`
              : `≥ ${activeScenario.targets.minAvailabilityPct}%`
          }
          state={
            !hasSimulated
              ? "idle"
              : metrics.successRatePct >= activeScenario.targets.minAvailabilityPct
                ? "pass"
                : "fail"
          }
        />
        <KpiCapsule
          label={t(locale, "kpiLeak")}
          value={
            hasSimulated
              ? `${metrics.securityLeakRatePct}%`
              : `≤ ${activeScenario.targets.maxSecurityLeakPct}%`
          }
          state={
            !hasSimulated
              ? "idle"
              : metrics.securityLeakRatePct <= activeScenario.targets.maxSecurityLeakPct
                ? "pass"
                : "fail"
          }
        />
      </div>

      {/* Right: Primary Actions + Locale + Theme */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          data-tour="btn-run"
          onClick={() => (isRunning ? stopSimulation() : startSimulation())}
          className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer shadow-sm transition-opacity hover:opacity-90"
          style={{ background: isRunning ? "#EF4444" : "var(--brand)" }}
        >
          {isRunning ? <Square className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
          <span>{isRunning ? t(locale, "stopSim") : t(locale, "runSim")}</span>
        </button>

        <button
          data-tour="btn-snapshot"
          onClick={() => saveSnapshot()}
          className="px-2.5 py-1.5 rounded-lg text-xs font-medium border flex items-center gap-1.5 cursor-pointer transition-colors"
          style={{
            background: "var(--bg-panel)",
            borderColor: "var(--border-main)",
            color: "var(--text-primary)",
          }}
        >
          <Save className="w-3.5 h-3.5" />
          <span className="hidden md:inline">{t(locale, "snapshot")}</span>
          {scenarioSnapCount > 0 && (
            <span
              className="px-1.5 py-0.2 rounded-full text-[10px] font-mono"
              style={{ background: "var(--brand-soft)", color: "var(--brand-text)" }}
            >
              {scenarioSnapCount}
            </span>
          )}
        </button>

        <button
          data-tour="btn-hint"
          onClick={() => requestAiHint()}
          disabled={hintsRemaining <= 0}
          className="px-2.5 py-1.5 rounded-lg text-xs font-medium border flex items-center gap-1.5 cursor-pointer transition-opacity hover:opacity-90 disabled:opacity-45 disabled:cursor-not-allowed"
          style={{
            background: "var(--amber-bg)",
            borderColor: "var(--amber-border)",
            color: "var(--amber-text)",
          }}
        >
          <Lightbulb className="w-3.5 h-3.5" />
          <span>
            {t(locale, "hints")} ({hintsRemaining}/3)
          </span>
        </button>

        <div className="h-5 w-px" style={{ background: "var(--border-main)" }} />

        <button
          onClick={toggleLocale}
          className="px-2 py-1.5 rounded-md text-xs font-mono font-semibold border cursor-pointer"
          style={{
            background: "var(--bg-subtle)",
            borderColor: "var(--border-main)",
            color: "var(--text-primary)",
          }}
          title="Switch Language (EN / ZH)"
        >
          {locale.toUpperCase()}
        </button>

        <button
          onClick={toggleTheme}
          className="p-1.5 rounded-md border cursor-pointer flex items-center justify-center"
          style={{
            background: "var(--bg-subtle)",
            borderColor: "var(--border-main)",
            color: "var(--text-primary)",
          }}
          title="Toggle Light / Dark Theme"
        >
          {theme === "light" ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
        </button>

        <button
          onClick={() => setSettingsModalOpen(true)}
          className="p-1.5 rounded-md border cursor-pointer flex items-center justify-center"
          style={{
            background: "var(--bg-subtle)",
            borderColor: "var(--border-main)",
            color: "var(--text-primary)",
          }}
          title={locale === "zh" ? "系统设置" : "Settings"}
        >
          <Settings className="w-3.5 h-3.5" />
        </button>
      </div>
    </header>
  );
}

function KpiCapsule({
  label,
  value,
  state,
}: {
  label: string;
  value: string;
  state: "idle" | "pass" | "fail";
}) {
  const styles =
    state === "pass"
      ? {
          background: "var(--emerald-bg)",
          borderColor: "var(--emerald-border)",
          color: "var(--emerald-text)",
          dot: "#10B981",
        }
      : state === "fail"
        ? {
            background: "var(--rose-bg)",
            borderColor: "var(--rose-border)",
            color: "var(--rose-text)",
            dot: "#EF4444",
          }
        : {
            background: "var(--bg-subtle)",
            borderColor: "var(--border-main)",
            color: "var(--text-primary)",
            dot: "#94A3B8",
          };

  return (
    <div
      className="flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs"
      style={{
        background: styles.background,
        borderColor: styles.borderColor,
        color: styles.color,
      }}
    >
      <span className="w-2 h-2 rounded-full shrink-0" style={{ background: styles.dot }} />
      <span style={{ color: state === "idle" ? "var(--text-secondary)" : styles.color }}>{label}</span>
      <span className="font-mono font-semibold tabular-nums">{value}</span>
    </div>
  );
}
