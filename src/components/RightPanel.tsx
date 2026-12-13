"use client";

import { AlertTriangle, CheckCircle2, Database, SlidersHorizontal, Trash2, XCircle } from "lucide-react";
import { COMPONENT_SPECS } from "@/data/components";
import { t } from "@/lib/i18n";
import { useArchSimStore } from "@/store/useArchSimStore";
import type { RightTab } from "@/types/archsim";
import { ComponentIcon } from "./ComponentIcon";
import { ArbRadarPanel } from "./ArbRadarPanel";

export function RightPanel() {
  const {
    locale,
    scenarios,
    activeScenarioId,
    nodes,
    selectedNodeId,
    activeRightTab,
    hasSimulated,
    metrics,
    warnings,
    setActiveRightTab,
    updateNodeConfig,
    deleteNode,
  } = useArchSimStore();

  const isZh = locale === "zh";
  const scenario = scenarios.find((s) => s.id === activeScenarioId) ?? scenarios[0];
  const selectedNode = nodes.find((n) => n.id === selectedNodeId) ?? null;

  const tabs: { id: RightTab; label: string }[] = [
    { id: "brief", label: t(locale, "tabBrief") },
    { id: "inspector", label: t(locale, "tabInspector") },
    { id: "arb", label: t(locale, "tabArb") },
  ];

  const hasHybrid =
    nodes.some((n) => n.data.type === "VECTOR_DB") &&
    nodes.some((n) => n.data.type === "BM25_SEARCH");

  return (
    <aside
      data-tour="right-panel"
      className="w-[340px] shrink-0 border-l flex flex-col min-h-0 select-none"
      style={{ background: "var(--bg-panel)", borderColor: "var(--border-main)" }}
    >
      {/* Tabs */}
      <div
        className="grid grid-cols-3 border-b text-xs font-medium shrink-0"
        style={{ borderColor: "var(--border-main)" }}
      >
        {tabs.map((tab) => {
          const active = activeRightTab === tab.id;
          return (
            <button
              key={tab.id}
              data-tour={tab.id === "arb" ? "tab-arb" : undefined}
              onClick={() => setActiveRightTab(tab.id)}
              className="py-2.5 border-b-2 cursor-pointer transition-colors"
              style={{
                borderColor: active ? "var(--brand)" : "transparent",
                color: active ? "var(--brand-text)" : "var(--text-secondary)",
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Brief */}
      {activeRightTab === "brief" && (
        <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span
                className="px-2 py-0.5 rounded text-[11px] font-medium"
                style={{ background: "var(--brand-soft)", color: "var(--brand-text)" }}
              >
                {isZh && scenario.industryZh ? scenario.industryZh : scenario.industry}
              </span>
              <span className="font-mono text-[11px]" style={{ color: "var(--text-muted)" }}>
                {scenario.trafficProfile.baseQps} QPS base
              </span>
            </div>
            <h2 className="text-sm font-semibold mt-2">
              {isZh && scenario.titleZh ? scenario.titleZh : scenario.title}
            </h2>
            <p className="mt-1.5 leading-relaxed" style={{ color: "var(--text-secondary)" }}>
              {isZh && scenario.descriptionZh ? scenario.descriptionZh : scenario.description}
            </p>
          </div>

          {scenario.requiresRag && (
            <div
              className="p-2.5 rounded-lg border flex items-center gap-2"
              style={{
                background: hasHybrid ? "var(--emerald-bg)" : "var(--brand-soft)",
                borderColor: hasHybrid ? "var(--emerald-border)" : "var(--border-main)",
                color: hasHybrid ? "var(--emerald-text)" : "var(--brand-text)",
              }}
            >
              <Database className="w-3.5 h-3.5 shrink-0" />
              <span className="font-medium">
                {hasHybrid ? t(locale, "hybridSearchActive") : t(locale, "ragRequired")}
              </span>
            </div>
          )}

          {/* Traffic Profile */}
          <div
            className="p-3 rounded-lg border space-y-2"
            style={{ background: "var(--bg-canvas)", borderColor: "var(--border-main)" }}
          >
            <div className="font-medium">{t(locale, "trafficMix")}</div>
            <div className="h-2 rounded-full overflow-hidden flex">
              <div
                style={{
                  width: `${Math.round(scenario.trafficProfile.simpleQueryRatio * 100)}%`,
                  background: "#10B981",
                }}
              />
              <div
                style={{
                  width: `${Math.round(scenario.trafficProfile.complexQueryRatio * 100)}%`,
                  background: "#3B82F6",
                }}
              />
              <div
                style={{
                  width: `${Math.round(scenario.trafficProfile.maliciousRatio * 100)}%`,
                  background: "#EF4444",
                }}
              />
            </div>
            <div className="flex justify-between text-[11px] font-mono" style={{ color: "var(--text-secondary)" }}>
              <span>
                {t(locale, "simpleLabel")} {Math.round(scenario.trafficProfile.simpleQueryRatio * 100)}%
              </span>
              <span>
                {t(locale, "complexLabel")} {Math.round(scenario.trafficProfile.complexQueryRatio * 100)}%
              </span>
              <span style={{ color: "var(--rose-text)" }}>
                {t(locale, "maliciousLabel")} {Math.round(scenario.trafficProfile.maliciousRatio * 100)}%
              </span>
            </div>
          </div>

          {/* 4 Acceptance Criteria */}
          <div className="space-y-2">
            <div className="font-semibold">{t(locale, "slaTargets")}</div>
            <TargetRow
              label="P99 Latency"
              target={`≤ ${scenario.targets.maxLatencyMs.toLocaleString()} ms`}
              current={hasSimulated ? `${metrics.p99LatencyMs.toLocaleString()} ms` : undefined}
              status={
                !hasSimulated
                  ? "idle"
                  : metrics.p99LatencyMs <= scenario.targets.maxLatencyMs
                    ? "pass"
                    : "fail"
              }
            />
            <TargetRow
              label="Monthly Cost"
              target={`≤ $${scenario.targets.maxMonthlyCostUsd.toLocaleString()}/mo`}
              current={hasSimulated ? `$${metrics.estimatedMonthlyCostUsd.toLocaleString()}/mo` : undefined}
              status={
                !hasSimulated
                  ? "idle"
                  : metrics.estimatedMonthlyCostUsd <= scenario.targets.maxMonthlyCostUsd
                    ? "pass"
                    : "fail"
              }
            />
            <TargetRow
              label="Availability"
              target={`≥ ${scenario.targets.minAvailabilityPct}%`}
              current={hasSimulated ? `${metrics.successRatePct}%` : undefined}
              status={
                !hasSimulated
                  ? "idle"
                  : metrics.successRatePct >= scenario.targets.minAvailabilityPct
                    ? "pass"
                    : "fail"
              }
            />
            <TargetRow
              label="Security Leak"
              target={`≤ ${scenario.targets.maxSecurityLeakPct}%`}
              current={hasSimulated ? `${metrics.securityLeakRatePct}%` : undefined}
              status={
                !hasSimulated
                  ? "idle"
                  : metrics.securityLeakRatePct <= scenario.targets.maxSecurityLeakPct
                    ? "pass"
                    : "fail"
              }
            />
          </div>

          {warnings.length > 0 && (
            <div className="space-y-1.5">
              {warnings.map((w) => (
                <div
                  key={w}
                  className="p-2.5 rounded-lg border flex items-start gap-2 text-[11px]"
                  style={{
                    background: w === "missing-output-guardrail" ? "var(--amber-bg)" : "var(--rose-bg)",
                    borderColor: w === "missing-output-guardrail" ? "var(--amber-border)" : "var(--rose-border)",
                    color: w === "missing-output-guardrail" ? "var(--amber-text)" : "var(--rose-text)",
                  }}
                >
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>
                    {w === "missing-vector-db"
                      ? t(locale, "warnMissingRag")
                      : w === "complex-on-lightweight"
                        ? t(locale, "warnComplexLite")
                        : w === "missing-output-guardrail"
                          ? t(locale, "warnMissingOutputGuard")
                          : w}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Rich Component Inspector */}
      {activeRightTab === "inspector" && (
        <div className="flex-1 overflow-y-auto p-4 space-y-3.5 text-xs">
          {!selectedNode ? (
            <div
              className="p-6 rounded-xl border border-dashed text-center space-y-2"
              style={{
                background: "var(--bg-canvas)",
                borderColor: "var(--border-strong)",
                color: "var(--text-muted)",
              }}
            >
              <SlidersHorizontal className="w-5 h-5 mx-auto opacity-70" />
              <p className="leading-relaxed">{t(locale, "inspectorEmpty")}</p>
            </div>
          ) : (
            (() => {
              const spec = COMPONENT_SPECS[selectedNode.data.type];
              const cfg = selectedNode.data.config;
              const type = selectedNode.data.type;

              return (
                <>
                  {/* Node Header */}
                  <div
                    className="p-3.5 rounded-xl border space-y-1.5"
                    style={{ background: "var(--bg-canvas)", borderColor: "var(--border-main)" }}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="w-7 h-7 rounded-md flex items-center justify-center"
                        style={{ background: `${spec.accentColor}1A`, color: spec.accentColor }}
                      >
                        <ComponentIcon type={type} className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold truncate">{selectedNode.data.label}</div>
                        <div className="text-[11px] font-mono" style={{ color: "var(--text-muted)" }}>
                          {type}
                        </div>
                      </div>
                    </div>
                    <p className="text-[11px] leading-relaxed pt-1" style={{ color: "var(--text-secondary)" }}>
                      {isZh ? spec.descriptionZh : spec.descriptionEn}
                    </p>
                  </div>

                  {/* API GATEWAY */}
                  {type === "API_GATEWAY" && (
                    <>
                      <SliderCard
                        label={t(locale, "replicasLabel")}
                        valueLabel={`${cfg.replicas ?? 1}x`}
                        min={1}
                        max={10}
                        step={1}
                        value={cfg.replicas ?? 1}
                        onChange={(v) => updateNodeConfig(selectedNode.id, { replicas: v })}
                        hint={`Capacity: ${spec.baseCapacityQps * (cfg.replicas ?? 1)} QPS · $${spec.fixedMonthlyCostUsd * (cfg.replicas ?? 1)}/mo`}
                      />
                      <ButtonGroupCard
                        label={isZh ? "限流上限 (Rate Limit QPS)" : "Rate Limit Cap (QPS)"}
                        options={[
                          { value: "unlimited", label: "Off" },
                          { value: "150", label: "150" },
                          { value: "300", label: "300" },
                          { value: "600", label: "600" },
                        ]}
                        value={cfg.rateLimitRps ?? "unlimited"}
                        onChange={(v) =>
                          updateNodeConfig(selectedNode.id, {
                            rateLimitRps: v as "unlimited" | "150" | "300" | "600",
                          })
                        }
                      />
                    </>
                  )}

                  {/* AI GUARDRAILS (Input / Output / Both + Strictness) */}
                  {type === "AI_GUARDRAILS" && (
                    <>
                      <ButtonGroupCard
                        label={isZh ? "防护位置 (Guardrail Layer)" : "Protection Layer"}
                        options={[
                          { value: "input", label: isZh ? "输入 Input" : "Input" },
                          { value: "output", label: isZh ? "输出 Output" : "Output" },
                          { value: "both", label: isZh ? "双层 Both" : "Both" },
                        ]}
                        value={cfg.guardrailStage ?? "input"}
                        onChange={(v) =>
                          updateNodeConfig(selectedNode.id, {
                            guardrailStage: v as "input" | "output" | "both",
                          })
                        }
                        hint={
                          isZh
                            ? "提示：放在 LLM 后的护栏会自动保护输出层；设为 Both 可单节点同时防护输入+输出（$450/mo）。"
                            : "Tip: Placing a Guardrail after LLMs protects Output; 'Both' guards Input+Output in one node ($450/mo)."
                        }
                      />
                      <ButtonGroupCard
                        label={t(locale, "strictnessLabel")}
                        options={[
                          { value: "standard", label: "Standard (95%)" },
                          { value: "strict", label: "Strict (99.5%)" },
                        ]}
                        value={cfg.strictness ?? "standard"}
                        onChange={(v) =>
                          updateNodeConfig(selectedNode.id, {
                            strictness: v as "standard" | "strict",
                          })
                        }
                      />
                    </>
                  )}

                  {/* SEMANTIC CACHE */}
                  {type === "SEMANTIC_CACHE" && (
                    <>
                      <ButtonGroupCard
                        label={t(locale, "cacheSizeLabel")}
                        options={[
                          { value: "small", label: "Small (25%)" },
                          { value: "medium", label: "Med (35%)" },
                          { value: "large", label: "Large (45%)" },
                        ]}
                        value={cfg.cacheSize ?? "medium"}
                        onChange={(v) =>
                          updateNodeConfig(selectedNode.id, {
                            cacheSize: v as "small" | "medium" | "large",
                          })
                        }
                      />
                      <ButtonGroupCard
                        label={isZh ? "相似度阈值 (Similarity Threshold)" : "Similarity Threshold"}
                        options={[
                          { value: "0.85", label: "0.85 (+Hit)" },
                          { value: "0.9", label: "0.90 (Bal)" },
                          { value: "0.95", label: "0.95 (Exact)" },
                        ]}
                        value={String(cfg.similarityThreshold ?? 0.9)}
                        onChange={(v) =>
                          updateNodeConfig(selectedNode.id, { similarityThreshold: Number(v) })
                        }
                      />
                    </>
                  )}

                  {/* LLM ROUTER */}
                  {type === "LLM_ROUTER" && (
                    <ButtonGroupCard
                      label={isZh ? "路由分流策略 (Routing Strategy)" : "Routing Strategy"}
                      options={[
                        { value: "cost-first", label: isZh ? "成本优先" : "Cost-First" },
                        { value: "balanced", label: isZh ? "均衡" : "Balanced" },
                        { value: "quality-first", label: isZh ? "质量优先" : "Quality-1st" },
                      ]}
                      value={cfg.routingStrategy ?? "balanced"}
                      onChange={(v) =>
                        updateNodeConfig(selectedNode.id, {
                          routingStrategy: v as "balanced" | "cost-first" | "quality-first",
                        })
                      }
                      hint={
                        isZh
                          ? "Cost-First 将额外 20% 流量切给轻量模型省钱；Quality-First 将额外 20% 切给旗舰模型提质。"
                          : "Cost-First shifts +20% load to Lightweight LLM; Quality-First shifts +20% to Flagship LLM."
                      }
                    />
                  )}

                  {/* EMBEDDING MODEL */}
                  {type === "EMBEDDING_MODEL" && (
                    <>
                      <SliderCard
                        label={t(locale, "replicasLabel")}
                        valueLabel={`${cfg.replicas ?? 1}x`}
                        min={1}
                        max={5}
                        step={1}
                        value={cfg.replicas ?? 1}
                        onChange={(v) => updateNodeConfig(selectedNode.id, { replicas: v })}
                        hint={`Capacity: ${spec.baseCapacityQps * (cfg.replicas ?? 1)} QPS`}
                      />
                      <ButtonGroupCard
                        label={isZh ? "向量维度 (Embedding Dims)" : "Embedding Dimensions"}
                        options={[
                          { value: "768", label: "768d (Fast)" },
                          { value: "1536", label: "1536d (Std)" },
                          { value: "3072", label: "3072d (High)" },
                        ]}
                        value={String(cfg.embeddingDims ?? 1536)}
                        onChange={(v) =>
                          updateNodeConfig(selectedNode.id, {
                            embeddingDims: Number(v) as 768 | 1536 | 3072,
                          })
                        }
                      />
                    </>
                  )}

                  {/* VECTOR DB */}
                  {type === "VECTOR_DB" && (
                    <>
                      <SliderCard
                        label={t(locale, "replicasLabel")}
                        valueLabel={`${cfg.replicas ?? 1}x`}
                        min={1}
                        max={5}
                        step={1}
                        value={cfg.replicas ?? 1}
                        onChange={(v) => updateNodeConfig(selectedNode.id, { replicas: v })}
                        hint={`Capacity: ${spec.baseCapacityQps * (cfg.replicas ?? 1)} QPS · $${spec.fixedMonthlyCostUsd * (cfg.replicas ?? 1)}/mo`}
                      />
                      <ButtonGroupCard
                        label={isZh ? "向量索引类型 (Index Type)" : "Vector Index Type"}
                        options={[
                          { value: "ivf", label: "IVF (35ms)" },
                          { value: "hnsw", label: "HNSW (60ms)" },
                          { value: "flat", label: "Flat (110ms)" },
                        ]}
                        value={cfg.indexType ?? "hnsw"}
                        onChange={(v) =>
                          updateNodeConfig(selectedNode.id, {
                            indexType: v as "hnsw" | "ivf" | "flat",
                          })
                        }
                      />
                      <ButtonGroupCard
                        label={isZh ? "召回数量 (Top-K Chunks)" : "Retrieval Top-K"}
                        options={[
                          { value: "5", label: "Top-5" },
                          { value: "10", label: "Top-10" },
                          { value: "20", label: "Top-20" },
                        ]}
                        value={String(cfg.topK ?? 10)}
                        onChange={(v) =>
                          updateNodeConfig(selectedNode.id, { topK: Number(v) as 5 | 10 | 20 })
                        }
                      />
                    </>
                  )}

                  {/* BM25 SEARCH */}
                  {type === "BM25_SEARCH" && (
                    <>
                      <SliderCard
                        label={t(locale, "replicasLabel")}
                        valueLabel={`${cfg.replicas ?? 1}x`}
                        min={1}
                        max={5}
                        step={1}
                        value={cfg.replicas ?? 1}
                        onChange={(v) => updateNodeConfig(selectedNode.id, { replicas: v })}
                        hint={`Capacity: ${spec.baseCapacityQps * (cfg.replicas ?? 1)} QPS · $${spec.fixedMonthlyCostUsd * (cfg.replicas ?? 1)}/mo`}
                      />
                      <ButtonGroupCard
                        label={isZh ? "稀疏召回深度 (BM25 Top-K)" : "BM25 Top-K"}
                        options={[
                          { value: "5", label: "Top-5" },
                          { value: "10", label: "Top-10" },
                          { value: "20", label: "Top-20" },
                        ]}
                        value={String(cfg.topK ?? 10)}
                        onChange={(v) =>
                          updateNodeConfig(selectedNode.id, { topK: Number(v) as 5 | 10 | 20 })
                        }
                        hint={
                          isZh
                            ? "与 Vector DB 同时存在于链路中时自动激活「稀疏+稠密混合检索」增益！"
                            : "Combine with Vector DB to activate Hybrid Search (Dense + Sparse) quality & grounding bonus!"
                        }
                      />
                    </>
                  )}

                  {/* RERANKER */}
                  {type === "RERANKER" && (
                    <>
                      <ButtonGroupCard
                        label={isZh ? "精排保留数 (Top-N Compression)" : "Rerank Top-N"}
                        options={[
                          { value: "3", label: "Top-3 (-22% $)" },
                          { value: "5", label: "Top-5 (-15% $)" },
                          { value: "10", label: "Top-10 (-8% $)" },
                        ]}
                        value={String(cfg.topN ?? 5)}
                        onChange={(v) =>
                          updateNodeConfig(selectedNode.id, { topN: Number(v) as 3 | 5 | 10 })
                        }
                      />
                      <ButtonGroupCard
                        label={isZh ? "精排模型规格 (Rerank Tier)" : "Reranker Model Tier"}
                        options={[
                          { value: "fast", label: "Fast (+45ms)" },
                          { value: "accurate", label: "Accurate (+95ms)" },
                        ]}
                        value={cfg.rerankModel ?? "fast"}
                        onChange={(v) =>
                          updateNodeConfig(selectedNode.id, {
                            rerankModel: v as "fast" | "accurate",
                          })
                        }
                      />
                    </>
                  )}

                  {/* FLAGSHIP & LIGHTWEIGHT LLMS */}
                  {(type === "FLAGSHIP_LLM" || type === "LIGHTWEIGHT_LLM") && (
                    <>
                      <SliderCard
                        label={t(locale, "tpmQuotaLabel")}
                        valueLabel={`${cfg.tpmQuota ?? 1}x`}
                        min={1}
                        max={5}
                        step={1}
                        value={cfg.tpmQuota ?? 1}
                        onChange={(v) => updateNodeConfig(selectedNode.id, { tpmQuota: v })}
                        hint={`Quota: ${spec.baseCapacityQps * (cfg.tpmQuota ?? 1)} QPS`}
                      />
                      <ButtonGroupCard
                        label={isZh ? "上下文窗口 (Context Window)" : "Context Window"}
                        options={[
                          { value: "8", label: "8K" },
                          { value: "32", label: "32K" },
                          { value: "128", label: "128K" },
                        ]}
                        value={String(cfg.contextWindowK ?? (type === "FLAGSHIP_LLM" ? 32 : 8))}
                        onChange={(v) =>
                          updateNodeConfig(selectedNode.id, {
                            contextWindowK: Number(v) as 8 | 32 | 128,
                          })
                        }
                      />
                      <SliderCard
                        label={isZh ? "采样温度 (Temperature)" : "Temperature"}
                        valueLabel={String(cfg.temperature ?? 0.2)}
                        min={0}
                        max={1}
                        step={0.1}
                        value={cfg.temperature ?? 0.2}
                        onChange={(v) => updateNodeConfig(selectedNode.id, { temperature: v })}
                        hint={
                          isZh
                            ? "温度越低越严谨（推荐 0.0–0.2）；高温会显著增加输出幻觉与泄露风险！"
                            : "Lower (0.0–0.2) = factual & compliant; higher increases output hallucination/leak risk!"
                        }
                      />
                      <ButtonGroupCard
                        label={isZh ? "最大输出 Token (Max Output)" : "Max Output Tokens"}
                        options={[
                          { value: "256", label: "256" },
                          { value: "512", label: "512" },
                          { value: "1024", label: "1024" },
                          { value: "2048", label: "2048" },
                        ]}
                        value={String(cfg.maxOutputTokens ?? (type === "FLAGSHIP_LLM" ? 512 : 256))}
                        onChange={(v) =>
                          updateNodeConfig(selectedNode.id, {
                            maxOutputTokens: Number(v) as 256 | 512 | 1024 | 2048,
                          })
                        }
                      />
                    </>
                  )}

                  {/* FALLBACK BREAKER */}
                  {type === "FALLBACK_BREAKER" && (
                    <>
                      <div
                        className="p-3.5 rounded-xl border flex items-center justify-between"
                        style={{ background: "var(--bg-canvas)", borderColor: "var(--border-main)" }}
                      >
                        <span className="font-medium">{t(locale, "fallbackEnabledLabel")}</span>
                        <button
                          onClick={() =>
                            updateNodeConfig(selectedNode.id, {
                              enabled: !(cfg.enabled ?? true),
                            })
                          }
                          className="px-3 py-1 rounded-full text-xs font-semibold cursor-pointer"
                          style={
                            (cfg.enabled ?? true)
                              ? { background: "var(--emerald-bg)", color: "var(--emerald-text)" }
                              : { background: "var(--bg-subtle)", color: "var(--text-muted)" }
                          }
                        >
                          {(cfg.enabled ?? true) ? "ON" : "OFF"}
                        </button>
                      </div>
                      <ButtonGroupCard
                        label={isZh ? "熔断触发错误率阈值" : "Circuit Trip Threshold"}
                        options={[
                          { value: "10", label: "10% (90% rescue)" },
                          { value: "20", label: "20% (85% rescue)" },
                          { value: "50", label: "50% (65% rescue)" },
                        ]}
                        value={String(cfg.errorThresholdPct ?? 20)}
                        onChange={(v) =>
                          updateNodeConfig(selectedNode.id, {
                            errorThresholdPct: Number(v) as 10 | 20 | 50,
                          })
                        }
                      />
                    </>
                  )}

                  {/* PII REDACTION VAULT */}
                  {type === "PII_VAULT" && (
                    <>
                      <ButtonGroupCard
                        label={isZh ? "脱敏模式 (Redaction Mode)" : "Redaction Mode"}
                        options={[
                          { value: "mask", label: "Mask (单向)" },
                          { value: "tokenize", label: "Tokenize (可逆)" },
                        ]}
                        value={cfg.redactionMode ?? "tokenize"}
                        onChange={(v) =>
                          updateNodeConfig(selectedNode.id, {
                            redactionMode: v as "mask" | "tokenize",
                          })
                        }
                      />
                      <ButtonGroupCard
                        label={isZh ? "隐私识别策略 (PII Policy)" : "PII Detection Policy"}
                        options={[
                          { value: "standard", label: "Standard (96%)" },
                          { value: "fin-med", label: "Fin/Med (99.4%)" },
                        ]}
                        value={cfg.piiPolicy ?? "fin-med"}
                        onChange={(v) =>
                          updateNodeConfig(selectedNode.id, {
                            piiPolicy: v as "standard" | "fin-med",
                          })
                        }
                      />
                    </>
                  )}

                  {/* MCP / TOOL GATEWAY */}
                  {type === "MCP_GATEWAY" && (
                    <>
                      <ButtonGroupCard
                        label={isZh ? "工具权限模式 (Permission)" : "Tool Permission Mode"}
                        options={[
                          { value: "read-only", label: isZh ? "只读 Read-Only" : "Read-Only" },
                          { value: "read-write-approval", label: isZh ? "读写审批" : "RW Approval" },
                        ]}
                        value={cfg.permissionMode ?? "read-only"}
                        onChange={(v) =>
                          updateNodeConfig(selectedNode.id, {
                            permissionMode: v as "read-only" | "read-write-approval",
                          })
                        }
                      />
                      <ButtonGroupCard
                        label={isZh ? "最大重试次数 (Max Retries)" : "Max Retries"}
                        options={[
                          { value: "0", label: "0" },
                          { value: "1", label: "1" },
                          { value: "3", label: "3" },
                        ]}
                        value={String(cfg.maxRetries ?? 1)}
                        onChange={(v) =>
                          updateNodeConfig(selectedNode.id, { maxRetries: Number(v) as 0 | 1 | 3 })
                        }
                      />
                    </>
                  )}

                  {/* CONVERSATION MEMORY */}
                  {type === "CONVERSATION_MEMORY" && (
                    <>
                      <ButtonGroupCard
                        label={isZh ? "记忆窗口轮数 (Window Turns)" : "Memory Window (Turns)"}
                        options={[
                          { value: "5", label: "5 Turns" },
                          { value: "10", label: "10 Turns" },
                          { value: "20", label: "20 Turns" },
                        ]}
                        value={String(cfg.windowTurns ?? 10)}
                        onChange={(v) =>
                          updateNodeConfig(selectedNode.id, { windowTurns: Number(v) as 5 | 10 | 20 })
                        }
                      />
                      <div
                        className="p-3.5 rounded-xl border flex items-center justify-between"
                        style={{ background: "var(--bg-canvas)", borderColor: "var(--border-main)" }}
                      >
                        <span className="font-medium">
                          {isZh ? "自动摘要压缩 (-18% Token)" : "Auto-Summarize (-18% Token)"}
                        </span>
                        <button
                          onClick={() =>
                            updateNodeConfig(selectedNode.id, {
                              autoSummarize: !(cfg.autoSummarize ?? true),
                            })
                          }
                          className="px-3 py-1 rounded-full text-xs font-semibold cursor-pointer"
                          style={
                            (cfg.autoSummarize ?? true)
                              ? { background: "var(--emerald-bg)", color: "var(--emerald-text)" }
                              : { background: "var(--bg-subtle)", color: "var(--text-muted)" }
                          }
                        >
                          {(cfg.autoSummarize ?? true) ? "ON" : "OFF"}
                        </button>
                      </div>
                    </>
                  )}

                  {/* PRIVATE / SELF-HOSTED LLM */}
                  {type === "PRIVATE_LLM" && (
                    <>
                      <SliderCard
                        label={isZh ? "私有 GPU 节点数 (GPU Nodes)" : "Dedicated GPU Nodes"}
                        valueLabel={`${cfg.gpuNodes ?? 2}x`}
                        min={1}
                        max={8}
                        step={1}
                        value={cfg.gpuNodes ?? 2}
                        onChange={(v) => updateNodeConfig(selectedNode.id, { gpuNodes: v })}
                        hint={`Fixed: $${(1400 * (cfg.gpuNodes ?? 2)).toLocaleString()}/mo · $0/req token fee · Zero data egress`}
                      />
                      <ButtonGroupCard
                        label={isZh ? "模型量化精度 (Quantization)" : "Quantization Precision"}
                        options={[
                          { value: "fp16", label: "FP16 (60Q)" },
                          { value: "fp8", label: "FP8 (100Q)" },
                          { value: "int4", label: "INT4 (150Q)" },
                        ]}
                        value={cfg.quantization ?? "fp8"}
                        onChange={(v) =>
                          updateNodeConfig(selectedNode.id, {
                            quantization: v as "fp16" | "fp8" | "int4",
                          })
                        }
                      />
                      <SliderCard
                        label={isZh ? "采样温度 (Temperature)" : "Temperature"}
                        valueLabel={String(cfg.temperature ?? 0.2)}
                        min={0}
                        max={1}
                        step={0.1}
                        value={cfg.temperature ?? 0.2}
                        onChange={(v) => updateNodeConfig(selectedNode.id, { temperature: v })}
                      />
                    </>
                  )}

                  {/* ASYNC BUFFER QUEUE */}
                  {type === "ASYNC_QUEUE" && (
                    <>
                      <ButtonGroupCard
                        label={isZh ? "缓冲队列深度 (Queue Depth)" : "Buffer Queue Depth"}
                        options={[
                          { value: "small", label: "Small (45%)" },
                          { value: "medium", label: "Med (65%)" },
                          { value: "large", label: "Large (80%)" },
                        ]}
                        value={cfg.queueDepth ?? "medium"}
                        onChange={(v) =>
                          updateNodeConfig(selectedNode.id, {
                            queueDepth: v as "small" | "medium" | "large",
                          })
                        }
                      />
                      <ButtonGroupCard
                        label={isZh ? "最大排队等待 (Max Wait)" : "Max Queue Wait"}
                        options={[
                          { value: "200", label: "200ms" },
                          { value: "500", label: "500ms" },
                          { value: "1000", label: "1000ms" },
                        ]}
                        value={String(cfg.maxWaitMs ?? 500)}
                        onChange={(v) =>
                          updateNodeConfig(selectedNode.id, { maxWaitMs: Number(v) as 200 | 500 | 1000 })
                        }
                      />
                    </>
                  )}

                  {/* LLMOPS OBSERVABILITY */}
                  {type === "LLMOPS_OBSERVABILITY" && (
                    <>
                      <ButtonGroupCard
                        label={isZh ? "在线质量抽检率 (Eval Sampling)" : "Online Eval Sampling"}
                        options={[
                          { value: "10", label: "10% ($100)" },
                          { value: "50", label: "50% ($180)" },
                          { value: "100", label: "100% ($320)" },
                        ]}
                        value={String(cfg.evalSamplingPct ?? 50)}
                        onChange={(v) =>
                          updateNodeConfig(selectedNode.id, {
                            evalSamplingPct: Number(v) as 10 | 50 | 100,
                          })
                        }
                      />
                      <div
                        className="p-3.5 rounded-xl border flex items-center justify-between"
                        style={{ background: "var(--bg-canvas)", borderColor: "var(--border-main)" }}
                      >
                        <span className="font-medium">
                          {isZh ? "合规审计日志 (Audit Trail)" : "Compliance Audit Trail"}
                        </span>
                        <button
                          onClick={() =>
                            updateNodeConfig(selectedNode.id, {
                              auditTrail: !(cfg.auditTrail ?? true),
                            })
                          }
                          className="px-3 py-1 rounded-full text-xs font-semibold cursor-pointer"
                          style={
                            (cfg.auditTrail ?? true)
                              ? { background: "var(--emerald-bg)", color: "var(--emerald-text)" }
                              : { background: "var(--bg-subtle)", color: "var(--text-muted)" }
                          }
                        >
                          {(cfg.auditTrail ?? true) ? "ON" : "OFF"}
                        </button>
                      </div>
                    </>
                  )}

                  {/* Delete or Fixed Note */}
                  {spec.singleton ? (
                    <div
                      className="p-3 rounded-lg border text-[11px]"
                      style={{
                        background: "var(--bg-canvas)",
                        borderColor: "var(--border-main)",
                        color: "var(--text-muted)",
                      }}
                    >
                      {t(locale, "fixedNodeNote")}
                    </div>
                  ) : (
                    <button
                      onClick={() => deleteNode(selectedNode.id)}
                      className="w-full py-2 rounded-lg border text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-opacity hover:opacity-90"
                      style={{
                        background: "var(--rose-bg)",
                        borderColor: "var(--rose-border)",
                        color: "var(--rose-text)",
                      }}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{t(locale, "deleteNode")}</span>
                    </button>
                  )}
                </>
              );
            })()
          )}
        </div>
      )}

      {/* Tab 3: ARB & Diff */}
      {activeRightTab === "arb" && <ArbRadarPanel />}
    </aside>
  );
}

function SliderCard({
  label,
  valueLabel,
  min,
  max,
  step,
  value,
  onChange,
  hint,
}: {
  label: string;
  valueLabel: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (v: number) => void;
  hint?: string;
}) {
  return (
    <div
      className="p-3 rounded-xl border space-y-2"
      style={{ background: "var(--bg-canvas)", borderColor: "var(--border-main)" }}
    >
      <div className="flex justify-between">
        <label className="font-medium">{label}</label>
        <span className="font-mono font-semibold" style={{ color: "var(--brand-text)" }}>
          {valueLabel}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full cursor-pointer accent-blue-600"
      />
      {hint && (
        <div className="text-[11px] leading-snug" style={{ color: "var(--text-muted)" }}>
          {hint}
        </div>
      )}
    </div>
  );
}

function ButtonGroupCard({
  label,
  options,
  value,
  onChange,
  hint,
}: {
  label: string;
  options: { value: string; label: string }[];
  value: string;
  onChange: (v: string) => void;
  hint?: string;
}) {
  return (
    <div
      className="p-3 rounded-xl border space-y-2"
      style={{ background: "var(--bg-canvas)", borderColor: "var(--border-main)" }}
    >
      <div className="font-medium">{label}</div>
      <div
        className="grid gap-1.5"
        style={{ gridTemplateColumns: `repeat(${Math.min(options.length, 4)}, minmax(0, 1fr))` }}
      >
        {options.map((opt) => {
          const active = value === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange(opt.value)}
              className="py-1.5 px-1 rounded-md border text-[11px] font-medium cursor-pointer truncate"
              style={
                active
                  ? {
                      background: "var(--brand)",
                      borderColor: "var(--brand)",
                      color: "#FFFFFF",
                    }
                  : {
                      background: "var(--bg-panel)",
                      borderColor: "var(--border-main)",
                      color: "var(--text-primary)",
                    }
              }
            >
              {opt.label}
            </button>
          );
        })}
      </div>
      {hint && (
        <div className="text-[11px] leading-snug" style={{ color: "var(--text-muted)" }}>
          {hint}
        </div>
      )}
    </div>
  );
}

function TargetRow({
  label,
  target,
  current,
  status,
}: {
  label: string;
  target: string;
  current?: string;
  status: "idle" | "pass" | "fail";
}) {
  return (
    <div
      className="p-2.5 rounded-lg border flex items-center justify-between gap-2"
      style={{
        background: "var(--bg-canvas)",
        borderColor:
          status === "pass"
            ? "var(--emerald-border)"
            : status === "fail"
              ? "var(--rose-border)"
              : "var(--border-main)",
      }}
    >
      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          {status === "pass" ? (
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" style={{ color: "#10B981" }} />
          ) : status === "fail" ? (
            <XCircle className="w-3.5 h-3.5 shrink-0" style={{ color: "#EF4444" }} />
          ) : (
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" style={{ color: "var(--text-muted)" }} />
          )}
          <span className="font-medium truncate">{label}</span>
        </div>
        <div className="text-[11px] font-mono mt-0.5 pl-5" style={{ color: "var(--text-muted)" }}>
          Target: {target}
        </div>
      </div>

      <div className="text-right shrink-0">
        {current && (
          <div className="font-mono font-semibold text-xs tabular-nums">{current}</div>
        )}
        {status !== "idle" && (
          <span
            className="inline-block mt-0.5 px-1.5 py-0.5 rounded text-[10px] font-semibold"
            style={
              status === "pass"
                ? { background: "var(--emerald-bg)", color: "var(--emerald-text)" }
                : { background: "var(--rose-bg)", color: "var(--rose-text)" }
            }
          >
            {status === "pass" ? "PASS" : "FAIL"}
          </span>
        )}
      </div>
    </div>
  );
}
