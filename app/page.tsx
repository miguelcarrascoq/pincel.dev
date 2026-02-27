"use client";

import dynamic from "next/dynamic";

const ExcalidrawScene = dynamic(
  () => import("./components/ExcalidrawScene"),
  { ssr: false }
);

export default function Home() {
  return <ExcalidrawScene />;
}
