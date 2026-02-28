"use client";

import React, { useEffect, useState } from "react";
import {
  Excalidraw,
  MainMenu,
  convertToExcalidrawElements,
  FONT_FAMILY,
  MIME_TYPES,
} from "@excalidraw/excalidraw";
import { getLibraryItems } from "@/lib";
import "@excalidraw/excalidraw/index.css";

const BRUSH_IMAGE_FILE_ID = "brush-logo";

// Text — black inverts to white in Excalidraw dark mode
const LABEL_COLOR = "#000000";

/** Invert hex color for dark theme pre-inversion (Excalidraw inverts the canvas) */
function invertHexColor(hex: string): string {
  const m = hex.match(/^#?([0-9a-fA-F]{6})$/);
  if (!m) return hex;
  const r = 255 - parseInt(m[1].slice(0, 2), 16);
  const g = 255 - parseInt(m[1].slice(2, 4), 16);
  const b = 255 - parseInt(m[1].slice(4, 6), 16);
  return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
}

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
    strokeColor: LABEL_COLOR,
  },
];

let cachedInitialData: Awaited<ReturnType<typeof buildInitialData>> | null = null;

async function buildInitialData() {
  const [iconRes] = await Promise.all([fetch("/icon.svg")]);
  let iconSvgText = await iconRes.text();
  // Pre-invert first path color for dark theme (Excalidraw inverts canvas)
  const targetColor = "#CED926";
  const preInvertedColor = invertHexColor(targetColor);
  iconSvgText = iconSvgText.replace(
    /(<path\s+id="path5185")(?:\s+fill="[^"]*")?(?:\s+style="[^"]*")?(\s)/,
    `$1 fill="${preInvertedColor}"$2`
  );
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

  // Library: carita feliz — círculo (cara), dos círculos (ojos), línea curva (sonrisa con segmentos).
  const FACE_COLOR = "#CED926";
  const EYE_COLOR = "#1a1a2e";
  const SMILE_COLOR = "#1a1a2e";
  // Sonrisa como arco: 5 segmentos (flip vertical = curva hacia arriba, feliz)
  const smileSegments: [number, number, number, number][] = [
    [22, 56, 8, 3],
    [30, 59, 8, 2],
    [38, 61, 8, 0],
    [46, 61, 8, -2],
    [54, 59, 8, -3],
  ];
  const happyFaceSkeleton = [
    {
      type: "ellipse" as const,
      x: 8,
      y: 8,
      width: 64,
      height: 64,
      strokeColor: invertHexColor(FACE_COLOR),
      backgroundColor: invertHexColor(FACE_COLOR),
      strokeWidth: 0,
    },
    {
      type: "ellipse" as const,
      x: 22,
      y: 28,
      width: 12,
      height: 12,
      strokeColor: invertHexColor(EYE_COLOR),
      backgroundColor: invertHexColor(EYE_COLOR),
      strokeWidth: 0,
    },
    {
      type: "ellipse" as const,
      x: 46,
      y: 28,
      width: 12,
      height: 12,
      strokeColor: invertHexColor(EYE_COLOR),
      backgroundColor: invertHexColor(EYE_COLOR),
      strokeWidth: 0,
    },
    ...smileSegments.map(([x, y, w, h]) => ({
      type: "line" as const,
      x,
      y,
      width: w,
      height: h,
      strokeColor: invertHexColor(SMILE_COLOR),
      strokeWidth: 2.5,
    })),
  ];
  const libraryLogoElements = convertToExcalidrawElements(happyFaceSkeleton, {
    regenerateIds: true,
  });
  const LIBRARY_GROUP_ID = "pincel-happy-face-group";
  libraryLogoElements.forEach((el) => {
    const r = el as Record<string, unknown>;
    r.groupIds = [LIBRARY_GROUP_ID];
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
    r.strokeColor = LABEL_COLOR;
    if (r.fontFamily !== undefined) r.fontFamily = FONT_FAMILY.Nunito;
    if (r.label && typeof r.label === "object") {
      const label = r.label as Record<string, unknown>;
      label.fontFamily = FONT_FAMILY.Nunito;
      label.strokeColor = LABEL_COLOR;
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

  // Hide "Web Embed", "Mermaid to Excalidraw", and "Generate" in export dialog and in toolbar dropdown menu
  useEffect(() => {
    const labelsToHide = [
      "Web Embed",
      "Mermaid to Excalidraw",
      "Generate",
      "Incrustar en la web",
      "Mermaid a Excalidraw",
      "Generar",
    ];

    const hideUnwantedOptions = () => {
      try {
        const root = document.querySelector(".excalidraw");
        if (!root) return;

        // 1) Cards inside export dialog
        const dialog = root.querySelector(".ExportDialog--json, [class*='ExportDialog']");
        if (dialog) {
          dialog.querySelectorAll("[class*='Card']").forEach((card) => {
            const text = (card.textContent ?? "").trim();
            if (labelsToHide.some((label) => text.includes(label))) {
              (card as HTMLElement).style.setProperty("display", "none", "important");
            }
          });
        }

        // 2) Toolbar dropdown menu items (top menu with Frame tool, Web Embed, Mermaid...)
        const menuItemSelectors = [
          "[role='menuitem']",
          "[class*='DropdownMenuItem']",
          "[class*='dropdown-menu-item']",
          "[class*='DropdownMenu'] [class*='Item']",
          "[role='menu'] > *",
        ];
        const seen = new Set<HTMLElement>();
        menuItemSelectors.forEach((sel) => {
          root.querySelectorAll(sel).forEach((item) => {
            const el = item as HTMLElement;
            const text = (el.textContent ?? "").trim();
            if (labelsToHide.some((label) => text === label || text.trimStart().startsWith(label))) {
              if (!seen.has(el)) {
                seen.add(el);
                el.style.setProperty("display", "none", "important");
              }
            }
          });
        });

        // 3) Menu group title "Generate" (not a menuitem, just a label) — hide any element with exactly this text
        root.querySelectorAll("*").forEach((el) => {
          const node = el as HTMLElement;
          const text = (node.textContent ?? "").trim();
          if (text === "Generate" || text === "Generar") {
            node.style.setProperty("display", "none", "important");
          }
        });
      } catch {
        // avoid breaking the app on any error
      }
    };

    const observer = new MutationObserver(hideUnwantedOptions);
    let attached = false;
    const startObserving = () => {
      if (attached) return;
      const root = document.querySelector(".excalidraw");
      if (root) {
        attached = true;
        observer.observe(root, { childList: true, subtree: true });
      }
    };
    startObserving();
    const t = setTimeout(startObserving, 500);
    return () => {
      clearTimeout(t);
      observer.disconnect();
    };
  }, []);

  return (
    <div style={{ width: "100vw", height: "100vh" }}>
      <Excalidraw
        theme="dark"
        initialData={fetchInitialScene as React.ComponentProps<typeof Excalidraw>["initialData"]}
        excalidrawAPI={(api) => setExcalidrawAPI(api as typeof excalidrawAPI)}
        UIOptions={{
          canvasActions: {
            toggleTheme: true,
            export: {
              saveFileToDisk: true,
              renderCustomUI: () => <></>,
            },
          },
        }}
      >
        <MainMenu>
          <MainMenu.DefaultItems.LoadScene />
          <MainMenu.DefaultItems.SaveToActiveFile />
          <MainMenu.DefaultItems.SaveAsImage />
          <MainMenu.DefaultItems.SearchMenu />
          <MainMenu.DefaultItems.ClearCanvas />
          <MainMenu.DefaultItems.ToggleTheme />
          <MainMenu.DefaultItems.ChangeCanvasBackground />
          <MainMenu.DefaultItems.Export />
        </MainMenu>
      </Excalidraw>
    </div>
  );
}
