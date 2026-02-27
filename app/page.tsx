"use client";

import dynamic from "next/dynamic";
import { convertToExcalidrawElements } from "@excalidraw/excalidraw";
import "@excalidraw/excalidraw/index.css";

const Excalidraw = dynamic(
  async () => (await import("@excalidraw/excalidraw")).Excalidraw,
  { ssr: false }
);

const initialElements = convertToExcalidrawElements([
  {
    type: "text",
    x: 200,
    y: 200,
    text: "PINCEL.dev",
    fontSize: 48,
  },
]);

export default function Home() {
  return (
    <div style={{ width: "100vw", height: "100vh" }}>
      <Excalidraw initialData={{ elements: initialElements }} />
    </div>
  );
}
