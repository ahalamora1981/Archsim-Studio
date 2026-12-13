import type {
  ARBReport,
  ArchNode,
  ArchSnapshot,
  Locale,
  ScenarioBrief,
  SimulationMetrics,
} from "@/types/archsim";
import { computeDeterministicARBScores } from "@/engine/scoring";

function formatConfig(node: ArchNode): string {
  const c = node.data.config;
  const parts: string[] = [];
  if (c.replicas !== undefined) parts.push(`replicas=${c.replicas}`);
  if (c.rateLimitRps && c.rateLimitRps !== "unlimited") parts.push(`rateLimit=${c.rateLimitRps}`);
  if (c.guardrailStage) parts.push(`layer=${c.guardrailStage}`);
  if (c.strictness) parts.push(`strictness=${c.strictness}`);
  if (c.cacheSize) parts.push(`cache=${c.cacheSize}`);
  if (c.similarityThreshold !== undefined) parts.push(`sim>=${c.similarityThreshold}`);
  if (c.routingStrategy) parts.push(`strategy=${c.routingStrategy}`);
  if (c.embeddingDims) parts.push(`dims=${c.embeddingDims}`);
  if (c.indexType) parts.push(`index=${c.indexType}`);
  if (c.topK) parts.push(`topK=${c.topK}`);
  if (c.topN) parts.push(`topN=${c.topN}`);
  if (c.rerankModel) parts.push(`rerank=${c.rerankModel}`);
  if (c.tpmQuota !== undefined) parts.push(`tpm=${c.tpmQuota}x`);
  if (c.contextWindowK) parts.push(`ctx=${c.contextWindowK}K`);
  if (c.temperature !== undefined) parts.push(`temp=${c.temperature}`);
  if (c.maxOutputTokens) parts.push(`maxOut=${c.maxOutputTokens}`);
  if (c.enabled !== undefined) parts.push(`enabled=${c.enabled}`);
  if (c.errorThresholdPct) parts.push(`trip=${c.errorThresholdPct}%`);
  if (c.redactionMode) parts.push(`pii=${c.redactionMode}/${c.piiPolicy ?? "fin-med"}`);
  if (c.permissionMode) parts.push(`mcp=${c.permissionMode}`);
  if (c.windowTurns) parts.push(`turns=${c.windowTurns}${c.autoSummarize !== false ? "+sum" : ""}`);
  if (c.gpuNodes) parts.push(`gpus=${c.gpuNodes}x/${c.quantization ?? "fp8"}`);
  if (c.queueDepth) parts.push(`queue=${c.queueDepth}`);
  if (c.evalSamplingPct) parts.push(`eval=${c.evalSamplingPct}%`);
  return parts.length > 0 ? parts.join(", ") : "-";
}

