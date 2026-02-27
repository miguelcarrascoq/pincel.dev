"use client";

import { useEffect, useState } from "react";
import {
  Excalidraw,
  MainMenu,
  convertToExcalidrawElements,
} from "@excalidraw/excalidraw";
import "@excalidraw/excalidraw/index.css";

const defaultWelcomeScene: Parameters<typeof convertToExcalidrawElements>[0] = [
  {
    type: "diamond",
    x: 150,
    y: 93,
    width: 100,
    height: 80,
    strokeColor: "#b197fc",
    backgroundColor: "#e5dbff",
    fillStyle: "solid",
    strokeWidth: 2,
    strokeStyle: "solid",
    label: {
      text: "Idea",
      fontSize: 22,
      strokeColor: "#5f3dc4",
      textAlign: "center",
      verticalAlign: "middle",
    },
  },
  {
    type: "arrow",
    x: 200,
    y: 175,
    width: 0,
    height: 89,
    points: [[0, 0], [0, 89]],
    strokeColor: "#9ca3af",
    backgroundColor: "transparent",
    fillStyle: "solid",
    strokeWidth: 2,
    strokeStyle: "solid",
    endArrowhead: "triangle",
  },
  {
    type: "rectangle",
    x: 140,
    y: 262,
    width: 120,
    height: 70,
    strokeColor: "#69db7c",
    backgroundColor: "#d3f9d8",
    fillStyle: "solid",
    strokeWidth: 2,
    strokeStyle: "solid",
    label: {
      text: "Brush",
      fontSize: 22,
      strokeColor: "#2f9e44",
      textAlign: "center",
      verticalAlign: "middle",
    },
  },
  {
    type: "arrow",
    x: 200,
    y: 334,
    width: 0,
    height: 81,
    points: [[0, 0], [0, 81]],
    strokeColor: "#9ca3af",
    backgroundColor: "transparent",
    fillStyle: "solid",
    strokeWidth: 2,
    strokeStyle: "solid",
    endArrowhead: "triangle",
  },
  {
    type: "ellipse",
    x: 150,
    y: 415,
    width: 100,
    height: 70,
    strokeColor: "#ffa94d",
    backgroundColor: "#ffe8cc",
    fillStyle: "solid",
    strokeWidth: 2,
    strokeStyle: "solid",
    label: {
      text: "Art",
      fontSize: 22,
      strokeColor: "#e8590c",
      textAlign: "center",
      verticalAlign: "middle",
    },
  },
];

const rawElements = convertToExcalidrawElements(defaultWelcomeScene, {
  regenerateIds: false,
});

// Force gray stroke on arrows so they're visible in dark mode
rawElements.forEach((el) => {
  if (el.type === "arrow") {
    (el as Record<string, unknown>).strokeColor = "#9ca3af";
  }
});

const initialElements = rawElements;

export default function ExcalidrawScene() {
  const [excalidrawAPI, setExcalidrawAPI] = useState<{
    scrollToContent: (
      target?: unknown,
      opts?: { fitToContent?: boolean; animate?: boolean }
    ) => void;
  } | null>(null);

  useEffect(() => {
    if (!excalidrawAPI) return;
    const timer = setTimeout(() => {
      excalidrawAPI.scrollToContent(initialElements, {
        fitToContent: true,
        animate: false,
      });
    }, 100);
    return () => clearTimeout(timer);
  }, [excalidrawAPI]);

  return (
    <div style={{ width: "100vw", height: "100vh" }}>
      <Excalidraw
        theme="dark"
        initialData={{
          elements: initialElements,
          appState: {
            theme: "dark",
            currentItemStrokeColor: "#ffffff",
          },
        }}
        excalidrawAPI={(api) => setExcalidrawAPI(api as typeof excalidrawAPI)}
      >
        <MainMenu>
          <MainMenu.DefaultItems.LoadScene />
          <MainMenu.DefaultItems.SaveToActiveFile />
          <MainMenu.DefaultItems.SaveAsImage />
          <MainMenu.DefaultItems.CommandPalette />
          <MainMenu.DefaultItems.SearchMenu />
          <MainMenu.DefaultItems.Help />
          <MainMenu.DefaultItems.ClearCanvas />
          <MainMenu.DefaultItems.ToggleTheme />
          <MainMenu.DefaultItems.ChangeCanvasBackground />
          <MainMenu.DefaultItems.Export />
          <MainMenu.DefaultItems.LiveCollaborationTrigger
            onSelect={() => {}}
            isCollaborating={false}
          />
        </MainMenu>
      </Excalidraw>
    </div>
  );
}
