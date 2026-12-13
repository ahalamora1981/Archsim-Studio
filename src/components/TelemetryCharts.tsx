"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { t } from "@/lib/i18n";
import { useArchSimStore } from "@/store/useArchSimStore";

export function TelemetryCharts() {
  const { locale, theme, telemetryHistory, metrics } = useArchSimStore();

  if (telemetryHistory.length === 0) {
    return (
      <div
        className="h-32 px-4 pb-3 flex items-center justify-center text-xs"
        style={{ color: "var(--text-muted)" }}
      >
        <div
          className="w-full h-full rounded-lg border border-dashed flex items-center justify-center"
          style={{ background: "var(--bg-canvas)", borderColor: "var(--border-strong)" }}
        >
          {t(locale, "telemetryEmpty")}
        </div>
      </div>
    );
  }

  const gridColor = theme === "dark" ? "#27272A" : "#E4E4E7";
  const axisColor = theme === "dark" ? "#71717A" : "#71717A";
  const tooltipBg = theme === "dark" ? "#18181B" : "#FFFFFF";
  const tooltipBorder = theme === "dark" ? "#3F3F46" : "#E4E4E7";

  return (
    <div className="h-36 px-4 pb-3 grid grid-cols-1 md:grid-cols-2 gap-3">
      {/* Latency Chart: P99 & TTFT */}
      <div
        className="rounded-lg border p-2.5 flex flex-col min-w-0"
        style={{ background: "var(--bg-canvas)", borderColor: "var(--border-main)" }}
      >
        <div className="flex items-center justify-between text-[11px] mb-1">
          <span className="font-medium" style={{ color: "var(--text-secondary)" }}>
            {t(locale, "chartLatencyTitle")}
          </span>
          <span className="font-mono tabular-nums" style={{ color: "var(--brand-text)" }}>
            P99 {metrics.p99LatencyMs}ms · TTFT {metrics.ttftMs}ms
          </span>
        </div>
        <div className="flex-1 min-h-0">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={telemetryHistory} margin={{ top: 4, right: 6, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="gradP99" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2563EB" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gradTtft" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#06B6D4" stopOpacity={0.22} />
                  <stop offset="95%" stopColor="#06B6D4" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
              <XAxis dataKey="time" tick={{ fontSize: 10, fill: axisColor }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fontSize: 10, fill: axisColor }} tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: tooltipBg,
                  borderColor: tooltipBorder,
                  borderRadius: 8,
                  fontSize: 11,
                }}
              />
              <Area
                type="monotone"
                dataKey="p99"
                name="P99 (ms)"
                stroke="#2563EB"
                strokeWidth={2}
                fill="url(#gradP99)"
                isAnimationActive={false}
              />
              <Area
                type="monotone"
                dataKey="ttft"
                name="TTFT (ms)"
                stroke="#06B6D4"
                strokeWidth={1.75}
                fill="url(#gradTtft)"
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Cost Chart */}
      <div
        className="rounded-lg border p-2.5 flex flex-col min-w-0"
        style={{ background: "var(--bg-canvas)", borderColor: "var(--border-main)" }}
      >
        <div className="flex items-center justify-between text-[11px] mb-1">
          <span className="font-medium" style={{ color: "var(--text-secondary)" }}>
            {t(locale, "chartCostTitle")}
          </span>
          <span className="font-mono tabular-nums" style={{ color: "var(--emerald-text)" }}>
            ${metrics.estimatedMonthlyCostUsd.toLocaleString()}/mo · Cache {metrics.cacheHitRatePct}%
          </span>
        </div>
        <div className="flex-1 min-h-0">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={telemetryHistory} margin={{ top: 4, right: 6, left: -12, bottom: 0 }}>
              <defs>
                <linearGradient id="gradCost" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10B981" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
              <XAxis dataKey="time" tick={{ fontSize: 10, fill: axisColor }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fontSize: 10, fill: axisColor }} tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: tooltipBg,
                  borderColor: tooltipBorder,
                  borderRadius: 8,
                  fontSize: 11,
                }}
              />
              <Area
                type="monotone"
                dataKey="cost"
                name="Cost ($/mo)"
                stroke="#10B981"
                strokeWidth={2}
                fill="url(#gradCost)"
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
