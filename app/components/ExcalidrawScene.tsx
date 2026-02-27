"use client";

import React, { useEffect, useState } from "react";
import {
  Excalidraw,
  MainMenu,
  convertToExcalidrawElements,
  FONT_FAMILY,
  MIME_TYPES,
} from "@excalidraw/excalidraw";
import { getLibraryItems, parseLogoSvgToSkeleton } from "@/lib";
import "@excalidraw/excalidraw/index.css";

const BRUSH_IMAGE_FILE_ID = "brush-logo";

// Text "PINCEL.dev" — in dark theme Excalidraw inverts, so black renders white
const LABEL_COLOR_DARK = "#000000";

const BRUSH_IMAGE_SIZE = { width: 120, height: 120 };
// Approximate line height for fontSize 44 so text and logo are vertically centered
const TEXT_LINE_HEIGHT = 52;
const GAP = 24;

// Logo (icon.svg image) at origin, text to the right
const ICON_X = 0;
const ICON_Y = 0;
const TEXT_X = BRUSH_IMAGE_SIZE.width + GAP;
const TEXT_Y = (BRUSH_IMAGE_SIZE.height - TEXT_LINE_HEIGHT) / 2;

const textElementSkeleton: Parameters<typeof convertToExcalidrawElements>[0] = [
  {
    type: "text",
    x: TEXT_X,
    y: TEXT_Y,
    text: "PINCEL.dev",
    fontSize: 44,
    strokeColor: LABEL_COLOR_DARK,
  },
];

let cachedInitialData: Awaited<ReturnType<typeof buildInitialData>> | null = null;

async function buildInitialData() {
  const [iconRes, logoRes] = await Promise.all([
    fetch("/icon.svg"),
    fetch("/logo.svg"),
  ]);
  const iconSvgText = await iconRes.text();
  const iconDataURL = `data:image/svg+xml;base64,${btoa(
    unescape(encodeURIComponent(iconSvgText))
  )}`;

  // Base rectangle for image element (Excalidraw needs a shape base)
  const baseRect = convertToExcalidrawElements(
    [{
      type: "rectangle",
      x: 0,
      y: 0,
      width: 10,
      height: 10,
      strokeColor: "#1e1e1e",
      backgroundColor: "transparent",
      fillStyle: "solid",
      strokeWidth: 1,
      strokeStyle: "solid",
    }],
    { regenerateIds: true }
  )[0] as Record<string, unknown>;

  const brushImageElement = {
    ...baseRect,
    id: BRUSH_IMAGE_FILE_ID,
    type: "image",
    x: ICON_X,
    y: ICON_Y,
    width: BRUSH_IMAGE_SIZE.width,
    height: BRUSH_IMAGE_SIZE.height,
    fileId: BRUSH_IMAGE_FILE_ID,
    status: "saved",
    scale: [1, 1] as [number, number],
    crop: null,
    groupIds: [],
    frameId: null,
    boundElements: null,
  };

  const files: Record<string, { id: string; mimeType: string; dataURL: string; created: number }> = {
    [BRUSH_IMAGE_FILE_ID]: {
      id: BRUSH_IMAGE_FILE_ID,
      mimeType: MIME_TYPES.svg,
      dataURL: iconDataURL,
      created: Date.now(),
    },
  };

  // Library: one item from logo.svg (3 rects). Use colors from SVG as-is; logo.svg has first rect #43F20D.
  const logoRects = parseLogoSvgToSkeleton(await logoRes.text());
  if (logoRects.length === 0) throw new Error("logo.svg: no rects found");
  const libraryLogoElements = convertToExcalidrawElements(logoRects, {
    regenerateIds: true,
  });
  libraryLogoElements.forEach((el) => {
    const r = el as Record<string, unknown>;
    r.groupIds = [];
    r.frameId = null;
    r.boundElements = null;
  });
  const libraryItems = getLibraryItems(libraryLogoElements);

  // Text element — label color and Nunito
  const textElements = convertToExcalidrawElements(textElementSkeleton, {
    regenerateIds: true,
  });
  textElements.forEach((el) => {
    const r = el as Record<string, unknown>;
    r.groupIds = [];
    r.frameId = null;
    r.boundElements = null;
    r.strokeColor = LABEL_COLOR_DARK;
    if (r.fontFamily !== undefined) r.fontFamily = FONT_FAMILY.Nunito;
    if (r.label && typeof r.label === "object") {
      const label = r.label as Record<string, unknown>;
      label.fontFamily = FONT_FAMILY.Nunito;
      label.strokeColor = LABEL_COLOR_DARK;
    }
  });

  return {
    elements: [brushImageElement, ...textElements],
    files,
    libraryItems,
    appState: {
      theme: "dark" as const,
      currentItemStrokeColor: "#ffffff",
      scrollToContent: true,
    },
  };
}

async function fetchInitialScene() {
  if (cachedInitialData) return cachedInitialData;
  cachedInitialData = await buildInitialData();
  return cachedInitialData;
}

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
      fetchInitialScene().then(({ elements, libraryItems }) => {
        excalidrawAPI.scrollToContent(elements, {
          fitToContent: true,
          animate: false,
        });
        if (libraryItems.length > 0 && "updateLibrary" in excalidrawAPI) {
          (excalidrawAPI as {
            updateLibrary: (opts: { libraryItems: unknown; merge?: boolean }) => Promise<unknown>;
          }).updateLibrary({ libraryItems, merge: false });
        }
      });
    }, 150);
    return () => clearTimeout(timer);
  }, [excalidrawAPI]);

  return (
    <div style={{ width: "100vw", height: "100vh" }}>
      <Excalidraw
        theme="dark"
        initialData={fetchInitialScene as React.ComponentProps<typeof Excalidraw>["initialData"]}
        excalidrawAPI={(api) => setExcalidrawAPI(api as typeof excalidrawAPI)}
        UIOptions={{
          canvasActions: {
            toggleTheme: true,
          },
        }}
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
            onSelect={() => { }}
            isCollaborating={false}
          />
        </MainMenu>
      </Excalidraw>
    </div>
  );
}
