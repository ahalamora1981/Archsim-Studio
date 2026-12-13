# 产品需求文档 (PRD)：架构仿真工作室 (ArchSim Studio)

* **文档版本**：v1.1（已对齐实施细节）
* **产品负责人**：Johnny Tao (AI Architect, Infosys)
* **目标受众**：全栈开发 / 应用实施 Agent
* **核心定位**：面向企业级 **AI / Generative AI 应用架构** 的交互式仿真沙盘与售前推演工作台。

---

## 1. 产品概述与设计理念

### 1.1 背景与商业价值
在企业级 GenAI 项目的售前咨询（Pre-sales）与立项前期（Discovery Workshop），架构师和客户面临的核心痛点是：**在投入高昂的研发与云资源成本前，难以直观量化不同 AI 架构方案在性能（延迟/并发）、Token 成本、安全性与高可用之间的权衡（Trade-off）。**

**ArchSim Studio（架构仿真工作室）** 融合了“沙盘推演的游戏化实时反馈”与“企业级遥测监控大屏的专业气质”。它允许架构师基于 AI 生成（或客户口述）的真实业务需求，自由拖拽组合 AI-Native 组件，一键运行实时流量仿真与混沌故障演练，并最终生成权威的 **ARB（架构评审委员会）评估报告** 与版本迭代对比，从而在会议室里用 5 分钟完成高质量的架构方案验证与客户对齐。

### 1.2 核心设计原则
* **企业级专业视觉（Enterprise Pro Aesthetic）**：杜绝卡通化或过度娱乐化的关卡设计。支持 **浅色 / 深色双主题一键切换（默认浅色主题 Light Mode）**，参考 Vercel / Linear / Datadog 的极简遥测风格，用发光数据粒子、负载进度条和实时折线图传递“系统脉搏”。
* **国际化双语体验（EN / ZH）**：支持 **英文与中文双语实时切换（默认英文 `en`）**；专业架构术语（如 `TTFT`、`P99`、`QPS`、`RAG`、`PII`、`LLM`、`ARB`、`ADR`、`Chaos`）在两种语言下均保持英文原词；AI 生成的场景说明、Hint 与 ARB 报告自动跟随当前界面语言输出。
* **AI-Native 垂直聚焦**：核心组件与指标围绕 GenAI 真实痛点设计（TTFT 首字延迟、Token 月度账单、语义缓存命中率、大小模型路由、Prompt 注入与 PII 泄露防护）。
* **有节制的游戏化机制**：保留“自由搭建 → 实时压测 → 暴露瓶颈 → 迭代优化 → 量化评分”的强正反馈循环，并引入**有限次数的 AI 架构师提示（Hint）**机制，既保留专业思考空间，又提升交互趣味性。

---

## 2. 推荐技术栈与系统架构

为确保单人开发与实施 Agent 能够高效交付、零跨域配置且具备极佳的交互流畅度，推荐采用 **Next.js 全栈 Monorepo 架构**，并采用 **“前端实时数学仿真 + 后端 LLM 智能分析”** 的混合引擎模式。

### 2.1 技术选型
* **前端框架**：Next.js 15+ (App Router), React 19, TypeScript
* **UI 与样式**：Tailwind CSS + Shadcn/UI + Lucide React (图标)
* **交互式架构画布**：`@xyflow/react` (React Flow v12)，支持自定义节点、动态虚线/粒子流动画、缩放与小地图
* **数据可视化**：Recharts（用于实时延迟/成本折线图、ARB 四维雷达图）
* **状态管理**：Zustand（管理画布节点/连线、仿真运行状态、历史快照、Hint 剩余次数）
* **后端 API**：Next.js Route Handlers (`app/api/...`)
* **大模型接入与降级策略**：
  * 采用 **OpenAI-Compatible 协议**（Vercel AI SDK `ai` + `@ai-sdk/openai-compatible` 或 `@ai-sdk/openai`）+ `Zod` 严格结构化输出。
  * 在 `.env.local` / `.env.example` 中预留通用环境变量（`LLM_PROVIDER`、`LLM_BASE_URL`、`LLM_API_KEY`、`LLM_MODEL`），并附带 **DeepSeek** 与 **小米 MiMo** 的配置模板注释，方便手工填入切换。
  * **联网优先 + 优雅降级**：所有 AI 接口默认**优先调用真实在线 LLM API**；仅当未配置 `LLM_API_KEY`、网络不可达或请求超时/失败时，才自动降级至本地确定性规则引擎（Fallback Mode），并在返回体中标记 `source: 'live-ai' | 'fallback'`，确保演示零中断。
