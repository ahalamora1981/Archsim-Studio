import { create } from "zustand";
import {
  addEdge,
  applyEdgeChanges,
  applyNodeChanges,
  type Connection,
  type EdgeChange,
  type NodeChange,
} from "@xyflow/react";
import type {
  ARBReport,
  ArchEdge,
  ArchNode,
  ArchNodeConfig,
  ArchSnapshot,
  ChaosState,
  ComponentType,
  Locale,
  RightTab,
  ScenarioBrief,
  SimulationMetrics,
  ThemeMode,
} from "@/types/archsim";
import { COMPONENT_SPECS } from "@/data/components";
import { PRESET_SCENARIOS } from "@/data/presets";
import { SCENARIO_TUTORIALS } from "@/data/tutorials";
import {
  evaluateSimulationTick,
  type TopologyError,
} from "@/engine/simulator";
import { computeDeterministicARBScores } from "@/engine/scoring";

export interface AppSettings {
  llmProvider: "xiaomi-mimo" | "deepseek";
  allowBackupFailover: boolean;
  simDurationSec: 15 | 30 | 60;
  autoOpenDrawer: boolean;
  showMiniMap: boolean;
}

const DEFAULT_SETTINGS: AppSettings = {
  llmProvider: "xiaomi-mimo",
  allowBackupFailover: true,
  simDurationSec: 30,
  autoOpenDrawer: true,
  showMiniMap: true,
};

const STORAGE_KEY = "archsim_studio_storage_v1";

function persistState(
  customScenarios: ScenarioBrief[],
  snapshots: ArchSnapshot[],
  settings?: AppSettings
) {
  if (typeof window === "undefined") return;
  try {
    const existingRaw = window.localStorage.getItem(STORAGE_KEY);
    const existing = existingRaw ? JSON.parse(existingRaw) : {};
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        customScenarios,
        snapshots,
        settings: settings ?? existing.settings ?? DEFAULT_SETTINGS,
      })
    );
  } catch {
    // Ignore storage quota errors
  }
}

export interface TelemetryPoint {
  time: string;
  p99: number;
  ttft: number;
  cost: number;
  avail: number;
}

export interface HintResult {
  issueIdentified: string;
  suggestedAction: string;
  expectedImpact: string;
  source: "live-ai" | "fallback";
  model?: string;
}

const initialPreset = PRESET_SCENARIOS[0];

const DEFAULT_METRICS: SimulationMetrics = {
  elapsedSec: 0,
  totalRequests: 0,
  successRatePct: 100,
  p99LatencyMs: 0,
  ttftMs: 0,
  estimatedMonthlyCostUsd: 0,
  cacheHitRatePct: 0,
  securityLeakRatePct: 0,
  activeChaos: {
    trafficSpike: false,
    llmRateLimit: false,
    injectionWave: false,
  },
};

function cloneNodes(nodes: ArchNode[]): ArchNode[] {
  return nodes.map((n) => ({
    ...n,
    position: { ...n.position },
    data: {
      ...n.data,
      config: { ...n.data.config },
      telemetry: n.data.telemetry ? { ...n.data.telemetry } : undefined,
    },
  }));
}

function cloneEdges(edges: ArchEdge[]): ArchEdge[] {
  return edges.map((e) => ({ ...e }));
}

function resetNodesTelemetry(nodes: ArchNode[]): ArchNode[] {
  return nodes.map((n) => ({
    ...n,
    data: {
      ...n.data,
      telemetry: {
        currentQps: 0,
        utilization: 0,
        latencyMs: COMPONENT_SPECS[n.data.type].baseLatencyMs,
        status: "idle",
      },
    },
  }));
}

