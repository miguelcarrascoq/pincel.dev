"use client";

import { Excalidraw, convertToExcalidrawElements } from "@excalidraw/excalidraw";
import "@excalidraw/excalidraw/index.css";

const defaultWelcomeScene = [
  // Idea (diamond) – top
  {
    type: "diamond" as const,
    id: "idea",
    x: 150,
    y: 145,
    width: 100,
    height: 80,
    strokeWidth: 2,
    strokeColor: "#b197fc",
    backgroundColor: "#e5dbff",
    fillStyle: "solid" as const,
    label: {
      text: "Idea",
      fontSize: 22,
      strokeColor: "#5f3dc4",
    },
  },
  // Arrow: Idea ↓ Brush (from diamond bottom to brush top)
  {
    type: "arrow" as const,
    x: 200,
    y: 225,
    points: [[0, 0], [0, 20]],
    label: {
      text: "then",
      fontSize: 16,
      strokeColor: "#e8e8e8",
    },
    strokeWidth: 2,
    strokeColor: "#e8e8e8",
    endArrowhead: "triangle" as const,
  },
  // Brush (rectangle) – middle
  {
    type: "rectangle" as const,
    id: "brush",
    x: 140,
    y: 245,
    width: 120,
    height: 70,
    strokeWidth: 2,
    strokeColor: "#69db7c",
    backgroundColor: "#d3f9d8",
    fillStyle: "solid" as const,
    label: {
      text: "Brush",
      fontSize: 22,
      strokeColor: "#2f9e44",
    },
  },
  // Arrow: Brush ↓ Art (from brush bottom to art top)
  {
    type: "arrow" as const,
    x: 200,
    y: 315,
    points: [[0, 0], [0, 20]],
    label: {
      text: "then",
      fontSize: 16,
      strokeColor: "#e8e8e8",
    },
    strokeWidth: 2,
    strokeColor: "#e8e8e8",
    endArrowhead: "triangle" as const,
  },
  // Art (ellipse) – bottom
  {
    type: "ellipse" as const,
    id: "art",
    x: 150,
    y: 335,
    width: 100,
    height: 70,
    strokeWidth: 2,
    strokeColor: "#ffa94d",
    backgroundColor: "#ffe8cc",
    fillStyle: "solid" as const,
    label: {
      text: "Art",
      fontSize: 22,
      strokeColor: "#e8590c",
    },
  },
];

const initialElements = convertToExcalidrawElements(defaultWelcomeScene, {
  regenerateIds: false,
});

export default function ExcalidrawScene() {
  return (
    <div style={{ width: "100vw", height: "100vh" }}>
      <Excalidraw
        theme="dark"
        initialData={{
          elements: initialElements,
          appState: { theme: "dark" },
        }}
      />
    </div>
  );
}