* **数据持久化（MVP 阶段）**：浏览器 `localStorage`（保存历史快照与自定义场景），无需强依赖外部数据库即可开箱即用

### 2.2 混合仿真架构图（逻辑）
```text
[用户输入自然语言/选择行业] ──► [Next.js API + LLM] ──► 生成结构化 ScenarioBrief (SLA/KPI/流量特征)
                                                               │
[用户在 React Flow 画布拖拽组件与连线] ◄──────────────────────────┘
        │
        ├──► [前端离散事件/数学仿真引擎 (60fps / 200ms Tick)]
        │       ├── 实时计算：TTFT、P99 延迟、QPS 吞吐、Token 成本、拦截率、节点队列负载
        │       └── 支持实时注入：混沌故障开关（流量洪峰、主模型限流、恶意攻击波）
        │
        ├──► [有限次 AI Hint API] ──► 读取当前拓扑 JSON + 仿真瓶颈 ──► 返回精准优化建议
        │
        └──► [ARB 评估报告 API] ──► 综合仿真指标 + 拓扑结构 ──► 生成 4 维评分与多角色高管点评
```

---

## 3. 核心用户旅程 (User Journey)

1. **定义业务挑战单（Scenario Brief）**：
   * 用户从左侧或顶部入口选择预设企业场景（如“全球金融客服 Agent”、“企业级医疗知识库 RAG”、“电商大促导购助手”），或输入一段自然语言描述客户需求。
   * AI 自动将其解析为结构化的**《架构需求说明书》**，明确右侧的 4 项硬性验收指标（KPI Checklist）：目标 QPS、最大 P99/TTFT 延迟、月度成本预算上限、安全合规红线。
2. **自由搭建架构（Architecting）**：
   * 用户从左侧组件库拖拽 AI-Native 与云原生组件到画布，连接数据流，并可点击任意节点在右侧配置参数（如副本数、模型规格、缓存阈值）。
3. **运行实时仿真与故障演练（Live Simulation & Chaos Drill）**：
   * 点击 **【Run Simulation】**，流量从入口节点涌入，连线上出现代表不同请求类型（常规/复杂长文本/恶意注入）的动态光束。
   * 顶部 HUD 实时跳动核心指标（延迟、成本、成功率、安全拦截率）。若某节点过载，节点边框变红、负载条飙升并出现排队告警。
   * 用户可在运行中点击底部 **【Chaos Injection】** 按钮（如“3倍突发流量”、“主 LLM 限流”），现场观察架构的抗压与容灾表现。
4. **求助 AI 架构副驾（Limited Hints）**：
   * 每个场景默认提供 **3 次 AI Hint 额度**（界面显示如 `Hints: 3/3`）。
   * 若仿真不达标或用户卡壳，点击“获取 AI 提示”，消耗 1 次额度，AI 结合当前拓扑与瓶颈给出 1 条具体可执行的改进建议（例如：“建议在旗舰大模型前增加 Semantic Cache 以降低 50% Token 成本”）。
5. **版本快照与迭代对比（Snapshot & Diff）**：
   * 用户可将当前方案保存为 `v1`，调整架构后再次仿真保存为 `v2`，在对比面板中直观查看 `v1 -> v2` 的成本降幅与性能提升。
6. **生成 ARB 评审报告（ARB Evaluation）**：
   * 仿真结束后点击 **【Generate ARB Report】**，系统生成包含综合评级（S/A/B/C）、四维雷达图以及模拟 **CFO、CISO、Chief Architect** 三位高管视角的犀利点评，并支持一键导出 Markdown 格式的**架构决策记录（ADR）**用于售前汇报。

---

## 4. 详细功能规格说明

