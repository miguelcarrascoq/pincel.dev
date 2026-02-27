"use client";

import { Excalidraw, convertToExcalidrawElements } from "@excalidraw/excalidraw";
import "@excalidraw/excalidraw/index.css";

const initialElements = convertToExcalidrawElements([
  {
    type: "text",
    x: 200,
    y: 200,
    text: "PINCEL.dev",
    fontSize: 48,
  },
]);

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
