"use client";

import { Cpu, Globe, Moon, Settings, Sliders, Sun, Trash2, X } from "lucide-react";
import { useArchSimStore } from "@/store/useArchSimStore";

export function SettingsModal() {
  const {
    locale,
    theme,
    settings,
    settingsModalOpen,
    snapshots,
    setSettingsModalOpen,
    updateSettings,
    toggleLocale,
    toggleTheme,
    clearLocalData,
  } = useArchSimStore();

  if (!settingsModalOpen) return null;

  const isZh = locale === "zh";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(9, 9, 11, 0.55)", backdropFilter: "blur(3px)" }}
      onClick={() => setSettingsModalOpen(false)}
    >
      <div
        className="w-full max-w-lg max-h-[85vh] rounded-2xl border shadow-2xl flex flex-col overflow-hidden"
        style={{ background: "var(--bg-panel)", borderColor: "var(--border-strong)" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="px-5 py-4 border-b flex items-center justify-between shrink-0"
          style={{ borderColor: "var(--border-main)" }}
        >
          <div className="flex items-center gap-2.5">
            <span
              className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ background: "var(--brand-soft)", color: "var(--brand-text)" }}
            >
              <Settings className="w-4 h-4" />
            </span>
            <div>
              <h3 className="text-sm font-semibold">{isZh ? "系统设置" : "Settings"}</h3>
              <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                {isZh
                  ? "配置主力 AI 模型、仿真引擎偏好与界面外观"
                  : "Configure primary LLM provider, simulation behavior, and workspace preferences"}
              </p>
            </div>
          </div>
          <button
            onClick={() => setSettingsModalOpen(false)}
            className="p-1.5 rounded-lg cursor-pointer"
            style={{ color: "var(--text-muted)" }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
          {/* Section 1: AI Provider */}
          <div className="space-y-2.5">
            <div className="font-semibold flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5" style={{ color: "var(--brand-text)" }} />
              <span>{isZh ? "主力大模型引擎 (Primary LLM)" : "Primary LLM Provider"}</span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <ProviderCard
                active={settings.llmProvider === "xiaomi-mimo"}
                onClick={() => updateSettings({ llmProvider: "xiaomi-mimo" })}
                title="Xiaomi MiMo"
                subtitle="mimo-v2.6-flash"
                badge={isZh ? "默认" : "Default"}
              />
              <ProviderCard
                active={settings.llmProvider === "deepseek"}
                onClick={() => updateSettings({ llmProvider: "deepseek" })}
                title="DeepSeek"
                subtitle="deepseek-flash"
                badge={isZh ? "备用可选" : "Alternate"}
              />
            </div>

            <ToggleRow
              label={isZh ? "启用自动容灾切换 (Auto Failover)" : "Automatic Backup Failover"}
              desc={
                isZh
                  ? "当主力模型超时或异常时，自动切至备用模型（两家均不可用时降级本地规则）。"
                  : "Automatically switch to the backup provider if primary fails or times out."
              }
              checked={settings.allowBackupFailover}
              onToggle={() =>
                updateSettings({ allowBackupFailover: !settings.allowBackupFailover })
              }
            />
          </div>

          {/* Section 2: Simulation & Canvas Preferences */}
          <div className="space-y-2.5 pt-3 border-t" style={{ borderColor: "var(--border-main)" }}>
            <div className="font-semibold flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5" style={{ color: "var(--brand-text)" }} />
              <span>{isZh ? "仿真与画布偏好" : "Simulation & Canvas"}</span>
            </div>

            <div
              className="p-3 rounded-xl border space-y-2"
              style={{ background: "var(--bg-canvas)", borderColor: "var(--border-main)" }}
            >
              <div className="font-medium">
                {isZh ? "单轮仿真时长 (Duration)" : "Simulation Run Duration"}
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {([15, 30, 60] as const).map((sec) => {
                  const active = settings.simDurationSec === sec;
                  return (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => updateSettings({ simDurationSec: sec })}
                      className="py-1.5 rounded-md border text-xs font-mono font-medium cursor-pointer"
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
                      {sec}s {sec === 30 ? (isZh ? "(默认)" : "(Default)") : ""}
                    </button>
                  );
                })}
              </div>
            </div>

            <ToggleRow
              label={isZh ? "启动仿真时自动展开遥测折线图" : "Auto-Open Telemetry Drawer"}
              desc={
                isZh
                  ? "点击 Run Simulation 时自动展开底部 Recharts 实时延迟与成本图表。"
                  : "Automatically expand the live latency & cost chart drawer when running simulations."
              }
              checked={settings.autoOpenDrawer}
              onToggle={() => updateSettings({ autoOpenDrawer: !settings.autoOpenDrawer })}
            />

            <ToggleRow
              label={isZh ? "显示画布右下角小地图 (MiniMap)" : "Show Canvas MiniMap"}
              desc={
                isZh
                  ? "在大型拓扑中快速定位节点，关闭可获得更纯粹的画布视野。"
                  : "Show overview minimap in the bottom-right corner of the architecture canvas."
              }
              checked={settings.showMiniMap}
              onToggle={() => updateSettings({ showMiniMap: !settings.showMiniMap })}
            />
          </div>

          {/* Section 3: Appearance & Language */}
          <div className="space-y-2.5 pt-3 border-t" style={{ borderColor: "var(--border-main)" }}>
            <div className="font-semibold flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5" style={{ color: "var(--brand-text)" }} />
              <span>{isZh ? "外观与语言" : "Appearance & Language"}</span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div
                className="p-3 rounded-xl border flex items-center justify-between"
                style={{ background: "var(--bg-canvas)", borderColor: "var(--border-main)" }}
              >
                <span className="font-medium">{isZh ? "界面主题" : "Theme"}</span>
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="px-2.5 py-1 rounded-md border flex items-center gap-1.5 cursor-pointer font-medium"
                  style={{
                    background: "var(--bg-panel)",
                    borderColor: "var(--border-main)",
                    color: "var(--text-primary)",
                  }}
                >
                  {theme === "dark" ? (
                    <>
                      <Moon className="w-3 h-3" />
                      <span>Dark</span>
                    </>
                  ) : (
                    <>
                      <Sun className="w-3 h-3" />
                      <span>Light</span>
                    </>
                  )}
                </button>
              </div>

              <div
                className="p-3 rounded-xl border flex items-center justify-between"
                style={{ background: "var(--bg-canvas)", borderColor: "var(--border-main)" }}
              >
                <span className="font-medium">{isZh ? "显示语言" : "Language"}</span>
                <button
                  type="button"
                  onClick={toggleLocale}
                  className="px-2.5 py-1 rounded-md border cursor-pointer font-mono font-semibold"
                  style={{
                    background: "var(--bg-panel)",
                    borderColor: "var(--border-main)",
                    color: "var(--text-primary)",
                  }}
                >
                  {locale === "en" ? "English" : "中文"}
                </button>
              </div>
            </div>
          </div>

          {/* Section 4: Local Data */}
          <div className="pt-3 border-t flex items-center justify-between gap-3" style={{ borderColor: "var(--border-main)" }}>
            <div>
              <div className="font-medium">{isZh ? "本地持久化数据" : "Local Workspace Data"}</div>
              <div className="text-[11px] mt-0.5" style={{ color: "var(--text-muted)" }}>
                {isZh
                  ? `当前已保存 ${snapshots.length} 个版本快照与自定义场景`
                  : `${snapshots.length} saved snapshots stored in browser localStorage`}
              </div>
            </div>
            <button
              type="button"
              onClick={() => clearLocalData()}
              className="px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 cursor-pointer shrink-0"
              style={{
                background: "var(--rose-bg)",
                borderColor: "var(--rose-border)",
                color: "var(--rose-text)",
              }}
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{isZh ? "重置数据" : "Clear Data"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ProviderCard({
  active,
  onClick,
  title,
  subtitle,
  badge,
}: {
  active: boolean;
  onClick: () => void;
  title: string;
  subtitle: string;
  badge: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="p-3 rounded-xl border text-left cursor-pointer transition-all space-y-1"
      style={{
        background: active ? "var(--brand-soft)" : "var(--bg-canvas)",
        borderColor: active ? "var(--brand)" : "var(--border-main)",
      }}
    >
      <div className="flex items-center justify-between gap-1">
        <span className="font-semibold text-xs">{title}</span>
        <span
          className="px-1.5 py-0.5 rounded text-[10px] font-medium"
          style={
            active
              ? { background: "var(--brand)", color: "#FFFFFF" }
              : { background: "var(--bg-subtle)", color: "var(--text-muted)" }
          }
        >
          {badge}
        </span>
      </div>
      <div className="font-mono text-[11px]" style={{ color: "var(--text-muted)" }}>
        {subtitle}
      </div>
    </button>
  );
}

function ToggleRow({
  label,
  desc,
  checked,
  onToggle,
}: {
  label: string;
  desc: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <div
      className="p-3 rounded-xl border flex items-center justify-between gap-3"
      style={{ background: "var(--bg-canvas)", borderColor: "var(--border-main)" }}
    >
      <div className="min-w-0">
        <div className="font-medium">{label}</div>
        <div className="text-[11px] mt-0.5 leading-snug" style={{ color: "var(--text-muted)" }}>
          {desc}
        </div>
      </div>
      <button
        type="button"
        onClick={onToggle}
        className="px-3 py-1 rounded-full text-[11px] font-semibold cursor-pointer shrink-0"
        style={
          checked
            ? { background: "var(--emerald-bg)", color: "var(--emerald-text)" }
            : { background: "var(--bg-subtle)", color: "var(--text-muted)" }
        }
      >
        {checked ? "ON" : "OFF"}
      </button>
    </div>
  );
}