### 4.1 模块 A：AI 需求说明书生成器 (Scenario Brief Generator)
* **输入方式**：
  * **预设模板（3 个开箱即用，且均内置有典型痛点的 v0 初始架构）**：
    1. *Enterprise Knowledge RAG*（高安全、中等并发、严控预算；v0 初始架构默认直连 Flagship LLM 且缺少 Guardrails 与 Semantic Cache，一键 Run 即可触发告警）
    2. *High-Concurrency E-Commerce Shopping Agent*（极低延迟、突发流量大、成本敏感；v0 初始架构默认单实例网关 + 直连旗舰模型，易触发延迟与预算超标）
    3. *Financial Compliance & Earnings Analyst*（重型长文本、零隐私泄露、高准确率；v0 初始架构缺少护栏与容灾降级）
  * **画布重置控制**：支持 **Reset to Baseline (v0)**（恢复场景默认初始架构）与 **Clear Canvas**（清空中间组件，仅保留入口与终点供从零搭建）。
  * **自然语言定制**：支持用户输入任意业务场景（中英文均可，如：“我要给 5000 名销售做一个实时话术助手，月预算不超过 \$3000，不能泄露客户手机号”）。
* **输出内容（Structured JSON）**：
  * 场景名称、业务背景摘要、是否强依赖知识检索（`requiresRag: boolean`）
  * 流量画像：基准 QPS、简单请求占比、复杂长文本占比、恶意/含敏感信息（PII/Prompt Injection）请求占比
  * 验收红线（Targets）：`maxLatencyMs`（最大延迟）、`maxMonthlyCostUsd`（月度预算）、`minAvailabilityPct`（最低可用性）、`maxSecurityLeakPct`（最大允许泄露率，通常为 0%）。

### 4.2 模块 B：AI-Native 组件库 (Component Palette)
画布支持以下 **10 个核心组件**，分为 4 大类。每个组件具备可配置参数与物理属性：

| 类别 | 组件名称 | 核心作用 | 可配置参数 | 仿真物理特性（参考基准） |
| :--- | :--- | :--- | :--- | :--- |
| **入口** | **Traffic Source (流量入口)** | 产生模拟业务请求 | 只读（由 Scenario 决定） | 固定在画布左侧，按流量画像发射请求 |
| **网关与安全** | **API Gateway (API 网关)** | 鉴权、基础限流与分发 | `replicas` (1-10) | 单节点承载 500 QPS，延迟 $+15\text{ms}$，月费 $\$50/\text{节点}$ |
| **网关与安全** | **AI Guardrails (安全护栏)** | 拦截 Prompt 注入与 PII 泄露 | `strictness` (Standard / Strict) | 拦截 95%~99.5% 恶意/PII 请求；增加延迟 $+120\text{ms}$，月费 $\$300$ |
| **编排与优化** | **Semantic Cache (语义缓存)** | 缓存高频相似问答，省钱提速 | `cacheSize` (Small/Med/Large) | 命中率 25%~45%；命中时直接返回（延迟 $40\text{ms}$，无 LLM 费用），月费 $\$200\sim\$600$ |
| **编排与优化** | **LLM Router (大小模型路由)** | 按复杂度分流请求至不同模型 | `routingAccuracy` (Auto) | 将简单请求路由至轻量模型，复杂请求路由至旗舰模型；延迟 $+30\text{ms}$，月费 $\$150$ |
| **数据与检索** | **Vector DB (向量数据库)** | RAG 知识检索 | `replicas` (1-5) | 单节点承载 300 QPS，延迟 $+60\text{ms}$，月费 $\$250/\text{节点}$ |
| **模型推理** | **Flagship LLM (旗舰大模型)** | 处理复杂推理（如 GPT-4o / Gemini Pro） | `tpmQuota` (1x-5x) | 高准确率，单配额承载 50 QPS，基础延迟 $+1200\text{ms}$，单次请求成本高（$\$0.015/\text{次}$） |
| **模型推理** | **Lightweight LLM (轻量模型)** | 处理简单问答（如 Flash / Mini） | `tpmQuota` (1x-5x) | 极快便宜，单配额承载 200 QPS，基础延迟 $+350\text{ms}$，单次请求成本极低（$\$0.001/\text{次}$） |
| **容灾与输出** | **Fallback / Circuit Breaker** | 主模型限流/故障时自动降级 | `enabled` (true/false) | 当下游报错时自动切换备用链路，大幅提升韧性得分，月费 $\$100$ |
| **终点** | **Response Sink (响应交付区)** | 汇总最终结果与统计指标 | 只读 | 固定在画布右侧，统计成功/失败/泄露请求 |