export function buildAdrMarkdown({
  scenario,
  nodes,
  metrics,
  arbReport,
  snapshots,
  locale,
}: {
  scenario: ScenarioBrief;
  nodes: ArchNode[];
  metrics: SimulationMetrics;
  arbReport: (ARBReport & { model?: string }) | null;
  snapshots: ArchSnapshot[];
  locale: Locale;
}): string {
  const scores = arbReport
    ? {
        overallScore: arbReport.overallScore,
        grade: arbReport.grade,
        dimensions: arbReport.dimensions,
      }
    : computeDeterministicARBScores(scenario, nodes, metrics);

  const title = locale === "zh" && scenario.titleZh ? scenario.titleZh : scenario.title;
  const industry = locale === "zh" && scenario.industryZh ? scenario.industryZh : scenario.industry;
  const desc = locale === "zh" && scenario.descriptionZh ? scenario.descriptionZh : scenario.description;
  const dateStr = new Date().toISOString().split("T")[0];

  const bomRows = nodes
    .map(
      (n) =>
        `| ${n.data.label} | \`${n.data.type}\` | ${formatConfig(n)} | ${n.data.telemetry?.currentQps ?? 0} QPS | ${Math.round((n.data.telemetry?.utilization ?? 0) * 100)}% | ${n.data.telemetry?.status ?? "idle"} |`
    )
    .join("\n");

  let diffSection = "";
  if (snapshots.length >= 2) {
    const first = snapshots[0];
    const latest = snapshots[snapshots.length - 1];
    const costDelta = latest.metrics.estimatedMonthlyCostUsd - first.metrics.estimatedMonthlyCostUsd;
    const costPct =
      first.metrics.estimatedMonthlyCostUsd > 0
        ? Math.round((costDelta / first.metrics.estimatedMonthlyCostUsd) * 100)
        : 0;
    const latDelta = latest.metrics.p99LatencyMs - first.metrics.p99LatencyMs;
    const latPct =
      first.metrics.p99LatencyMs > 0
        ? Math.round((latDelta / first.metrics.p99LatencyMs) * 100)
        : 0;
    const scoreDelta = (latest.overallScore ?? 0) - (first.overallScore ?? 0);

    diffSection =
      locale === "zh"
        ? `
## 4. 版本迭代对比 (${first.name} → ${latest.name})

| 指标 | ${first.name} | ${latest.name} | 变化 |
| :--- | :---: | :---: | :---: |
| 月度成本 (Monthly Cost) | $${first.metrics.estimatedMonthlyCostUsd.toLocaleString()} | $${latest.metrics.estimatedMonthlyCostUsd.toLocaleString()} | ${costDelta >= 0 ? "+" : ""}$${costDelta.toLocaleString()} (${costPct >= 0 ? "+" : ""}${costPct}%) |
| P99 延迟 (Latency) | ${first.metrics.p99LatencyMs} ms | ${latest.metrics.p99LatencyMs} ms | ${latDelta >= 0 ? "+" : ""}${latDelta} ms (${latPct >= 0 ? "+" : ""}${latPct}%) |
| 可用性 (Availability) | ${first.metrics.successRatePct}% | ${latest.metrics.successRatePct}% | ${(latest.metrics.successRatePct - first.metrics.successRatePct).toFixed(1)}% |
| 安全泄露率 (Security Leak) | ${first.metrics.securityLeakRatePct}% | ${latest.metrics.securityLeakRatePct}% | ${(latest.metrics.securityLeakRatePct - first.metrics.securityLeakRatePct).toFixed(2)}% |
| ARB 综合得分 | ${first.overallScore ?? "-"} | ${latest.overallScore ?? "-"} | ${scoreDelta >= 0 ? "+" : ""}${scoreDelta} pts |
`
        : `
## 4. Iteration Snapshot Diff (${first.name} → ${latest.name})

| Metric | ${first.name} | ${latest.name} | Delta |
| :--- | :---: | :---: | :---: |
| Monthly Cost | $${first.metrics.estimatedMonthlyCostUsd.toLocaleString()} | $${latest.metrics.estimatedMonthlyCostUsd.toLocaleString()} | ${costDelta >= 0 ? "+" : ""}$${costDelta.toLocaleString()} (${costPct >= 0 ? "+" : ""}${costPct}%) |
| P99 Latency | ${first.metrics.p99LatencyMs} ms | ${latest.metrics.p99LatencyMs} ms | ${latDelta >= 0 ? "+" : ""}${latDelta} ms (${latPct >= 0 ? "+" : ""}${latPct}%) |
| Availability | ${first.metrics.successRatePct}% | ${latest.metrics.successRatePct}% | ${(latest.metrics.successRatePct - first.metrics.successRatePct).toFixed(1)}% |
| Security Leak | ${first.metrics.securityLeakRatePct}% | ${latest.metrics.securityLeakRatePct}% | ${(latest.metrics.securityLeakRatePct - first.metrics.securityLeakRatePct).toFixed(2)}% |
| ARB Score | ${first.overallScore ?? "-"} | ${latest.overallScore ?? "-"} | ${scoreDelta >= 0 ? "+" : ""}${scoreDelta} pts |
`;
  }

  const execSection = arbReport
    ? locale === "zh"
      ? `
### 高管视角评审意见
* **CFO**：${arbReport.executiveReviews.cfo}
* **CISO**：${arbReport.executiveReviews.ciso}
* **Chief Architect**：${arbReport.executiveReviews.chiefArchitect}

### 核心架构结论 (Key Takeaways)
${arbReport.keyTakeaways.map((k) => `- ${k}`).join("\n")}
`
      : `
### Executive Panel Reviews
* **CFO**: ${arbReport.executiveReviews.cfo}
* **CISO**: ${arbReport.executiveReviews.ciso}
* **Chief Architect**: ${arbReport.executiveReviews.chiefArchitect}

### Key Takeaways
${arbReport.keyTakeaways.map((k) => `- ${k}`).join("\n")}
`
    : "";

  if (locale === "zh") {
    return `# 架构决策记录 (ADR)：${title}

* **生成工具**：ArchSim Studio
* **日期**：${dateStr}
* **行业**：${industry}
* **ARB 综合评级**：**${scores.grade} 级 (${scores.overallScore} / 100)**

---

## 1. 业务背景与验收红线
${desc}

* **基准流量**：${scenario.trafficProfile.baseQps} QPS（Simple ${Math.round(scenario.trafficProfile.simpleQueryRatio * 100)}% / Complex ${Math.round(scenario.trafficProfile.complexQueryRatio * 100)}% / PII & Attack ${Math.round(scenario.trafficProfile.maliciousRatio * 100)}%）
* **目标红线**：P99 ≤ ${scenario.targets.maxLatencyMs}ms · 月度预算 ≤ $${scenario.targets.maxMonthlyCostUsd.toLocaleString()} · 可用性 ≥ ${scenario.targets.minAvailabilityPct}% · 安全泄露率 ≤ ${scenario.targets.maxSecurityLeakPct}%

## 2. 架构组件清单 (BOM)

| 组件名称 | 类型 | 配置参数 | 实时 QPS | 负载率 | 状态 |
| :--- | :--- | :--- | :---: | :---: | :---: |
${bomRows}

## 3. 实时仿真指标与 ARB 四维评分

* **P99 延迟 / TTFT**：${metrics.p99LatencyMs} ms / ${metrics.ttftMs} ms
* **预估月度成本**：$${metrics.estimatedMonthlyCostUsd.toLocaleString()}/mo（Semantic Cache 命中率 ${metrics.cacheHitRatePct}%）
* **可用性 / 安全泄露率**：${metrics.successRatePct}% / ${metrics.securityLeakRatePct}%
* **Chaos 故障演练**：${metrics.summary?.chaosTested ? `已演练（最低可用性 ${metrics.summary.minAvailabilityPct}%）` : "未演练"}
* **四维得分**：Performance **${scores.dimensions.performance}** · Cost Efficiency **${scores.dimensions.costEfficiency}** · Resilience **${scores.dimensions.resilience}** · Security **${scores.dimensions.security}**
${execSection}
${diffSection}
`;
  }

  return `# Architecture Decision Record (ADR): ${title}

* **Generated by**: ArchSim Studio
* **Date**: ${dateStr}
* **Industry**: ${industry}
* **ARB Verdict**: **Grade ${scores.grade} (${scores.overallScore} / 100)**

---

## 1. Context & Acceptance Targets
${desc}

* **Traffic Profile**: ${scenario.trafficProfile.baseQps} QPS (Simple ${Math.round(scenario.trafficProfile.simpleQueryRatio * 100)}% / Complex ${Math.round(scenario.trafficProfile.complexQueryRatio * 100)}% / PII & Attack ${Math.round(scenario.trafficProfile.maliciousRatio * 100)}%)
* **Target Redlines**: P99 ≤ ${scenario.targets.maxLatencyMs}ms · Budget ≤ $${scenario.targets.maxMonthlyCostUsd.toLocaleString()}/mo · Availability ≥ ${scenario.targets.minAvailabilityPct}% · Security Leak ≤ ${scenario.targets.maxSecurityLeakPct}%

## 2. Architecture Component Inventory (BOM)

| Component | Type | Configuration | Live QPS | Load | Status |
| :--- | :--- | :--- | :---: | :---: | :---: |
${bomRows}

## 3. Simulation Telemetry & ARB Evaluation

* **P99 Latency / TTFT**: ${metrics.p99LatencyMs} ms / ${metrics.ttftMs} ms
* **Est. Monthly Cost**: $${metrics.estimatedMonthlyCostUsd.toLocaleString()}/mo (Semantic Cache Hit Rate ${metrics.cacheHitRatePct}%)
* **Availability / Security Leak**: ${metrics.successRatePct}% / ${metrics.securityLeakRatePct}%
* **Chaos Drills**: ${metrics.summary?.chaosTested ? `Executed (Min Availability ${metrics.summary.minAvailabilityPct}%)` : "Not tested"}
* **4-Dimension Scores**: Performance **${scores.dimensions.performance}** · Cost Efficiency **${scores.dimensions.costEfficiency}** · Resilience **${scores.dimensions.resilience}** · Security **${scores.dimensions.security}**
${execSection}
${diffSection}
`;
}

export function downloadMarkdownFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
