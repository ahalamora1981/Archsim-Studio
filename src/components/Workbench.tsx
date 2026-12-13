"use client";

import { useEffect } from "react";
import { useArchSimStore } from "@/store/useArchSimStore";
import { TopNavbar } from "./TopNavbar";
import { LeftPalette } from "./LeftPalette";
import { ArchitectureCanvas } from "./ArchitectureCanvas";
import { RightPanel } from "./RightPanel";
import { ScenarioGeneratorModal } from "./ScenarioGeneratorModal";
import { HintModal } from "./HintModal";
import { TourPickerModal } from "./TourPickerModal";
import { TourOverlay } from "./TourOverlay";
import { UserManualModal } from "./UserManualModal";
import { SettingsModal } from "./SettingsModal";

export function Workbench() {
  const { theme, isRunning, stepSimulation, hydrateFromStorage, toastMessage } = useArchSimStore();

  useEffect(() => {
    hydrateFromStorage();
  }, [hydrateFromStorage]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [theme]);

  useEffect(() => {
    if (!isRunning) return;
    const id = setInterval(() => {
      stepSimulation();
    }, 200);
    return () => clearInterval(id);
  }, [isRunning, stepSimulation]);

  return (
    <div
      className="flex flex-col h-screen w-screen overflow-hidden"
      style={{ background: "var(--bg-canvas)", color: "var(--text-primary)" }}
    >
      <TopNavbar />
      <div className="flex-1 flex min-h-0 overflow-hidden">
        <LeftPalette />
        <ArchitectureCanvas />
        <RightPanel />
      </div>

      <ScenarioGeneratorModal />
      <HintModal />
      <TourPickerModal />
      <TourOverlay />
      <UserManualModal />
      <SettingsModal />

      {toastMessage && (
        <div
          className="fixed bottom-16 right-6 z-50 px-3.5 py-2 rounded-lg border text-xs font-medium shadow-lg"
          style={{
            background: "var(--bg-panel)",
            borderColor: "var(--border-strong)",
            color: "var(--text-primary)",
          }}
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
