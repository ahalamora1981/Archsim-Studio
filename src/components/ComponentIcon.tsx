"use client";

import {
  Activity,
  ArrowUpDown,
  Binary,
  Brain,
  Cpu,
  Database,
  Eye,
  GitFork,
  HardDrive,
  Layers,
  ListOrdered,
  Lock,
  Plug,
  Radio,
  Search,
  Server,
  ShieldAlert,
  ShieldCheck,
  Zap,
} from "lucide-react";
import type { ComponentType } from "@/types/archsim";

export function ComponentIcon({
  type,
  className = "w-4 h-4",
}: {
  type: ComponentType;
  className?: string;
}) {
  switch (type) {
    case "TRAFFIC_SOURCE":
      return <Radio className={className} />;
    case "API_GATEWAY":
      return <Server className={className} />;
    case "AI_GUARDRAILS":
      return <ShieldCheck className={className} />;
    case "PII_VAULT":
      return <Lock className={className} />;
    case "SEMANTIC_CACHE":
      return <Layers className={className} />;
    case "LLM_ROUTER":
      return <GitFork className={className} />;
    case "MCP_GATEWAY":
      return <Plug className={className} />;
    case "CONVERSATION_MEMORY":
      return <Brain className={className} />;
    case "EMBEDDING_MODEL":
      return <Binary className={className} />;
    case "VECTOR_DB":
      return <Database className={className} />;
    case "BM25_SEARCH":
      return <Search className={className} />;
    case "RERANKER":
      return <ArrowUpDown className={className} />;
    case "FLAGSHIP_LLM":
      return <Cpu className={className} />;
    case "LIGHTWEIGHT_LLM":
      return <Zap className={className} />;
    case "PRIVATE_LLM":
      return <HardDrive className={className} />;
    case "FALLBACK_BREAKER":
      return <ShieldAlert className={className} />;
    case "ASYNC_QUEUE":
      return <ListOrdered className={className} />;
    case "LLMOPS_OBSERVABILITY":
      return <Eye className={className} />;
    case "RESPONSE_SINK":
      return <Activity className={className} />;
  }
}