* **组件实例化规则**：
  * `Traffic Source` 与 `Response Sink` 为画布固定单例，不可删除或重复添加。
  * 其余 8 类中间组件**支持同类型多实例拖拽**（例如并联多个 `API Gateway` 或 `Flagship LLM`），同时支持在右侧 Inspector 中调整单节点的 `replicas` / `tpmQuota`；多条并联出边默认按均分流量传播（`LLM Router` 除外）。

### 4.3 模块 C：前端实时数学仿真引擎 (Simulation Engine)
仿真引擎采用纯 TypeScript 实现，每 `200ms` 执行一次 Tick 计算，持续 30 秒（或支持用户手动暂停/停止）。

* **核心计算逻辑**：
  1. **拓扑校验与流传播**：检查是否存在从 `Traffic Source` 到 `Response Sink` 的有效路径（DAG 校验）；若存在环路或断路，提示拓扑错误。普通节点存在多条出边时，按出度均分下游 QPS。
  2. **流量分发与排队延迟**：
     对于任意节点 $i$，若当前流入流量 $Q_{in}$ 超过其总处理上限 $C_i = \text{baseCapacity}_i \times \text{replicas}_i$，则产生排队拥堵与丢包：
     $$\text{Utilization}_i = \frac{Q_{in}}{C_i}$$
     * 当 $\text{Utilization}_i \le 0.8$ 时，节点正常（绿色），延迟为基准延迟 $L_{base}$。
     * 当 $0.8 < \text{Utilization}_i \le 1.0$ 时，节点高负载（黄色），延迟呈非线性上升：$L_i = L_{base} \times (1 + 2 \times (\text{Utilization}_i - 0.8))$。
     * 当 $\text{Utilization}_i > 1.0$ 时，节点过载（红色告警），超出部分按丢包/超时失败计算，可用性暴跌。
  3. **TTFT 与 P99 延迟换算**：
     * `TTFT` = 上游非模型节点总延迟（Gateway / Guardrails / Cache / Router / Vector DB）+ LLM 首字延迟（取模型节点延迟的 $30\%$）。
     * `P99` = 全链路加权总延迟 $\times$ 尾部抖动系数（正常负载为 $1.15$，存在高负载或过载节点时按峰值利用率放大至 $1.3\sim 1.8$）。
  4. **语义缓存短路**：若链路中存在 `Semantic Cache`，命中比例 $H$（Small 25% / Medium 35% / Large 45%）的请求由引擎内部自动短路返回至 `Response Sink`，用户无需手动画旁路连线，命中部分不消耗下游 LLM 的 QPS 与 Token 费用。
  5. **LLM Router 双端口与智能分流**：`LLM Router` 提供 `Simple` 与 `Complex` 双输出端口（并具备按目标节点类型自动识别的兜底逻辑），将简单请求导向 `Lightweight LLM`、复杂请求导向 `Flagship LLM`。
  6. **Fallback / Circuit Breaker 降级机制**：当 `enabled = true` 且下游主 LLM 过载或遭遇限流时，自动将溢出/失败流量切换至已连接的备用 `Lightweight LLM`（或内置降级路径），显著缓解可用性暴跌。
  7. **模型复杂度适配与 RAG 约束（防作弊机制）**：
     * 若高复杂度请求（`complexQueryRatio`）未经过 `Flagship LLM` 而全部交由 `Lightweight LLM` 处理，将触发“模型能力不足”告警，并对有效成功率与性能/质量得分施加惩罚。
     * 若当前场景 `requiresRag = true` 但有效链路中缺少 `Vector DB`，则触发 RAG 缺失告警并在 ARB 评分中扣分。
  8. **月度成本估算**：
     $$\text{MonthlyCost} = \sum \text{FixedInfraCost}_i + (\text{QPS}_{\text{LLM}} \times \text{CostPerReq}_{\text{LLM}} \times 86400 \times 30 \times \text{ActiveFactor})$$
     （注：$\text{ActiveFactor}$ 取 $0.3$ 模拟企业真实波峰波谷平均负载，确保月度账单数值符合真实商业直觉。）
  9. **安全泄露率计算**：若请求流中包含恶意/PII 占比 $P_{mal}$，且链路未经过 `AI Guardrails`，则泄露率等于 $P_{mal}$；若经过护栏，则泄露率降至 $P_{mal} \times (1 - \text{BlockRate})$。
  10. **稳态 + 混沌期双轨统计**：HUD 实时展示当前 Tick 瞬时指标；引擎后台同步记录全周期累计均值与混沌演练期间的极值（`peakP99LatencyMs`、`minAvailabilityPct`、`peakSecurityLeakPct`、`chaosTested`），防止关闭混沌开关后“洗白”成绩。

