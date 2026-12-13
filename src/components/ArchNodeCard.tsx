"use client";

import { memo } from "react";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import { COMPONENT_SPECS } from "@/data/components";
import type { ArchNode } from "@/types/archsim";
import { ComponentIcon } from "./ComponentIcon";

function getConfigSummary(node: ArchNode["data"]): string {
  const { type, config } = node;
  if (type === "API_GATEWAY") {
    const rl = config.rateLimitRps && config.rateLimitRps !== "unlimited" ? ` · ≤${config.rateLimitRps}` : "";
    return `${config.replicas ?? 1}x${rl}`;
  }
  if (type === "AI_GUARDRAILS") {
    const stage = config.guardrailStage === "output" ? "Out" : config.guardrailStage === "both" ? "In+Out" : "In";
    const mode = config.strictness === "strict" ? "Strict" : "Std";
    return `${stage} · ${mode}`;
  }
  if (type === "PII_VAULT") {
    return `${config.redactionMode === "mask" ? "Mask" : "Token"} · ${config.piiPolicy === "fin-med" ? "Fin/Med" : "Std"}`;
  }
  if (type === "SEMANTIC_CACHE") {
    const sz = (config.cacheSize ?? "medium").charAt(0).toUpperCase();
    return `${sz} · ≥${config.similarityThreshold ?? 0.9}`;
  }
  if (type === "LLM_ROUTER") {
    const st = config.routingStrategy ?? "balanced";
    return st === "cost-first" ? "Cost-1st" : st === "quality-first" ? "Qual-1st" : "Balanced";
  }
  if (type === "MCP_GATEWAY") {
    return `${config.permissionMode === "read-write-approval" ? "RW-Auth" : "ReadOnly"} · ${config.maxRetries ?? 1}r`;
  }
  if (type === "CONVERSATION_MEMORY") {
    return `${config.windowTurns ?? 10}T · ${config.autoSummarize !== false ? "Sum" : "Raw"}`;
  }
  if (type === "EMBEDDING_MODEL") {
    return `${config.embeddingDims ?? 1536}d · ${config.replicas ?? 1}x`;
  }
  if (type === "VECTOR_DB") {
    return `${(config.indexType ?? "hnsw").toUpperCase()} · K${config.topK ?? 10}`;
  }
  if (type === "BM25_SEARCH") {
    return `${config.replicas ?? 1}x · K${config.topK ?? 10}`;
  }
  if (type === "RERANKER") {
    return `Top-${config.topN ?? 5} · ${config.rerankModel === "accurate" ? "Acc" : "Fast"}`;
  }
  if (type === "FLAGSHIP_LLM" || type === "LIGHTWEIGHT_LLM") {
    const t = config.temperature ?? 0.2;
    const ctx = config.contextWindowK ?? (type === "FLAGSHIP_LLM" ? 32 : 8);
    return `${config.tpmQuota ?? 1}x · ${ctx}K · T${t}`;
  }
  if (type === "PRIVATE_LLM") {
    return `${config.gpuNodes ?? 2} GPU · ${(config.quantization ?? "fp8").toUpperCase()}`;
  }
  if (type === "FALLBACK_BREAKER") {
    return config.enabled === false ? "Bypassed" : `Trip ${config.errorThresholdPct ?? 20}%`;
  }
  if (type === "ASYNC_QUEUE") {
    return `${(config.queueDepth ?? "medium").toUpperCase()} · ${config.maxWaitMs ?? 500}ms`;
  }
  if (type === "LLMOPS_OBSERVABILITY") {
    return `Eval ${config.evalSamplingPct ?? 50}%${config.auditTrail !== false ? " · Audit" : ""}`;
  }
  return type === "TRAFFIC_SOURCE" ? "Ingress" : "Egress";
}

function ArchNodeCardInner({ data, selected }: NodeProps<ArchNode>) {
  const spec = COMPONENT_SPECS[data.type];
  const telemetry = data.telemetry;
  const utilPct = Math.min(150, Math.round((telemetry?.utilization ?? 0) * 100));
  const status = telemetry?.status ?? "idle";

  const statusColor =
    status === "overloaded"
      ? "#EF4444"
      : status === "warning"
        ? "#F59E0B"
        : status === "healthy"
          ? "#10B981"
          : "var(--border-strong)";

  const borderStyle =
    status === "overloaded"
      ? "#EF4444"
      : status === "warning"
        ? "#F59E0B"
        : selected
          ? "var(--brand)"
          : "var(--border-main)";

  const isSource = data.type === "TRAFFIC_SOURCE";
  const isSink = data.type === "RESPONSE_SINK";
  const isRouter = data.type === "LLM_ROUTER";

  return (
    <div
      className="rounded-xl px-3 py-2.5 w-[176px] transition-shadow"
      style={{
        background: "var(--bg-panel)",
        border: `1.5px solid ${borderStyle}`,
        boxShadow: selected ? "var(--node-selected)" : "var(--node-shadow)",
      }}
    >
      {/* Input Handle */}
      {!isSource && (
        <Handle
          type="target"
          position={Position.Left}
          style={{ background: spec.accentColor }}
        />
      )}

      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="w-6 h-6 rounded-md flex items-center justify-center shrink-0"
            style={{
              background: `${spec.accentColor}1A`,
              color: spec.accentColor,
            }}
          >
            <ComponentIcon type={data.type} className="w-3.5 h-3.5" />
          </span>
          <span className="text-xs font-semibold truncate" style={{ color: "var(--text-primary)" }}>
            {data.label}
          </span>
        </div>
        <span
          className="w-2 h-2 rounded-full shrink-0"
          style={{ background: statusColor }}
          title={`Status: ${status}`}
        />
      </div>

      {/* Config Badge & Live Telemetry */}
      <div className="mt-2 flex items-center justify-between text-[11px] font-mono tabular-nums">
        <span
          className="px-1.5 py-0.5 rounded text-[10px]"
          style={{ background: "var(--bg-subtle)", color: "var(--text-secondary)" }}
        >
          {getConfigSummary(data)}
        </span>
        <span style={{ color: "var(--text-muted)" }}>
          {telemetry?.currentQps ?? 0} QPS
        </span>
      </div>

      {/* Load Bar */}
      {!isSource && !isSink && (
        <div
          className="mt-2 h-1.5 w-full rounded-full overflow-hidden"
          style={{ background: "var(--bg-subtle)" }}
        >
          <div
            className="h-full rounded-full transition-all duration-200"
            style={{
              width: `${Math.min(100, utilPct)}%`,
              background: statusColor,
            }}
          />
        </div>
      )}

      {/* Dual Output Port Labels for LLM Router */}
      {isRouter && (
        <div className="mt-2 pt-1.5 border-t flex flex-col gap-1 items-end text-[10px] font-mono" style={{ borderColor: "var(--border-main)" }}>
          <span style={{ color: "var(--emerald-text)" }}>Simple →</span>
          <span style={{ color: "var(--rose-text)" }}>Complex →</span>
        </div>
      )}

      {/* Output Handles */}
      {!isSink && !isRouter && (
        <Handle
          type="source"
          position={Position.Right}
          style={{ background: spec.accentColor }}
        />
      )}

      {isRouter && (
        <>
          <Handle
            id="simple"
            type="source"
            position={Position.Right}
            style={{ top: "73%", background: "#10B981" }}
          />
          <Handle
            id="complex"
            type="source"
            position={Position.Right}
            style={{ top: "89%", background: "#E11D48" }}
          />
        </>
      )}
    </div>
  );
}

export const ArchNodeCard = memo(ArchNodeCardInner);
