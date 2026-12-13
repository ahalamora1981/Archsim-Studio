# ArchSim Studio

**Interactive Enterprise AI / GenAI Architecture Simulation Workbench**  
*面向企业级 AI / Generative AI 应用架构的交互式仿真沙盘与售前推演工作台*

[![Next.js](https://img.shields.io/badge/Next.js-15-black?logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-149ECA?logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript)](https://www.typescriptlang.org/)
[![React Flow](https://img.shields.io/badge/React_Flow-v12-FF0072)](https://reactflow.dev/)

---

## Overview

In enterprise GenAI pre-sales consulting and discovery workshops, architects and stakeholders struggle to quantify trade-offs across **latency (P99 / TTFT)**, **monthly token spend**, **availability**, and **data security (PII / Prompt Injection)** before committing cloud budget and engineering effort.

**ArchSim Studio** combines a real-time discrete-tick DAG simulation engine with an OpenAI-compatible AI Architect copilot so teams can design, stress-test, chaos-drill, evaluate, and document enterprise GenAI architectures in minutes.

---

## Key Features

* **19 AI-Native Architecture Components** (grouped into collapsible categories with hover-flyout drag-and-drop):
  * **Gateway & Privacy**: `API Gateway`, `AI Guardrails` *(Input / Output / Both)*, `PII Redaction Vault`
  * **Agent & Orchestration**: `Semantic Cache`, `LLM Router` *(Dual-Port Simple/Complex)*, `MCP / Tool Gateway`, `Conversation Memory`
  * **RAG & Hybrid Retrieval**: `Embedding Model`, `Vector DB` *(IVF / HNSW / Flat)*, `BM25 Search` *(Dense + Sparse Hybrid)*, `Reranker`
  * **Model Inference**: `Flagship LLM`, `Lightweight LLM`, `Private LLM (vLLM)` *(Dedicated GPU fixed-cost vs per-token API trade-off)*
  * **Resilience & LLMOps**: `Fallback Breaker`, `Async Buffer Queue`, `LLMOps Observability`
* **Real-Time Simulation Engine (200ms Tick)**:
  * Live DAG flow propagation, multi-instance parallel fan-out, queuing latency penalties (`>80%` warning / `>100%` drop), Semantic Cache short-circuiting, Hybrid RAG grounding bonuses, Reranker token compression, and LLM parameter physics (`Context Window`, `Temperature`, `Max Output Tokens`).
  * Live **Recharts Telemetry Drawer** streaming P99/TTFT latency and estimated monthly cost.
* **Chaos Injection Drills**:
  * Toggle **3x Traffic Spike**, **Primary LLM Rate Limit (20% capacity)**, and **Prompt Injection Wave (30% malicious)** live during simulation.
* **Live AI Copilot (Multi-Provider + Auto Failover)**:
  * **AI Scenario Brief Generator**: Parse plain-language business requirements into structured traffic profiles and SLA redlines.
  * **Limited AI Architect Hints (3/3)**: Diagnoses live topology bottlenecks with actionable guidance.
  * **ARB Evaluation Panel**: Deterministic 4-dimension scoring (`Performance`, `Cost Efficiency`, `Resilience`, `Security`, S/A/B/C grade) paired with LLM-generated **CFO / CISO / Chief Architect** executive reviews.
  * Runtime provider switching in **Settings** between **Xiaomi MiMo** (default) and **DeepSeek**, with automatic failover and offline rule-based fallback.
* **Pre-Sales Delivery & Guided Learning**:
  * **Version Snapshots (`v1 → v2`) & Side-by-Side Diff** persisted in `localStorage`.
  * **One-Click ADR Export (`.md`)** with full BOM, telemetry, ARB reviews, and iteration diff.
  * **3 Interactive Spotlight Tutorials** + **In-App Architect Manual & Playbook** (EN / ZH bilingual, Dark / Light theme).

---

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env.local` and add your API key(s):

```bash
cp .env.example .env.local
```

```env
# Primary Provider: Xiaomi MiMo (Default)
LLM_PROVIDER=xiaomi-mimo
LLM_BASE_URL=https://api.xiaomimimo.com/v1
LLM_MODEL=mimo-v2.6-flash
LLM_API_KEY=your_mimo_api_key

# Backup Provider: DeepSeek (Automatic Failover)
LLM_BACKUP_PROVIDER=deepseek
LLM_BACKUP_BASE_URL=https://api.deepseek.com
LLM_BACKUP_MODEL=deepseek-flash
LLM_BACKUP_API_KEY=your_deepseek_api_key

LLM_TIMEOUT_MS=15000
```

> **Offline / No-Key Mode**: If no API key is configured or live requests time out, ArchSim Studio gracefully falls back to its built-in deterministic rule engine so demos never stall.

### 3. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Tech Stack

* **Framework**: Next.js 15 (App Router + Turbopack), React 19, TypeScript
* **Canvas & Visualization**: `@xyflow/react` (React Flow v12), Recharts, Lucide React
* **Styling & State**: Tailwind CSS v4, Zustand
* **AI & Validation**: Vercel AI SDK (`ai` + `@ai-sdk/openai` OpenAI-compatible mode), Zod

---

## Project Structure

```text
src/
├── app/
│   ├── api/
│   │   ├── scenario/generate/route.ts   # Natural-language ScenarioBrief generator
│   │   ├── hint/route.ts                # Limited AI Architect Hint endpoint
│   │   └── arb/evaluate/route.ts        # CFO / CISO / Chief Architect ARB reviews
│   ├── globals.css                      # Dark / Light theme tokens & flow animations
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── Workbench.tsx                    # Main 3-column workbench shell
│   ├── TopNavbar.tsx                    # Live KPI HUD, scenario switcher & controls
│   ├── LeftPalette.tsx                  # Collapsible 19-component palette + hover flyout
│   ├── ArchitectureCanvas.tsx           # React Flow canvas, Chaos bar & Telemetry drawer
│   ├── ArchNodeCard.tsx                 # Custom telemetry-aware component nodes
│   ├── RightPanel.tsx                   # Brief, rich Inspector & ARB/Diff tabs
│   ├── ArbRadarPanel.tsx                # 4-dimension radar, snapshots, diff & ADR export
│   ├── TelemetryCharts.tsx              # Real-time Recharts latency & cost charts
│   ├── TourOverlay.tsx                  # Interactive spotlight tutorial engine
│   ├── UserManualModal.tsx              # Built-in Architect Manual & Playbook
│   └── SettingsModal.tsx                # Runtime LLM provider & workspace settings
├── data/
│   ├── components.ts                    # 19 AI-Native component specs & defaults
│   ├── presets.ts                       # 3 preset enterprise scenarios with v0 baselines
│   └── tutorials.ts                     # 3 scenario-specific 7-step walkthroughs
├── engine/
│   ├── simulator.ts                     # Pure TypeScript 200ms DAG simulation engine
│   └── scoring.ts                       # Deterministic 4-dimension ARB scorer
├── lib/
│   ├── llm.ts                           # Multi-provider Live-First LLM failover client
│   ├── adr.ts                           # Markdown ADR generator & downloader
│   └── i18n.ts                          # EN / ZH bilingual dictionary
└── store/
    └── useArchSimStore.ts               # Zustand store + localStorage persistence
```

---

## License

MIT