### 4.4 模块 D：混沌故障演练开关 (Chaos Injection)
在仿真运行期间，画布底部提供 3 个实时切换的演练开关，用于售前演示“架构韧性”：
1. **⚡ 3x Traffic Spike（3 倍流量洪峰）**：瞬间将入口 QPS 乘以 3，测试网关、向量库与 LLM 配额是否被击穿。
2. **🛑 Primary LLM Rate Limit（旗舰模型限流）**：瞬间将 `Flagship LLM` 的可用容量降至 20%，测试系统是否配置了 `LLM Router` 或 `Fallback` 降级机制。
3. **🛡️ Prompt Injection Wave（安全攻击波）**：将恶意/PII 请求占比临时拉高至 30%，测试 `AI Guardrails` 的防护效果。

### 4.5 模块 E：有限次 AI 架构师提示 (Limited AI Hints)
* 每个 Scenario 初始化 `hintsRemaining = 3`。
* 点击 **【Ask AI Architect (剩余 X 次)】** 按钮，前端将当前 `ScenarioBrief`、`Nodes & Edges JSON` 以及最近一次的 `SimulationSummary` 发送至后端 `/api/hint`。
* 后端 LLM 分析当前架构与目标 KPI 的差距，返回 1 条精准、不直接替用户画图但指明方向的建议（包含：`issueIdentified` 发现的问题、`suggestedAction` 建议增删或调整的组件、`expectedImpact` 预期收益）。
* 当 `hintsRemaining === 0` 时，按钮置灰并提示“本轮推演提示次数已用尽”。

### 4.6 模块 F：ARB 评审报告与版本对比 (ARB Report & Snapshot Diff)
* **综合评分算法（0–100 分，确定性代码计算）**：
  * 为保证 `v1 -> v2` 版本对比绝对客观、可复现，四维分数、总分与评级均由确定性 TypeScript 算法计算（不交由 LLM 随意打分）：
    * **性能分 (25%)**：基于 P99 延迟与目标延迟的达成度（含模型复杂度适配与 RAG 完整性惩罚）。
    * **成本分 (25%)**：基于预估月度成本与预算上限的达成度（越省钱分越高）。
    * **韧性分 (25%)**：基于全周期可用性、混沌演练期最低可用性以及是否配置容灾机制。
    * **安全分 (25%)**：基于敏感信息/攻击拦截率是否满足安全红线。
    * **总评级**：$\ge 90$ 为 `S`，$\ge 80$ 为 `A`，$\ge 65$ 为 `B`，$< 65$ 为 `C`。
* **多角色高管点评（LLM 生成，自动适配 EN/ZH）**：
  * 后端 LLM 接收已算好的客观四维分数、仿真指标（含混沌期极值）与拓扑结构，生成三位高管视角的犀利点评与 `keyTakeaways`：
  * **CFO 视角**：聚焦 Token 成本浪费、过度设计（Over-engineering）与 ROI。
  * **CISO 视角**：聚焦数据安全、Prompt 注入风险与合规红线。
  * **Chief Architect 视角**：聚焦单点故障（SPOF）、缓存策略、大小模型路由与扩展性。
* **版本快照对比（Snapshot Diff）**：
  * 支持将当前画布与仿真结果保存为快照（`v1`, `v2`, `v3`）。
  * 提供并排对比视图，高亮展示指标变化百分比（如：`月度成本 -$2,450 (-54%)`、`P99 延迟 -420ms (-38%)`）。
* **一键导出 ADR**：将最终方案的架构组件清单、仿真指标与 ARB 结论导出为标准 `.md` 文件。

---

## 5. 核心数据模型 (TypeScript Interfaces)

实施 Agent 可直接基于以下类型定义进行前后端开发：

