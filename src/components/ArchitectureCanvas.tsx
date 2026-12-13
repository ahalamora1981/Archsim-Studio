"use client";

import { useCallback, useEffect, useRef } from "react";
import {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
} from "@xyflow/react";
import { Activity, AlertTriangle, CheckCircle2, ChevronDown, ChevronUp, ShieldAlert, TrendingUp, Zap } from "lucide-react";
import { useArchSimStore } from "@/store/useArchSimStore";
import { t } from "@/lib/i18n";
import type { ComponentType } from "@/types/archsim";
import { ArchNodeCard } from "./ArchNodeCard";
import { TelemetryCharts } from "./TelemetryCharts";

const nodeTypes = {
  archNode: ArchNodeCard,
};

function CanvasInner() {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const { screenToFlowPosition, fitView } = useReactFlow();

  const {
    locale,
    theme,
    scenarios,
    activeScenarioId,
    nodes,
    edges,
    isRunning,
    hasSimulated,
    chaos,
    drawerOpen,
    settings,
    metrics,
    topologyError,
    warnings,
    onNodesChange,
    onEdgesChange,
    onConnect,
    addComponentNode,
    setSelectedNodeId,
    toggleChaos,
    toggleDrawer,
  } = useArchSimStore();

  const scenario = scenarios.find((s) => s.id === activeScenarioId) ?? scenarios[0];

  const allKpiPass =
    hasSimulated &&
    !topologyError &&
    warnings.length === 0 &&
    metrics.p99LatencyMs <= scenario.targets.maxLatencyMs &&
    metrics.estimatedMonthlyCostUsd <= scenario.targets.maxMonthlyCostUsd &&
    metrics.successRatePct >= scenario.targets.minAvailabilityPct &&
    metrics.securityLeakRatePct <= scenario.targets.maxSecurityLeakPct;

  const progressPct = Math.min(100, (metrics.elapsedSec / settings.simDurationSec) * 100);

  // Smoothly frame the graph when switching scenarios or auto-applying optimal topology
  useEffect(() => {
    const id = setTimeout(() => {
      fitView({ padding: 0.22, duration: 350 });
    }, 60);
    return () => clearTimeout(id);
  }, [activeScenarioId, nodes.length, fitView]);

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
  }, []);

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();
      const type = event.dataTransfer.getData("application/archsim-node") as ComponentType;
      if (!type) return;

      const position = screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });
      addComponentNode(type, position);
    },
    [screenToFlowPosition, addComponentNode]
  );

  return (
    <main className="flex-1 flex flex-col min-w-0 relative overflow-hidden">
      {/* React Flow Canvas Viewport */}
      <div ref={wrapperRef} data-tour="canvas-area" className="flex-1 relative overflow-hidden">
        {/* Top-left Status & Live Alert Badge */}
        <div className="absolute top-3 left-3 z-10 flex flex-wrap items-center gap-2 pointer-events-none">
          <div
            className="px-2.5 py-1 rounded-full border text-xs font-medium flex items-center gap-1.5 shadow-sm"
            style={{ background: "var(--bg-panel)", borderColor: "var(--border-main)" }}
          >
            <span
              className={`w-2 h-2 rounded-full ${isRunning ? "animate-pulse" : ""}`}
              style={{
                background: isRunning
                  ? "#10B981"
                  : metrics.elapsedSec >= 30
                    ? "#2563EB"
                    : "#94A3B8",
              }}
            />
            <span>
              {isRunning
                ? t(locale, "statusRunning")
                : metrics.elapsedSec >= 30
                  ? t(locale, "statusFinished")
                  : t(locale, "statusReady")}
            </span>
          </div>

          {topologyError && (
            <div
              className="px-2.5 py-1 rounded-full border text-xs font-medium flex items-center gap-1.5 shadow-sm"
              style={{
                background: "var(--rose-bg)",
                borderColor: "var(--rose-border)",
                color: "var(--rose-text)",
              }}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>
                {topologyError === "cycle" ? t(locale, "topoCycle") : t(locale, "topoNoPath")}
              </span>
            </div>
          )}

          {!topologyError && hasSimulated && allKpiPass && (
            <div
              className="px-2.5 py-1 rounded-full border text-xs font-medium flex items-center gap-1.5 shadow-sm"
              style={{
                background: "var(--emerald-bg)",
                borderColor: "var(--emerald-border)",
                color: "var(--emerald-text)",
              }}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{t(locale, "allKpiPass")}</span>
            </div>
          )}

          {!topologyError && warnings.includes("missing-vector-db") && (
            <div
              className="px-2.5 py-1 rounded-full border text-xs font-medium flex items-center gap-1.5 shadow-sm"
              style={{
                background: "var(--amber-bg)",
                borderColor: "var(--amber-border)",
                color: "var(--amber-text)",
              }}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>{t(locale, "warnMissingRag")}</span>
            </div>
          )}

          {!topologyError && warnings.includes("complex-on-lightweight") && (
            <div
              className="px-2.5 py-1 rounded-full border text-xs font-medium flex items-center gap-1.5 shadow-sm"
              style={{
                background: "var(--rose-bg)",
                borderColor: "var(--rose-border)",
                color: "var(--rose-text)",
              }}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>{t(locale, "warnComplexLite")}</span>
            </div>
          )}

          {!topologyError && warnings.includes("missing-output-guardrail") && (
            <div
              className="px-2.5 py-1 rounded-full border text-xs font-medium flex items-center gap-1.5 shadow-sm"
              style={{
                background: "var(--amber-bg)",
                borderColor: "var(--amber-border)",
                color: "var(--amber-text)",
              }}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>{t(locale, "warnMissingOutputGuard")}</span>
            </div>
          )}
        </div>

        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onNodeClick={(_, node) => setSelectedNodeId(node.id)}
          onPaneClick={() => setSelectedNodeId(null)}
          onDragOver={onDragOver}
          onDrop={onDrop}
          fitView
          fitViewOptions={{ padding: 0.25 }}
          proOptions={{ hideAttribution: true }}
          deleteKeyCode={["Backspace", "Delete"]}
          defaultEdgeOptions={{
            animated: isRunning,
            style: { strokeWidth: 2 },
          }}
        >
          <Background
            variant={BackgroundVariant.Dots}
            gap={20}
            size={1.25}
            color={theme === "dark" ? "#27272A" : "#CBD5E1"}
          />
          <Controls position="bottom-left" showInteractive={false} />
          {settings.showMiniMap && (
            <MiniMap
              position="bottom-right"
              pannable
              zoomable
              nodeColor={() => (theme === "dark" ? "#3F3F46" : "#94A3B8")}
              maskColor={theme === "dark" ? "rgba(9,9,11,0.72)" : "rgba(248,250,252,0.72)"}
            />
          )}
        </ReactFlow>

        {/* Floating Bottom Chaos Injection Control Bar */}
        <div
          data-tour="chaos-bar"
          className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex items-center gap-2 px-3 py-2 rounded-xl border shadow-lg select-none"
          style={{ background: "var(--bg-panel)", borderColor: "var(--border-strong)" }}
        >
          <span
            className="text-[11px] font-semibold uppercase tracking-wider px-1"
            style={{ color: "var(--text-muted)" }}
          >
            {t(locale, "chaosLabel")}
          </span>

          <ChaosToggle
            active={chaos.trafficSpike}
            onClick={() => toggleChaos("trafficSpike")}
            icon={<Zap className="w-3.5 h-3.5" />}
            label={t(locale, "chaosSpike")}
          />
          <ChaosToggle
            active={chaos.llmRateLimit}
            onClick={() => toggleChaos("llmRateLimit")}
            icon={<TrendingUp className="w-3.5 h-3.5" />}
            label={t(locale, "chaosLimit")}
          />
          <ChaosToggle
            active={chaos.injectionWave}
            onClick={() => toggleChaos("injectionWave")}
            icon={<ShieldAlert className="w-3.5 h-3.5" />}
            label={t(locale, "chaosInject")}
          />

          <div className="h-4 w-px mx-0.5" style={{ background: "var(--border-main)" }} />

          <div className="flex items-center gap-2">
            <div
              className="w-16 h-1.5 rounded-full overflow-hidden hidden sm:block"
              style={{ background: "var(--bg-subtle)" }}
            >
              <div
                className="h-full rounded-full transition-all duration-200"
                style={{ width: `${progressPct}%`, background: "var(--brand)" }}
              />
            </div>
            <div
              className="text-[11px] font-mono tabular-nums"
              style={{ color: "var(--text-secondary)" }}
            >
              00:{String(Math.floor(metrics.elapsedSec)).padStart(2, "0")}{" "}
              <span style={{ color: "var(--text-muted)" }}>
                / 00:{String(settings.simDurationSec).padStart(2, "0")}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Collapsible Telemetry Drawer */}
      <div
        className="border-t shrink-0"
        style={{ background: "var(--bg-panel)", borderColor: "var(--border-main)" }}
      >
        <button
          onClick={toggleDrawer}
          className="w-full h-8 px-4 flex items-center justify-between text-xs font-medium cursor-pointer"
          style={{ color: "var(--text-secondary)" }}
        >
          <div className="flex items-center gap-2">
            <Activity className="w-3.5 h-3.5" />
            <span>{t(locale, "telemetryTitle")}</span>
            <span
              className="font-mono text-[11px] px-1.5 py-0.5 rounded"
              style={{ background: "var(--bg-subtle)", color: "var(--text-muted)" }}
            >
              TTFT: {hasSimulated ? `${metrics.ttftMs} ms` : "--"}
            </span>
          </div>
          {drawerOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
        </button>

        {drawerOpen && <TelemetryCharts />}
      </div>
    </main>
  );
}

function ChaosToggle({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      className="px-2.5 py-1 rounded-lg text-xs font-medium border flex items-center gap-1.5 cursor-pointer transition-colors"
      style={
        active
          ? {
              background: "var(--rose-bg)",
              borderColor: "var(--rose-border)",
              color: "var(--rose-text)",
            }
          : {
              background: "var(--bg-subtle)",
              borderColor: "var(--border-main)",
              color: "var(--text-primary)",
            }
      }
    >
      {icon}
      <span className="hidden md:inline">{label}</span>
    </button>
  );
}

export function ArchitectureCanvas() {
  return (
    <ReactFlowProvider>
      <CanvasInner />
    </ReactFlowProvider>
  );
}