function styleEdgesForHealth(
  edges: ArchEdge[],
  edgeHealth: Record<string, "idle" | "healthy" | "warning" | "overloaded">,
  isRunning: boolean,
  trafficSpike: boolean
): ArchEdge[] {
  return edges.map((e) => {
    const health = edgeHealth[e.id] ?? "idle";
    const stroke =
      !isRunning || health === "idle"
        ? undefined
        : health === "overloaded"
          ? "#EF4444"
          : health === "warning"
            ? "#F59E0B"
            : "#10B981";
    return {
      ...e,
      animated: isRunning && health !== "idle",
      className:
        isRunning && health !== "idle"
          ? trafficSpike
            ? "edge-flow-fast"
            : "edge-flow-active"
          : undefined,
      style: stroke
        ? { stroke, strokeWidth: trafficSpike ? 3 : 2.25 }
        : { strokeWidth: 2 },
    };
  });
}

interface ArchSimState {
  locale: Locale;
  theme: ThemeMode;
  scenarios: ScenarioBrief[];
  activeScenarioId: string;
  nodes: ArchNode[];
  edges: ArchEdge[];
  selectedNodeId: string | null;
  activeRightTab: RightTab;
  hintsRemaining: number;
  drawerOpen: boolean;
  isRunning: boolean;
  hasSimulated: boolean;
  chaos: ChaosState;
  metrics: SimulationMetrics;
  topologyError: TopologyError;
  warnings: string[];
  telemetryHistory: TelemetryPoint[];
  toastMessage: string | null;

  // Phase 3 AI State
  scenarioModalOpen: boolean;
  hintModalOpen: boolean;
  isGeneratingScenario: boolean;
  isFetchingHint: boolean;
  isGeneratingArb: boolean;
  latestHint: HintResult | null;
  arbReport: (ARBReport & { model?: string }) | null;
  snapshots: ArchSnapshot[];

  // Interactive Guided Tutorial, Manual & Settings State
  tourPickerOpen: boolean;
  manualModalOpen: boolean;
  settingsModalOpen: boolean;
  settings: AppSettings;
  activeTutorialId: string | null;
  tutorialStepIndex: number;

  // Actions
  setTourPickerOpen: (open: boolean) => void;
  setManualModalOpen: (open: boolean) => void;
  setSettingsModalOpen: (open: boolean) => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
  clearLocalData: () => void;
  startTutorial: (scenarioId: string) => void;
  nextTutorialStep: () => void;
  prevTutorialStep: () => void;
  closeTutorial: () => void;
  applyOptimizedTopology: (scenarioId: string) => void;
  hydrateFromStorage: () => void;
  saveSnapshot: () => void;
  restoreSnapshot: (snapshotId: string) => void;
  deleteSnapshot: (snapshotId: string) => void;
  toggleLocale: () => void;
  toggleTheme: () => void;
  selectScenario: (scenarioId: string) => void;
  setActiveRightTab: (tab: RightTab) => void;
  setSelectedNodeId: (id: string | null) => void;
  toggleDrawer: () => void;
  toggleChaos: (key: keyof ChaosState) => void;
  showToast: (msg: string) => void;
  setScenarioModalOpen: (open: boolean) => void;
  setHintModalOpen: (open: boolean) => void;
  generateCustomScenario: (prompt: string) => Promise<void>;
  requestAiHint: () => Promise<void>;
  generateArbReport: () => Promise<void>;

  // Simulation controls
  startSimulation: () => void;
  stopSimulation: () => void;
  stepSimulation: () => void;

  // React Flow handlers
  onNodesChange: (changes: NodeChange<ArchNode>[]) => void;
  onEdgesChange: (changes: EdgeChange<ArchEdge>[]) => void;
  onConnect: (connection: Connection) => void;
  addComponentNode: (type: ComponentType, position?: { x: number; y: number }) => void;
  updateNodeConfig: (nodeId: string, patch: Partial<ArchNodeConfig>) => void;
  deleteNode: (nodeId: string) => void;
  resetToBaseline: () => void;
  clearCanvas: () => void;
}