```typescript
// 1. 业务需求说明书 (Scenario Brief)
export interface ScenarioBrief {
  id: string;
  title: string;
  industry: string;
  description: string;
  requiresRag?: boolean;          // 若为 true，缺少 Vector DB 将触发告警与扣分
  trafficProfile: {
    baseQps: number;
    simpleQueryRatio: number;     // 0 - 1
    complexQueryRatio: number;    // 0 - 1
    maliciousRatio: number;       // 0 - 1 (Prompt Injection / PII)
  };
  targets: {
    maxLatencyMs: number;
    maxMonthlyCostUsd: number;
    minAvailabilityPct: number;   // e.g., 99.5
    maxSecurityLeakPct: number;   // e.g., 0.5
  };
}

// 2. 画布节点类型与配置
export type ComponentType =
  | 'TRAFFIC_SOURCE'
  | 'API_GATEWAY'
  | 'AI_GUARDRAILS'
  | 'SEMANTIC_CACHE'
  | 'LLM_ROUTER'
  | 'VECTOR_DB'
  | 'FLAGSHIP_LLM'
  | 'LIGHTWEIGHT_LLM'
  | 'FALLBACK_BREAKER'
  | 'RESPONSE_SINK';

export interface ArchNodeData {
  label: string;
  type: ComponentType;
  config: {
    replicas?: number;            // 1 - 10
    tpmQuota?: number;            // 1 - 5
    cacheSize?: 'small' | 'medium' | 'large';
    strictness?: 'standard' | 'strict';
    enabled?: boolean;            // 用于 Fallback / Circuit Breaker
  };
  // 运行时遥测状态（由仿真引擎实时更新）
  telemetry?: {
    currentQps: number;
    utilization: number;          // 0 - 1.5+ (>1 表示过载)
    latencyMs: number;
    status: 'idle' | 'healthy' | 'warning' | 'overloaded';
  };
}

// 3. 实时仿真汇总指标 (HUD & 结算)
export interface SimulationMetrics {
  elapsedSec: number;
  totalRequests: number;
  successRatePct: number;
  p99LatencyMs: number;
  ttftMs: number;
  estimatedMonthlyCostUsd: number;
  cacheHitRatePct: number;
  securityLeakRatePct: number;
  // 全周期与混沌期极值统计（供 ARB 客观打分）
  summary?: {
    avgP99LatencyMs: number;
    peakP99LatencyMs: number;
    minAvailabilityPct: number;
    peakSecurityLeakPct: number;
    chaosTested: boolean;
    warnings: string[];           // 如模型复杂度不匹配、缺少 Vector DB
  };
  activeChaos: {
    trafficSpike: boolean;
    llmRateLimit: boolean;
    injectionWave: boolean;
  };
}

// 4. ARB 评审报告 (分数由确定性算法生成，点评由 LLM 生成)
export interface ARBReport {
  overallScore: number;           // 0 - 100
  grade: 'S' | 'A' | 'B' | 'C';
  dimensions: {
    performance: number;
    costEfficiency: number;
    resilience: number;
    security: number;
  };
  executiveReviews: {
    cfo: string;
    ciso: string;
    chiefArchitect: string;
  };
  keyTakeaways: string[];
  source: 'live-ai' | 'fallback';
}
```

---

## 6. UI/UX 布局与视觉规范

采用**单屏三栏式工作台布局（100vh，无页面级滚动条）**，支持 **Light / Dark 双主题切换（默认浅色主题 Light Mode）** 与 **EN / ZH 双语切换（默认英文）**：
* **浅色主题色板（默认）**：画布背景 `#F8FAFC`，面板卡片 `#FFFFFF`，边框 `#E4E4E7`，主文字 `#09090B`，状态色采用高对比度翠绿/琥珀/警示红。
* **深色主题色板**：画布背景 `#09090B`，面板卡片 `#18181B`，边框 `#27272A`，主文字 `#FAFAFA`。

* **顶部导航与实时遥测 HUD（高度 64px）**：
  * 左侧：Logo (`ArchSim Studio`) + 当前场景切换器（含“AI 定制新场景”弹窗按钮）。
  * 中间：4 个实时跳动的 KPI 胶囊（`P99 Latency`、`Monthly Cost`、`Availability`、`Security Leak`），达标显示翠绿色，超标闪烁警示红。
  * 右侧：`Run / Stop` 主按钮、`Save Snapshot`、`Hints (3/3)`、以及 **EN/ZH 语言切换** 与 **Light/Dark 主题切换** 按钮。
