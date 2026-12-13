"use client";

import { useRef, useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { COMPONENT_SPECS, PALETTE_GROUPS } from "@/data/components";
import { t } from "@/lib/i18n";
import { useArchSimStore } from "@/store/useArchSimStore";
import type { ComponentCategory, ComponentType } from "@/types/archsim";
import { ComponentIcon } from "./ComponentIcon";

interface FlyoutState {
  groupId: ComponentCategory;
  top: number;
}

export function LeftPalette() {
  const { locale, addComponentNode, resetToBaseline, clearCanvas } = useArchSimStore();

  // Default: all component groups collapsed
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});
  const [flyout, setFlyout] = useState<FlyoutState | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancelClose = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const scheduleClose = () => {
    cancelClose();
    closeTimerRef.current = setTimeout(() => {
      setFlyout(null);
    }, 130);
  };

  const allExpanded = PALETTE_GROUPS.every((g) => Boolean(expandedGroups[g.id]));

  const toggleAllGroups = () => {
    setFlyout(null);
    if (allExpanded) {
      setExpandedGroups({});
    } else {
      const next: Record<string, boolean> = {};
      PALETTE_GROUPS.forEach((g) => {
        next[g.id] = true;
      });
      setExpandedGroups(next);
    }
  };

  const toggleGroup = (id: ComponentCategory) => {
    setExpandedGroups((prev) => {
      const nextOpen = !prev[id];
      if (nextOpen && flyout?.groupId === id) {
        setFlyout(null);
      }
      return { ...prev, [id]: nextOpen };
    });
  };

  const handleGroupMouseEnter = (
    id: ComponentCategory,
    event: React.MouseEvent<HTMLDivElement>
  ) => {
    if (expandedGroups[id]) return;
    cancelClose();
    const rect = event.currentTarget.getBoundingClientRect();
    const group = PALETTE_GROUPS.find((g) => g.id === id);
    const estHeight = 46 + (group?.items.length ?? 2) * 58;
    const clampedTop = Math.min(
      Math.max(72, rect.top),
      Math.max(72, window.innerHeight - estHeight - 16)
    );
    setFlyout({ groupId: id, top: clampedTop });
  };

  const onDragStart = (event: React.DragEvent, type: ComponentType) => {
    event.dataTransfer.setData("application/archsim-node", type);
    event.dataTransfer.effectAllowed = "move";
    // Dismiss flyout slightly after drag starts so canvas stays unobstructed
    setTimeout(() => setFlyout(null), 80);
  };

  const activeFlyoutGroup = flyout
    ? PALETTE_GROUPS.find((g) => g.id === flyout.groupId) ?? null
    : null;

  const renderComponentCard = (type: ComponentType) => {
    const spec = COMPONENT_SPECS[type];
    return (
      <div
        key={type}
        draggable
        onDragStart={(e) => onDragStart(e, type)}
        title={locale === "zh" ? spec.descriptionZh : spec.descriptionEn}
        className="group p-2 rounded-lg border cursor-grab active:cursor-grabbing flex items-center gap-2.5 transition-colors"
        style={{
          background: "var(--bg-panel)",
          borderColor: "var(--border-main)",
        }}
      >
        <span
          className="w-7 h-7 rounded-md flex items-center justify-center shrink-0"
          style={{
            background: `${spec.accentColor}18`,
            color: spec.accentColor,
          }}
        >
          <ComponentIcon type={type} className="w-3.5 h-3.5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="font-medium truncate">{spec.label}</div>
          <div
            className="text-[11px] font-mono truncate"
            style={{ color: "var(--text-muted)" }}
          >
            {spec.specsShort}
          </div>
        </div>
        <button
          type="button"
          onClick={() => addComponentNode(type)}
          className="opacity-0 group-hover:opacity-100 p-1 rounded border cursor-pointer transition-opacity"
          style={{
            background: "var(--bg-subtle)",
            borderColor: "var(--border-main)",
            color: "var(--text-primary)",
          }}
          title={`Add ${spec.label}`}
        >
          <Plus className="w-3 h-3" />
        </button>
      </div>
    );
  };

  return (
    <aside
      data-tour="left-palette"
      className="w-60 shrink-0 border-r flex flex-col min-h-0 select-none relative"
      style={{ background: "var(--bg-panel)", borderColor: "var(--border-main)" }}
    >
      <div
        className="px-3.5 py-3 border-b flex items-center justify-between"
        style={{ borderColor: "var(--border-main)" }}
      >
        <div>
          <div className="text-xs font-semibold">{t(locale, "paletteTitle")}</div>
          <div className="text-[11px] mt-0.5" style={{ color: "var(--text-muted)" }}>
            {t(locale, "paletteHint")}
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={toggleAllGroups}
            className="p-1 rounded border cursor-pointer transition-colors"
            style={{
              background: "var(--bg-subtle)",
              borderColor: "var(--border-main)",
              color: "var(--text-secondary)",
            }}
            title={
              allExpanded
                ? locale === "zh"
                  ? "全部折叠"
                  : "Collapse All"
                : locale === "zh"
                  ? "全部展开"
                  : "Expand All"
            }
          >
            {allExpanded ? (
              <ChevronsDownUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronsUpDown className="w-3.5 h-3.5" />
            )}
          </button>
          <span
            className="text-[11px] font-mono px-1.5 py-0.5 rounded"
            style={{ background: "var(--bg-subtle)", color: "var(--text-muted)" }}
          >
            19
          </span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5 text-xs">
        {PALETTE_GROUPS.map((group) => {
          const isOpen = Boolean(expandedGroups[group.id]);
          const isHovered = flyout?.groupId === group.id;
          return (
            <div
              key={group.id}
              onMouseEnter={(e) => handleGroupMouseEnter(group.id, e)}
              onMouseLeave={scheduleClose}
              className="rounded-lg border overflow-hidden transition-colors"
              style={{
                background: "var(--bg-canvas)",
                borderColor: isHovered ? "var(--brand)" : "var(--border-main)",
              }}
            >
              <button
                type="button"
                onClick={() => toggleGroup(group.id)}
                className="w-full px-2.5 py-2 flex items-center justify-between gap-2 text-left cursor-pointer transition-colors"
                style={{ color: "var(--text-primary)" }}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  {isOpen ? (
                    <ChevronDown className="w-3.5 h-3.5 shrink-0" style={{ color: "var(--text-muted)" }} />
                  ) : (
                    <ChevronRight
                      className="w-3.5 h-3.5 shrink-0"
                      style={{ color: isHovered ? "var(--brand-text)" : "var(--text-muted)" }}
                    />
                  )}
                  <span className="text-[11px] font-semibold truncate">
                    {t(locale, group.titleKey)}
                  </span>
                </div>
                <span
                  className="text-[10px] font-mono px-1.5 py-0.5 rounded shrink-0"
                  style={{ background: "var(--bg-subtle)", color: "var(--text-muted)" }}
                >
                  {group.items.length}
                </span>
              </button>

              {isOpen && (
                <div
                  className="p-2 pt-1.5 space-y-1.5 border-t"
                  style={{ borderColor: "var(--border-main)" }}
                >
                  {group.items.map(renderComponentCard)}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Hover Flyout Popover for Collapsed Groups */}
      {flyout && activeFlyoutGroup && !expandedGroups[activeFlyoutGroup.id] && (
        <div
          onMouseEnter={cancelClose}
          onMouseLeave={scheduleClose}
          className="fixed left-[244px] z-50 w-64 rounded-xl border p-2.5 shadow-2xl space-y-2 text-xs"
          style={{
            top: flyout.top,
            background: "var(--bg-panel)",
            borderColor: "var(--border-strong)",
          }}
        >
          <div className="flex items-center justify-between px-1 pb-1.5 border-b" style={{ borderColor: "var(--border-main)" }}>
            <span className="text-[11px] font-semibold" style={{ color: "var(--brand-text)" }}>
              {t(locale, activeFlyoutGroup.titleKey)}
            </span>
            <span className="text-[10px] font-mono" style={{ color: "var(--text-muted)" }}>
              {activeFlyoutGroup.items.length}
            </span>
          </div>
          <div className="space-y-1.5">
            {activeFlyoutGroup.items.map(renderComponentCard)}
          </div>
        </div>
      )}

      {/* Bottom Canvas Controls */}
      <div
        className="p-2.5 border-t flex items-center gap-1.5"
        style={{ borderColor: "var(--border-main)" }}
      >
        <button
          onClick={resetToBaseline}
          className="flex-1 py-1.5 rounded-md text-xs font-medium border flex items-center justify-center gap-1 cursor-pointer transition-colors"
          style={{
            background: "var(--bg-subtle)",
            borderColor: "var(--border-main)",
            color: "var(--text-primary)",
          }}
        >
          <RotateCcw className="w-3 h-3" />
          <span>{t(locale, "resetV0")}</span>
        </button>
        <button
          onClick={clearCanvas}
          className="flex-1 py-1.5 rounded-md text-xs font-medium border flex items-center justify-center gap-1 cursor-pointer transition-colors"
          style={{
            background: "var(--bg-panel)",
            borderColor: "var(--border-main)",
            color: "var(--text-secondary)",
          }}
        >
          <Trash2 className="w-3 h-3" />
          <span>{t(locale, "clearCanvas")}</span>
        </button>
      </div>
    </aside>
  );
}