export const useArchSimStore = create<ArchSimState>((set, get) => ({
  locale: "en",
  theme: "dark",
  scenarios: PRESET_SCENARIOS.map((p) => p.brief),
  activeScenarioId: initialPreset.brief.id,
  nodes: cloneNodes(initialPreset.baselineNodes),
  edges: cloneEdges(initialPreset.baselineEdges),
  selectedNodeId: "flagship-1",
  activeRightTab: "brief",
  hintsRemaining: 3,
  drawerOpen: true,
  isRunning: false,
  hasSimulated: false,
  chaos: {
    trafficSpike: false,
    llmRateLimit: false,
    injectionWave: false,
  },
  metrics: { ...DEFAULT_METRICS },
  topologyError: null,
  warnings: [],
  telemetryHistory: [],
  toastMessage: null,

  scenarioModalOpen: false,
  hintModalOpen: false,
  isGeneratingScenario: false,
  isFetchingHint: false,
  isGeneratingArb: false,
  latestHint: null,
  arbReport: null,
  snapshots: [],

  tourPickerOpen: false,
  manualModalOpen: false,
  settingsModalOpen: false,
  settings: { ...DEFAULT_SETTINGS },
  activeTutorialId: null,
  tutorialStepIndex: 0,

  setTourPickerOpen: (open) => set({ tourPickerOpen: open }),
  setManualModalOpen: (open) => set({ manualModalOpen: open }),
  setSettingsModalOpen: (open) => set({ settingsModalOpen: open }),

  updateSettings: (patch) => {
    const s = get();
    const nextSettings: AppSettings = { ...s.settings, ...patch };
    const presetIds = new Set(PRESET_SCENARIOS.map((p) => p.brief.id));
    const customScenarios = s.scenarios.filter((sc) => !presetIds.has(sc.id));
    persistState(customScenarios, s.snapshots, nextSettings);
    set({ settings: nextSettings });
  },

  clearLocalData: () => {
    const s = get();
    const presets = PRESET_SCENARIOS.map((p) => p.brief);
    persistState([], [], s.settings);
    set({
      scenarios: presets,
      activeScenarioId: presets[0].id,
      snapshots: [],
    });
    s.selectScenario(presets[0].id);
    s.showToast(
      s.locale === "zh"
        ? "已清除本地快照与自定义场景"
        : "Cleared saved snapshots and custom scenarios"
    );
  },

  startTutorial: (scenarioId) => {
    const tutorial = SCENARIO_TUTORIALS.find((tu) => tu.scenarioId === scenarioId);
    if (!tutorial) return;
    get().selectScenario(scenarioId);
    const firstTab = tutorial.steps[0]?.preferredTab ?? "brief";
    set({
      tourPickerOpen: false,
      activeTutorialId: scenarioId,
      tutorialStepIndex: 0,
      activeRightTab: firstTab,
    });
  },

  nextTutorialStep: () => {
    const s = get();
    const tutorial = SCENARIO_TUTORIALS.find((tu) => tu.scenarioId === s.activeTutorialId);
    if (!tutorial) return;
    if (s.tutorialStepIndex >= tutorial.steps.length - 1) {
      set({ activeTutorialId: null, tutorialStepIndex: 0 });
      return;
    }
    const nextIdx = s.tutorialStepIndex + 1;
    const nextTab = tutorial.steps[nextIdx]?.preferredTab;
    set({
      tutorialStepIndex: nextIdx,
      ...(nextTab ? { activeRightTab: nextTab } : {}),
    });
  },

  prevTutorialStep: () => {
    const s = get();
    const tutorial = SCENARIO_TUTORIALS.find((tu) => tu.scenarioId === s.activeTutorialId);
    if (!tutorial || s.tutorialStepIndex <= 0) return;
    const prevIdx = s.tutorialStepIndex - 1;
    const prevTab = tutorial.steps[prevIdx]?.preferredTab;
    set({
      tutorialStepIndex: prevIdx,
      ...(prevTab ? { activeRightTab: prevTab } : {}),
    });
  },

  closeTutorial: () => set({ activeTutorialId: null, tutorialStepIndex: 0 }),

  applyOptimizedTopology: (scenarioId) => {
    const tutorial = SCENARIO_TUTORIALS.find((tu) => tu.scenarioId === scenarioId);
    if (!tutorial) return;
    const s = get();
    set({
      nodes: cloneNodes(tutorial.optimizedNodes),
      edges: cloneEdges(tutorial.optimizedEdges),
      topologyError: null,
      warnings: [],
      selectedNodeId: null,
      arbReport: null,
      isRunning: false,
    });
    s.showToast(
      s.locale === "zh"
        ? "已自动装配参考优化架构！请点击「运行仿真」验证指标。"
        : "Optimal reference topology applied! Click Run Simulation to verify."
    );
  },

  hydrateFromStorage: () => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as {
        customScenarios?: ScenarioBrief[];
        snapshots?: ArchSnapshot[];
        settings?: Partial<AppSettings>;
      };
      const presetIds = new Set(PRESET_SCENARIOS.map((p) => p.brief.id));
      const custom = (parsed.customScenarios ?? []).filter((sc) => !presetIds.has(sc.id));
      set({
        scenarios: [...custom, ...PRESET_SCENARIOS.map((p) => p.brief)],
        snapshots: parsed.snapshots ?? [],
        settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
      });
    } catch {
      // Ignore corrupt localStorage
    }
  },

  saveSnapshot: () => {
    const s = get();
    if (!s.hasSimulated) {
      s.showToast(
        s.locale === "zh"
          ? "请先运行仿真，再保存版本快照"
          : "Run a simulation first before saving a snapshot"
      );
      return;
    }
    const scenario =
      s.scenarios.find((sc) => sc.id === s.activeScenarioId) ?? s.scenarios[0];
    const scenarioSnaps = s.snapshots.filter((sn) => sn.scenarioId === s.activeScenarioId);
    const versionName = `v${scenarioSnaps.length + 1}`;
    const scores = computeDeterministicARBScores(scenario, s.nodes, s.metrics);

    const newSnap: ArchSnapshot = {
      id: `snap-${Date.now().toString(36)}`,
      name: versionName,
      createdAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      scenarioId: s.activeScenarioId,
      nodes: cloneNodes(s.nodes),
      edges: cloneEdges(s.edges),
      metrics: JSON.parse(JSON.stringify(s.metrics)),
      overallScore: scores.overallScore,
    };

    const nextSnapshots = [...s.snapshots, newSnap];
    const presetIds = new Set(PRESET_SCENARIOS.map((p) => p.brief.id));
    const customScenarios = s.scenarios.filter((sc) => !presetIds.has(sc.id));
    persistState(customScenarios, nextSnapshots);

    set({ snapshots: nextSnapshots, activeRightTab: "arb" });
    s.showToast(
      s.locale === "zh"
        ? `已保存快照 ${versionName}（评分 ${scores.overallScore}）`
        : `Saved snapshot ${versionName} (Score ${scores.overallScore})`
    );
  },

  restoreSnapshot: (snapshotId) => {
    const s = get();
    const snap = s.snapshots.find((sn) => sn.id === snapshotId);
    if (!snap) return;
    set({
      nodes: cloneNodes(snap.nodes),
      edges: cloneEdges(snap.edges),
      metrics: JSON.parse(JSON.stringify(snap.metrics)),
      hasSimulated: true,
      isRunning: false,
      arbReport: null,
      selectedNodeId: null,
    });
    s.showToast(
      s.locale === "zh"
        ? `已恢复快照 ${snap.name}`
        : `Restored snapshot ${snap.name}`
    );
  },

  deleteSnapshot: (snapshotId) => {
    const s = get();
    const nextSnapshots = s.snapshots.filter((sn) => sn.id !== snapshotId);
    const presetIds = new Set(PRESET_SCENARIOS.map((p) => p.brief.id));
    const customScenarios = s.scenarios.filter((sc) => !presetIds.has(sc.id));
    persistState(customScenarios, nextSnapshots);
    set({ snapshots: nextSnapshots });
  },

  toggleLocale: () =>
    set((s) => ({ locale: s.locale === "en" ? "zh" : "en" })),

  toggleTheme: () =>
    set((s) => ({ theme: s.theme === "light" ? "dark" : "light" })),

  selectScenario: (scenarioId) => {
    const preset = PRESET_SCENARIOS.find((p) => p.brief.id === scenarioId);
    if (!preset) {
      set({ activeScenarioId: scenarioId, hintsRemaining: 3 });
      return;
    }
    set({
      activeScenarioId: scenarioId,
      nodes: cloneNodes(preset.baselineNodes),
      edges: cloneEdges(preset.baselineEdges),
      selectedNodeId: null,
      hintsRemaining: 3,
      isRunning: false,
      hasSimulated: false,
      topologyError: null,
      warnings: [],
      telemetryHistory: [],
      latestHint: null,
      arbReport: null,
      chaos: { trafficSpike: false, llmRateLimit: false, injectionWave: false },
      metrics: { ...DEFAULT_METRICS },
    });
  },

  setScenarioModalOpen: (open) => set({ scenarioModalOpen: open }),
  setHintModalOpen: (open) => set({ hintModalOpen: open }),

  generateCustomScenario: async (prompt) => {
    const s = get();
    set({ isGeneratingScenario: true });
    try {
      const res = await fetch("/api/scenario/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt,
          locale: s.locale,
          preferredProvider: s.settings.llmProvider,
          allowBackup: s.settings.allowBackupFailover,
        }),
      });
      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      const brief: ScenarioBrief = data.scenario;

      // Build a v0 flawed baseline topology tailored to the new custom scenario
      const mk = (id: string, type: ComponentType, x: number, y: number): ArchNode => ({
        id,
        type: "archNode",
        position: { x, y },
        deletable: !COMPONENT_SPECS[type].singleton,
        data: {
          label: COMPONENT_SPECS[type].label,
          type,
          config: { ...COMPONENT_SPECS[type].defaultConfig },
          telemetry: {
            currentQps: 0,
            utilization: 0,
            latencyMs: COMPONENT_SPECS[type].baseLatencyMs,
            status: "idle",
          },
        },
      });

      const baseNodes: ArchNode[] = brief.requiresRag
        ? [
            mk("source-1", "TRAFFIC_SOURCE", 40, 170),
            mk("gw-1", "API_GATEWAY", 260, 170),
            mk("vdb-1", "VECTOR_DB", 480, 170),
            mk("flagship-1", "FLAGSHIP_LLM", 700, 170),
            mk("sink-1", "RESPONSE_SINK", 930, 170),
          ]
        : [
            mk("source-1", "TRAFFIC_SOURCE", 40, 170),
            mk("gw-1", "API_GATEWAY", 290, 170),
            mk("flagship-1", "FLAGSHIP_LLM", 560, 170),
            mk("sink-1", "RESPONSE_SINK", 840, 170),
          ];

      const baseEdges: ArchEdge[] = brief.requiresRag
        ? [
            { id: "e-1", source: "source-1", target: "gw-1" },
            { id: "e-2", source: "gw-1", target: "vdb-1" },
            { id: "e-3", source: "vdb-1", target: "flagship-1" },
            { id: "e-4", source: "flagship-1", target: "sink-1" },
          ]
        : [
            { id: "e-1", source: "source-1", target: "gw-1" },
            { id: "e-2", source: "gw-1", target: "flagship-1" },
            { id: "e-3", source: "flagship-1", target: "sink-1" },
          ];

      set((prev) => {
        const nextScenarios = [brief, ...prev.scenarios];
        const presetIds = new Set(PRESET_SCENARIOS.map((p) => p.brief.id));
        persistState(
          nextScenarios.filter((sc) => !presetIds.has(sc.id)),
          prev.snapshots
        );
        return {
          scenarios: nextScenarios,
          activeScenarioId: brief.id,
          nodes: baseNodes,
          edges: baseEdges,
          selectedNodeId: null,
          hintsRemaining: 3,
          isRunning: false,
          hasSimulated: false,
          topologyError: null,
          warnings: [],
          telemetryHistory: [],
          latestHint: null,
          arbReport: null,
          metrics: { ...DEFAULT_METRICS },
          scenarioModalOpen: false,
          activeRightTab: "brief",
        };
      });

      get().showToast(
        data.source === "live-ai"
          ? `Scenario generated via Live AI (${data.model})`
          : "Scenario generated via Local Fallback"
      );
    } catch {
      get().showToast("Failed to generate custom scenario");
    } finally {
      set({ isGeneratingScenario: false });
    }
  },

  requestAiHint: async () => {
    const s = get();
    if (s.hintsRemaining <= 0) {
      set({ hintModalOpen: true });
      return;
    }
    if (!s.hasSimulated) {
      s.showToast(
        s.locale === "zh"
          ? "请先点击「运行仿真」，再获取 AI 架构提示"
          : "Run a simulation first so AI can diagnose real bottlenecks"
      );
      return;
    }

    const scenario =
      s.scenarios.find((sc) => sc.id === s.activeScenarioId) ?? s.scenarios[0];

    set({ hintModalOpen: true, isFetchingHint: true });
    try {
      const res = await fetch("/api/hint", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scenario,
          nodes: s.nodes,
          edges: s.edges,
          metrics: s.metrics,
          locale: s.locale,
          preferredProvider: s.settings.llmProvider,
          allowBackup: s.settings.allowBackupFailover,
        }),
      });
      if (!res.ok) throw new Error("Failed");
      const data: HintResult = await res.json();
      set((prev) => ({
        latestHint: data,
        hintsRemaining: Math.max(0, prev.hintsRemaining - 1),
      }));
    } catch {
      s.showToast("Failed to fetch AI hint");
    } finally {
      set({ isFetchingHint: false });
    }
  },

  generateArbReport: async () => {
    const s = get();
    if (!s.hasSimulated) {
      s.showToast(
        s.locale === "zh"
          ? "请先运行仿真再生成 ARB 评审报告"
          : "Run a simulation first before generating an ARB Report"
      );
      return;
    }

    const scenario =
      s.scenarios.find((sc) => sc.id === s.activeScenarioId) ?? s.scenarios[0];
    const scores = computeDeterministicARBScores(scenario, s.nodes, s.metrics);

    set({ isGeneratingArb: true, activeRightTab: "arb" });
    try {
      const res = await fetch("/api/arb/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scenario,
          nodes: s.nodes,
          edges: s.edges,
          metrics: s.metrics,
          scores,
          locale: s.locale,
          preferredProvider: s.settings.llmProvider,
          allowBackup: s.settings.allowBackupFailover,
        }),
      });
      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      set({
        arbReport: {
          overallScore: scores.overallScore,
          grade: scores.grade,
          dimensions: scores.dimensions,
          executiveReviews: data.executiveReviews,
          keyTakeaways: data.keyTakeaways,
          source: data.source,
          model: data.model,
        },
      });
    } catch {
      s.showToast("Failed to generate ARB report");
    } finally {
      set({ isGeneratingArb: false });
    }
  },

  setActiveRightTab: (tab) => set({ activeRightTab: tab }),

  setSelectedNodeId: (id) =>
    set((s) => ({
      selectedNodeId: id,
      activeRightTab: id ? "inspector" : s.activeRightTab,
    })),

  toggleDrawer: () => set((s) => ({ drawerOpen: !s.drawerOpen })),

  toggleChaos: (key) =>
    set((s) => ({
      chaos: { ...s.chaos, [key]: !s.chaos[key] },
    })),

  showToast: (msg) => {
    set({ toastMessage: msg });
    setTimeout(() => {
      if (get().toastMessage === msg) {
        set({ toastMessage: null });
      }
    }, 3000);
  },

  startSimulation: () => {
    const s = get();
    const scenario =
      s.scenarios.find((sc) => sc.id === s.activeScenarioId) ?? s.scenarios[0];

    // If previous run finished duration, restart cleanly from 0
    const maxSec = s.settings.simDurationSec;
    const restart = s.metrics.elapsedSec >= maxSec || !s.hasSimulated;
    const nextElapsed = restart ? 0.2 : Number((s.metrics.elapsedSec + 0.2).toFixed(1));
    const prev = restart ? undefined : s.metrics;

    const tick = evaluateSimulationTick(
      scenario,
      s.nodes,
      s.edges,
      s.chaos,
      nextElapsed,
      prev
    );

    if (tick.topologyError) {
      set({
        isRunning: false,
        topologyError: tick.topologyError,
        warnings: tick.warnings,
      });
      s.showToast(
        tick.topologyError === "cycle"
          ? s.locale === "zh"
            ? "拓扑错误：检测到环路，请断开循环连线"
            : "Topology Error: Cycle detected in graph"
          : s.locale === "zh"
            ? "拓扑错误：请连接 Traffic Source 到 Response Sink"
            : "Topology Error: Connect Traffic Source to Response Sink"
      );
      return;
    }

    const updatedNodes = s.nodes.map((n) => ({
      ...n,
      data: {
        ...n.data,
        telemetry: tick.nodeTelemetry[n.id] ?? n.data.telemetry,
      },
    }));
    const updatedEdges = styleEdgesForHealth(
      s.edges,
      tick.edgeHealth,
      true,
      s.chaos.trafficSpike
    );

    const pt: TelemetryPoint = {
      time: `${nextElapsed.toFixed(1)}s`,
      p99: tick.metrics.p99LatencyMs,
      ttft: tick.metrics.ttftMs,
      cost: tick.metrics.estimatedMonthlyCostUsd,
      avail: tick.metrics.successRatePct,
    };

    set({
      isRunning: true,
      hasSimulated: true,
      drawerOpen: s.settings.autoOpenDrawer ? true : s.drawerOpen,
      topologyError: null,
      warnings: tick.warnings,
      nodes: updatedNodes,
      edges: updatedEdges,
      metrics: tick.metrics,
      telemetryHistory: restart ? [pt] : [...s.telemetryHistory.slice(-39), pt],
    });
  },

  stopSimulation: () =>
    set((s) => ({
      isRunning: false,
      edges: styleEdgesForHealth(s.edges, {}, false, false),
    })),

  stepSimulation: () => {
    const s = get();
    if (!s.isRunning) return;

    const nextElapsed = Number((s.metrics.elapsedSec + 0.2).toFixed(1));
    if (nextElapsed > s.settings.simDurationSec) {
      set({
        isRunning: false,
        edges: styleEdgesForHealth(s.edges, {}, false, false),
      });
      return;
    }

    const scenario =
      s.scenarios.find((sc) => sc.id === s.activeScenarioId) ?? s.scenarios[0];

    const tick = evaluateSimulationTick(
      scenario,
      s.nodes,
      s.edges,
      s.chaos,
      nextElapsed,
      s.metrics
    );

    if (tick.topologyError) {
      set({
        isRunning: false,
        topologyError: tick.topologyError,
        warnings: tick.warnings,
        edges: styleEdgesForHealth(s.edges, {}, false, false),
      });
      return;
    }

    const updatedNodes = s.nodes.map((n) => ({
      ...n,
      data: {
        ...n.data,
        telemetry: tick.nodeTelemetry[n.id] ?? n.data.telemetry,
      },
    }));
    const updatedEdges = styleEdgesForHealth(
      s.edges,
      tick.edgeHealth,
      true,
      s.chaos.trafficSpike
    );

    // Record chart point every 0.6s (every 3rd tick) to keep Recharts ultra-smooth
    const shouldPushChart = Math.round(nextElapsed * 10) % 6 === 0;
    const nextHistory = shouldPushChart
      ? [
          ...s.telemetryHistory.slice(-39),
          {
            time: `${nextElapsed.toFixed(0)}s`,
            p99: tick.metrics.p99LatencyMs,
            ttft: tick.metrics.ttftMs,
            cost: tick.metrics.estimatedMonthlyCostUsd,
            avail: tick.metrics.successRatePct,
          },
        ]
      : s.telemetryHistory;

    set({
      topologyError: null,
      warnings: tick.warnings,
      nodes: updatedNodes,
      edges: updatedEdges,
      metrics: tick.metrics,
      telemetryHistory: nextHistory,
    });
  },

  onNodesChange: (changes) => {
    const filtered = changes.filter((ch) => {
      if (ch.type !== "remove") return true;
      const target = get().nodes.find((n) => n.id === ch.id);
      if (!target) return true;
      return !COMPONENT_SPECS[target.data.type].singleton;
    });
    set((s) => ({
      nodes: applyNodeChanges(filtered, s.nodes),
    }));
  },

  onEdgesChange: (changes) =>
    set((s) => ({
      edges: applyEdgeChanges(changes, s.edges),
    })),

  onConnect: (connection) =>
    set((s) => ({
      topologyError: null,
      edges: addEdge(
        {
          ...connection,
          id: `e-${connection.source}-${connection.sourceHandle ?? "out"}-${connection.target}-${Date.now()}`,
        },
        s.edges
      ),
    })),

  addComponentNode: (type, position) => {
    const spec = COMPONENT_SPECS[type];
    if (spec.singleton) return;
    const existingCount = get().nodes.filter((n) => n.data.type === type).length;
    const id = `${type.toLowerCase()}-${Date.now().toString(36)}`;
    const pos = position ?? {
      x: 340 + (existingCount % 4) * 44,
      y: 90 + (existingCount % 3) * 110,
    };
    const newNode: ArchNode = {
      id,
      type: "archNode",
      position: pos,
      deletable: true,
      data: {
        label: existingCount > 0 ? `${spec.label} #${existingCount + 1}` : spec.label,
        type,
        config: { ...spec.defaultConfig },
        telemetry: {
          currentQps: 0,
          utilization: 0,
          latencyMs: spec.baseLatencyMs,
          status: "idle",
        },
      },
    };
    set((s) => ({
      nodes: [...s.nodes, newNode],
      selectedNodeId: id,
      activeRightTab: "inspector",
    }));
  },

  updateNodeConfig: (nodeId, patch) =>
    set((s) => ({
      nodes: s.nodes.map((n) =>
        n.id === nodeId
          ? {
              ...n,
              data: {
                ...n.data,
                config: { ...n.data.config, ...patch },
              },
            }
          : n
      ),
    })),

  deleteNode: (nodeId) => {
    const target = get().nodes.find((n) => n.id === nodeId);
    if (!target || COMPONENT_SPECS[target.data.type].singleton) return;
    set((s) => ({
      nodes: s.nodes.filter((n) => n.id !== nodeId),
      edges: s.edges.filter((e) => e.source !== nodeId && e.target !== nodeId),
      selectedNodeId: s.selectedNodeId === nodeId ? null : s.selectedNodeId,
    }));
  },

  resetToBaseline: () => {
    const preset =
      PRESET_SCENARIOS.find((p) => p.brief.id === get().activeScenarioId) ??
      PRESET_SCENARIOS[0];
    set({
      nodes: resetNodesTelemetry(cloneNodes(preset.baselineNodes)),
      edges: cloneEdges(preset.baselineEdges),
      selectedNodeId: null,
      isRunning: false,
      hasSimulated: false,
      topologyError: null,
      warnings: [],
      telemetryHistory: [],
      latestHint: null,
      arbReport: null,
      chaos: { trafficSpike: false, llmRateLimit: false, injectionWave: false },
      metrics: { ...DEFAULT_METRICS },
    });
  },

  clearCanvas: () => {
    const preset =
      PRESET_SCENARIOS.find((p) => p.brief.id === get().activeScenarioId) ??
      PRESET_SCENARIOS[0];
    const boundaryNodes = preset.baselineNodes.filter(
      (n) => COMPONENT_SPECS[n.data.type].singleton
    );
    set({
      nodes: resetNodesTelemetry(cloneNodes(boundaryNodes)),
      edges: [],
      selectedNodeId: null,
      isRunning: false,
      hasSimulated: false,
      topologyError: null,
      warnings: [],
      telemetryHistory: [],
      latestHint: null,
      arbReport: null,
      chaos: { trafficSpike: false, llmRateLimit: false, injectionWave: false },
      metrics: { ...DEFAULT_METRICS },
    });
  },
}));