* **左侧边栏（宽度 240px）：AI-Native 组件库**：
  * 按类别分组展示可拖拽组件卡片，鼠标悬停显示组件简介与基础成本/延迟提示；底部提供 `Reset v0` 与 `Clear Canvas` 快捷操作。
* **中央区域（自适应）：交互式架构画布 + 可折叠遥测抽屉**：
  * 基于 React Flow 渲染，带微弱点阵网格背景。
  * 仿真运行时，连线变为流动的发光虚线，颜色随流量健康度动态变化（绿/黄/红）。
  * 底部居中悬浮 **Chaos Injection 控制条**（3 个故障演练开关）与 **播放进度条**。
  * 画布底部内置 **可折叠 Telemetry 抽屉**，使用 Recharts 实时绘制 `P99 / TTFT Latency` 与 `Monthly Cost / QPS` 时序折线图。
* **右侧边栏（宽度 340px）：多标签上下文面板**：
  * Tab 1：**需求单 (Brief)** — 展示业务背景与 4 项验收红线的实时勾选状态（Pass/Fail）。
  * Tab 2：**节点配置 (Inspector)** — 点击画布任意节点时自动切换，调整副本数、规格等参数。
  * Tab 3：**评审与对比 (ARB & Diff)** — 展示 ARB 雷达图、高管点评、版本快照对比及导出 ADR 按钮。

---

## 7. API 接口契约

实施 Agent 需在 `app/api/` 下实现以下 3 个核心端点（均使用 Zod 校验输出，优先调用在线 LLM，失败或无 Key 时自动降级并在响应中标注 `source`）：

1. `POST /api/scenario/generate`
   * **入参**：`{ prompt: string, locale: 'en' | 'zh' }`
   * **出参**：`{ scenario: ScenarioBrief, source: 'live-ai' | 'fallback' }`
2. `POST /api/hint`
   * **入参**：`{ scenario: ScenarioBrief, nodes: ArchNode[], edges: ArchEdge[], metrics: SimulationMetrics, locale: 'en' | 'zh' }`
   * **出参**：`{ issueIdentified: string, suggestedAction: string, expectedImpact: string, source: 'live-ai' | 'fallback' }`
3. `POST /api/arb/evaluate`
   * **入参**：`{ scenario: ScenarioBrief, nodes: ArchNode[], edges: ArchEdge[], metrics: SimulationMetrics, scores: ARBReport['dimensions'] & { overallScore: number; grade: ARBReport['grade'] }, locale: 'en' | 'zh' }`
   * **出参**：`{ executiveReviews: ARBReport['executiveReviews'], keyTakeaways: string[], source: 'live-ai' | 'fallback' }`

---

## 8. 分阶段实施路线图 (供实施 Agent 执行)

* **Phase 1：基础骨架、双语双主题与交互画布**
  * 初始化 Next.js + Tailwind + Shadcn/UI + Zustand + React Flow，预留 `.env.example` / `.env.local`（含 DeepSeek 与小米 MiMo 配置模板）。
  * 完成三栏式工作台布局、Light/Dark 双主题切换（默认浅色）、EN/ZH 双语切换（默认英文）、10 个自定义 AI-Native 节点组件（支持中间组件多实例与 `LLM Router` 双端口）、3 个预设场景及 v0 初始架构、拖拽连线与右侧节点配置面板。
* **Phase 2：前端实时仿真引擎、混沌开关与遥测图表**
  * 实现 `src/engine/simulator.ts`，完成 DAG 流量传播、QPS 负载、TTFT/P99 延迟、缓存短路、Router 分流、Fallback 降级、模型复杂度/RAG 约束、成本与安全泄露率计算，以及稳态+混沌期双轨统计。
  * 接入顶部 HUD 实时刷新、节点过载告警、连线光束动画、底部 3 个 Chaos Injection 开关与可折叠 Recharts 实时遥测抽屉。
* **Phase 3：AI 能力集成（场景生成、Hint、ARB 报告）**
  * 接入 OpenAI-Compatible LLM API（联网优先 + 本地规则降级），实现自然语言生成 Scenario Brief、3 次限额的 AI Hint 弹窗、确定性 ARB 四维评分算法与多角色高管点评（含 Recharts 四维雷达图）。
* **Phase 4：售前交付增强（快照对比与 ADR 导出）**
  * 实现 `v1 / v2` 快照保存与指标 Diff 对比视图，完成一键导出 Markdown 格式 ADR 文档功能。