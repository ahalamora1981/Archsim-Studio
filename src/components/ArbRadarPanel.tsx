"use client";

import { useState } from "react";
import {
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
} from "recharts";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Download,
  History,
  Loader2,
  RotateCcw,
  Sparkles,
  Trash2,
} from "lucide-react";
import { computeDeterministicARBScores } from "@/engine/scoring";
import { buildAdrMarkdown, downloadMarkdownFile } from "@/lib/adr";
import { t } from "@/lib/i18n";
import { useArchSimStore } from "@/store/useArchSimStore";

export function ArbRadarPanel() {
  const {
    locale,
    theme,
    scenarios,
    activeScenarioId,
    nodes,
    hasSimulated,
    metrics,
    arbReport,
    snapshots,
    isGeneratingArb,
    generateArbReport,
    restoreSnapshot,
    deleteSnapshot,
    showToast,
  } = useArchSimStore();

  const scenario = scenarios.find((s) => s.id === activeScenarioId) ?? scenarios[0];
  const scenarioSnapshots = snapshots.filter((sn) => sn.scenarioId === activeScenarioId);

  const [baseSnapId, setBaseSnapId] = useState<string>("");
  const [compareSnapId, setCompareSnapId] = useState<string>("");

  const resolvedBase =
    scenarioSnapshots.find((s) => s.id === baseSnapId) ?? scenarioSnapshots[0] ?? null;
  const resolvedCompare =
    scenarioSnapshots.find((s) => s.id === compareSnapId) ??
    scenarioSnapshots[scenarioSnapshots.length - 1] ??
    null;

  const liveScores = hasSimulated
    ? computeDeterministicARBScores(scenario, nodes, metrics)
    : null;

  const displayScores = arbReport
    ? {
        overallScore: arbReport.overallScore,
        grade: arbReport.grade,
        dimensions: arbReport.dimensions,
      }
    : liveScores;

  const radarData = displayScores
    ? [
        { subject: "Perf", value: displayScores.dimensions.performance, fullMark: 100 },
        { subject: "Cost", value: displayScores.dimensions.costEfficiency, fullMark: 100 },
        { subject: "Resilience", value: displayScores.dimensions.resilience, fullMark: 100 },
        { subject: "Security", value: displayScores.dimensions.security, fullMark: 100 },
      ]
    : [];

  const handleExportAdr = () => {
    const md = buildAdrMarkdown({
      scenario,
      nodes,
      metrics,
      arbReport,
      snapshots: scenarioSnapshots,
      locale,
    });
    const safeSlug = scenario.id.replace(/[^a-z0-9-_]/gi, "-");
    downloadMarkdownFile(`archsim-adr-${safeSlug}.md`, md);
    showToast(t(locale, "adrExported"));
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
      {/* Generate ARB CTA */}
      <button
        onClick={() => generateArbReport()}
        disabled={!hasSimulated || isGeneratingArb}
        className="w-full py-2.5 rounded-xl text-xs font-semibold text-white flex items-center justify-center gap-2 cursor-pointer shadow-sm disabled:opacity-50 transition-opacity hover:opacity-90"
        style={{ background: "var(--brand)" }}
      >
        {isGeneratingArb ? (
          <>
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span>{t(locale, "generatingArb")}</span>
          </>
        ) : (
          <>
            <Award className="w-4 h-4" />
            <span>{t(locale, "generateArbBtn")}</span>
          </>
        )}
      </button>

      {!displayScores ? (
        <div
          className="p-5 rounded-xl border border-dashed text-center space-y-2"
          style={{
            background: "var(--bg-canvas)",
            borderColor: "var(--border-strong)",
            color: "var(--text-secondary)",
          }}
        >
          <p className="leading-relaxed">{t(locale, "arbPlaceholderDesc")}</p>
        </div>
      ) : (
        <>
          {/* Grade Header */}
          <div
            className="p-3.5 rounded-xl border flex items-center justify-between"
            style={{ background: "var(--bg-canvas)", borderColor: "var(--border-main)" }}
          >
            <div>
              <div className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                {t(locale, "arbOverall")}
              </div>
              <div className="flex items-baseline gap-1.5 mt-0.5">
                <span className="text-2xl font-bold font-mono tabular-nums">
                  {displayScores.overallScore}
                </span>
                <span style={{ color: "var(--text-muted)" }}>/ 100</span>
              </div>
              {arbReport && (
                <div
                  className="inline-flex items-center gap-1 mt-1 text-[10px] font-mono"
                  style={{ color: "var(--text-muted)" }}
                >
                  <Sparkles className="w-2.5 h-2.5" />
                  {arbReport.source === "live-ai"
                    ? `${t(locale, "liveAiBadge")} · ${arbReport.model ?? ""}`
                    : t(locale, "fallbackBadge")}
                </div>
              )}
            </div>
            <div
              className="w-12 h-12 rounded-xl border flex items-center justify-center text-xl font-bold font-mono"
              style={
                displayScores.overallScore >= 80
                  ? {
                      background: "var(--emerald-bg)",
                      borderColor: "var(--emerald-border)",
                      color: "var(--emerald-text)",
                    }
                  : displayScores.overallScore >= 65
                    ? {
                        background: "var(--amber-bg)",
                        borderColor: "var(--amber-border)",
                        color: "var(--amber-text)",
                      }
                    : {
                        background: "var(--rose-bg)",
                        borderColor: "var(--rose-border)",
                        color: "var(--rose-text)",
                      }
              }
            >
              {displayScores.grade}
            </div>
          </div>

          {/* Recharts 4-Dimension Radar */}
          <div
            className="p-2.5 rounded-xl border"
            style={{ background: "var(--bg-canvas)", borderColor: "var(--border-main)" }}
          >
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                  <PolarGrid stroke={theme === "dark" ? "#3F3F46" : "#D4D4D8"} />
                  <PolarAngleAxis
                    dataKey="subject"
                    tick={{ fontSize: 11, fill: theme === "dark" ? "#A1A1AA" : "#52525B" }}
                  />
                  <Radar
                    name="Score"
                    dataKey="value"
                    stroke="#2563EB"
                    fill="#2563EB"
                    fillOpacity={0.25}
                    strokeWidth={2}
                    isAnimationActive={false}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-4 gap-1 text-center font-mono text-[10px] pt-1">
              <div>
                <div style={{ color: "var(--text-muted)" }}>Perf</div>
                <div className="font-semibold">{displayScores.dimensions.performance}</div>
              </div>
              <div>
                <div style={{ color: "var(--text-muted)" }}>Cost</div>
                <div className="font-semibold">{displayScores.dimensions.costEfficiency}</div>
              </div>
              <div>
                <div style={{ color: "var(--text-muted)" }}>Resil</div>
                <div className="font-semibold">{displayScores.dimensions.resilience}</div>
              </div>
              <div>
                <div style={{ color: "var(--text-muted)" }}>Sec</div>
                <div className="font-semibold">{displayScores.dimensions.security}</div>
              </div>
            </div>
          </div>

          {/* Executive Reviews */}
          {arbReport && (
            <>
              <div className="space-y-2">
                <div className="font-semibold">{t(locale, "execReviews")}</div>
                <ExecCard
                  role="CFO"
                  color="var(--brand-text)"
                  text={arbReport.executiveReviews.cfo}
                />
                <ExecCard
                  role="CISO"
                  color="var(--rose-text)"
                  text={arbReport.executiveReviews.ciso}
                />
                <ExecCard
                  role="Chief Architect"
                  color="var(--emerald-text)"
                  text={arbReport.executiveReviews.chiefArchitect}
                />
              </div>

              <div className="space-y-1.5">
                <div className="font-semibold">{t(locale, "keyTakeaways")}</div>
                <div
                  className="p-3 rounded-xl border space-y-1.5"
                  style={{ background: "var(--bg-canvas)", borderColor: "var(--border-main)" }}
                >
                  {arbReport.keyTakeaways.map((item, idx) => (
                    <div key={idx} className="flex items-start gap-2 leading-relaxed">
                      <CheckCircle2
                        className="w-3.5 h-3.5 shrink-0 mt-0.5"
                        style={{ color: "var(--brand-text)" }}
                      />
                      <span style={{ color: "var(--text-secondary)" }}>{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </>
      )}

      {/* Version Snapshots & Side-by-Side Diff */}
      <div className="space-y-2 pt-2 border-t" style={{ borderColor: "var(--border-main)" }}>
        <div className="flex items-center justify-between">
          <div className="font-semibold flex items-center gap-1.5">
            <History className="w-3.5 h-3.5" style={{ color: "var(--brand-text)" }} />
            <span>{t(locale, "snapshotsTitle")}</span>
          </div>
          <span className="font-mono text-[11px]" style={{ color: "var(--text-muted)" }}>
            {scenarioSnapshots.length}
          </span>
        </div>

        {scenarioSnapshots.length === 0 ? (
          <div
            className="p-3 rounded-xl border border-dashed text-[11px] leading-relaxed"
            style={{
              background: "var(--bg-canvas)",
              borderColor: "var(--border-strong)",
              color: "var(--text-muted)",
            }}
          >
            {t(locale, "noSnapshotsYet")}
          </div>
        ) : (
          <>
            <div className="space-y-1.5">
              {scenarioSnapshots.map((sn) => (
                <div
                  key={sn.id}
                  className="p-2.5 rounded-lg border flex items-center justify-between gap-2"
                  style={{ background: "var(--bg-canvas)", borderColor: "var(--border-main)" }}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold"
                        style={{ background: "var(--brand-soft)", color: "var(--brand-text)" }}
                      >
                        {sn.name}
                      </span>
                      <span className="font-mono text-[11px] font-semibold">
                        {sn.overallScore ?? "--"} pts
                      </span>
                      <span className="text-[10px]" style={{ color: "var(--text-muted)" }}>
                        {sn.createdAt}
                      </span>
                    </div>
                    <div className="font-mono text-[10px] mt-1" style={{ color: "var(--text-secondary)" }}>
                      ${sn.metrics.estimatedMonthlyCostUsd.toLocaleString()}/mo · {sn.metrics.p99LatencyMs}ms · {sn.metrics.successRatePct}%
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => restoreSnapshot(sn.id)}
                      className="p-1.5 rounded border cursor-pointer"
                      style={{
                        background: "var(--bg-panel)",
                        borderColor: "var(--border-main)",
                        color: "var(--text-secondary)",
                      }}
                      title={t(locale, "restoreSnapshot")}
                    >
                      <RotateCcw className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => deleteSnapshot(sn.id)}
                      className="p-1.5 rounded border cursor-pointer"
                      style={{
                        background: "var(--bg-panel)",
                        borderColor: "var(--border-main)",
                        color: "var(--rose-text)",
                      }}
                      title="Delete"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Side-by-Side Diff Card when 2+ snapshots exist */}
            {scenarioSnapshots.length >= 2 && resolvedBase && resolvedCompare && (
              <div
                className="p-3 rounded-xl border space-y-2.5"
                style={{ background: "var(--bg-canvas)", borderColor: "var(--border-strong)" }}
              >
                <div className="flex items-center justify-between gap-1.5 text-[11px]">
                  <span className="font-semibold">{t(locale, "diffComparing")}</span>
                  <div className="flex items-center gap-1 font-mono">
                    <select
                      value={resolvedBase.id}
                      onChange={(e) => setBaseSnapId(e.target.value)}
                      className="px-1.5 py-0.5 rounded border outline-none cursor-pointer"
                      style={{
                        background: "var(--bg-panel)",
                        borderColor: "var(--border-main)",
                        color: "var(--text-primary)",
                      }}
                    >
                      {scenarioSnapshots.map((sn) => (
                        <option key={sn.id} value={sn.id}>
                          {sn.name}
                        </option>
                      ))}
                    </select>
                    <ArrowRight className="w-3 h-3" style={{ color: "var(--text-muted)" }} />
                    <select
                      value={resolvedCompare.id}
                      onChange={(e) => setCompareSnapId(e.target.value)}
                      className="px-1.5 py-0.5 rounded border outline-none cursor-pointer"
                      style={{
                        background: "var(--bg-panel)",
                        borderColor: "var(--border-main)",
                        color: "var(--text-primary)",
                      }}
                    >
                      {scenarioSnapshots.map((sn) => (
                        <option key={sn.id} value={sn.id}>
                          {sn.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
                  <DiffTile
                    label="Monthly Cost"
                    base={resolvedBase.metrics.estimatedMonthlyCostUsd}
                    next={resolvedCompare.metrics.estimatedMonthlyCostUsd}
                    unit="$"
                    lowerIsBetter
                  />
                  <DiffTile
                    label="P99 Latency"
                    base={resolvedBase.metrics.p99LatencyMs}
                    next={resolvedCompare.metrics.p99LatencyMs}
                    unit="ms"
                    lowerIsBetter
                  />
                  <DiffTile
                    label="Availability"
                    base={resolvedBase.metrics.successRatePct}
                    next={resolvedCompare.metrics.successRatePct}
                    unit="%"
                    lowerIsBetter={false}
                  />
                  <DiffTile
                    label="ARB Score"
                    base={resolvedBase.overallScore ?? 0}
                    next={resolvedCompare.overallScore ?? 0}
                    unit="pts"
                    lowerIsBetter={false}
                  />
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Export ADR (.md) */}
      {hasSimulated && (
        <button
          onClick={handleExportAdr}
          className="w-full py-2 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
          style={{
            background: "var(--bg-panel)",
            borderColor: "var(--border-strong)",
            color: "var(--text-primary)",
          }}
        >
          <Download className="w-3.5 h-3.5" />
          <span>{t(locale, "exportAdr")}</span>
        </button>
      )}
    </div>
  );
}

function DiffTile({
  label,
  base,
  next,
  unit,
  lowerIsBetter,
}: {
  label: string;
  base: number;
  next: number;
  unit: string;
  lowerIsBetter: boolean;
}) {
  const delta = Number((next - base).toFixed(1));
  const pct = base > 0 ? Math.round(((next - base) / base) * 100) : 0;
  const improved = lowerIsBetter ? delta < 0 : delta > 0;
  const unchanged = delta === 0;

  const formattedDelta =
    unit === "$"
      ? `${delta > 0 ? "+" : delta < 0 ? "-" : ""}$${Math.abs(delta).toLocaleString()}`
      : `${delta > 0 ? "+" : ""}${delta}${unit === "%" ? "%" : ` ${unit}`}`;

  return (
    <div
      className="p-2 rounded-lg border"
      style={{ background: "var(--bg-panel)", borderColor: "var(--border-main)" }}
    >
      <div className="text-[10px]" style={{ color: "var(--text-muted)" }}>
        {label}
      </div>
      <div
        className="font-semibold mt-0.5 truncate"
        style={{
          color: unchanged
            ? "var(--text-secondary)"
            : improved
              ? "var(--emerald-text)"
              : "var(--rose-text)",
        }}
      >
        {formattedDelta}{" "}
        {!unchanged && (unit === "$" || unit === "ms") ? `(${pct > 0 ? "+" : ""}${pct}%)` : ""}
      </div>
    </div>
  );
}

function ExecCard({
  role,
  color,
  text,
}: {
  role: string;
  color: string;
  text: string;
}) {
  return (
    <div
      className="p-3 rounded-xl border space-y-1"
      style={{ background: "var(--bg-canvas)", borderColor: "var(--border-main)" }}
    >
      <div className="font-semibold" style={{ color }}>
        {role}
      </div>
      <p className="leading-relaxed" style={{ color: "var(--text-secondary)" }}>
        {text}
      </p>
    </div>
  );
}
