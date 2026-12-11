"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Excalidraw,
  MainMenu,
  convertToExcalidrawElements,
  MIME_TYPES,
  newElementWith,
} from "@excalidraw/excalidraw";
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { getLibraryItems } from "@/lib";
import "@excalidraw/excalidraw/index.css";

const LOGO_FILE_ID = "gps24h-logo";
const LOGO_LINK = "https://gps24h.cl/";

/** Same pair Excalidraw shows: white canvas in light mode, #121212 once the dark filter is applied. */
const THEME_BACKGROUND = {
  dark: "#121212",
  light: "#ffffff",
} as const;

const THEME_STROKE = {
  dark: "#ffffff",
  light: "#1e1e1e",
} as const;

type Theme = keyof typeof THEME_BACKGROUND;

function applyPageBackground(theme: Theme) {
  const color = THEME_BACKGROUND[theme];
  document.documentElement.style.backgroundColor = color;
  document.body.style.backgroundColor = color;
  document.documentElement.style.colorScheme = theme;
}

// viewBox of public/gps24h-logo-horizontal-light.svg
const LOGO_VIEWBOX = { width: 2454, height: 406 };
const LOGO_HEIGHT = 140;
const LOGO_WIDTH = Math.round((LOGO_VIEWBOX.width / LOGO_VIEWBOX.height) * LOGO_HEIGHT);

const NOTE_ID = "pincel-doodle-note";
const NOTE_TEXT = "You can delete this";
const NOTE_FONT_SIZE = 20;
const NOTE_HEIGHT = 96;
const NOTE_X = 28;
const NOTE_Y = -136;
/** Space on each side of the measured text so the glyphs stay inside the note. */
const NOTE_TEXT_PADDING = 36;
/**
 * Width used when Excalifont is not measurable yet.
 * At 20px the sentence is ~187px in Excalifont and ~152px in Xiaolai.
 * A box sized from Xiaolai clips the Y and the final s once Excalifont draws.
 */
const NOTE_TEXT_MIN_WIDTH = 240;
const EXCALIFONT = `${NOTE_FONT_SIZE}px Excalifont`;
const XIAOLAI = `${NOTE_FONT_SIZE}px Xiaolai`;

function readTextWidth(font: string) {
  const context = document.createElement("canvas").getContext("2d");
  if (!context) return 0;
  context.font = font;
  const metrics = context.measureText(NOTE_TEXT);
  const inkWidth =
    Math.max(metrics.actualBoundingBoxLeft, 0) +
    Math.max(metrics.actualBoundingBoxRight, metrics.width);
  return Math.max(metrics.width, inkWidth);
}

/** True only when canvas is measuring Excalifont, not the narrower fallback. */
function excalifontMeasurement() {
  const width = readTextWidth(EXCALIFONT);
  const fallback = readTextWidth(XIAOLAI);
  const ready =
    document.fonts.check(EXCALIFONT, NOTE_TEXT) && width > fallback + 24;
  return { width: Math.ceil(width) + 8, ready };
}

async function measureNoteTextWidth() {
  try {
    await Promise.race([
      document.fonts.load(EXCALIFONT, NOTE_TEXT),
      new Promise((resolve) => window.setTimeout(resolve, 300)),
    ]);
  } catch {
    // The face is registered a moment after Excalidraw starts.
  }
  const measured = excalifontMeasurement();
  if (measured.ready) return measured.width;
  return NOTE_TEXT_MIN_WIDTH;
}

/** Keep the note's left edge (arrow anchor) and grow it to the right until the phrase fits. */
function fitNoteElements(
  elements: readonly ExcalidrawElement[],
  textWidth: number
): ExcalidrawElement[] {
  const text = elements.find(
    (element) => element.type === "text" && element.text === NOTE_TEXT
  );
  if (!text || text.type !== "text") return elements.slice();
  const container = elements.find((element) => element.id === text.containerId);
  const nextTextWidth = Math.max(text.width, textWidth);
  const nextBoxWidth = Math.max(
    container?.width ?? 0,
    nextTextWidth + NOTE_TEXT_PADDING * 2
  );
  if (
    text.width >= nextTextWidth - 0.5 &&
    (!container || container.width >= nextBoxWidth - 0.5)
  ) {
    return elements.slice();
  }
  const boxX = container?.x ?? text.x;
  const center = boxX + nextBoxWidth / 2;
  return elements.map((element) => {
    if (element.id === text.id) {
      return newElementWith(element, {
        width: nextTextWidth,
        x: center - nextTextWidth / 2,
      });
    }
    if (container && element.id === container.id) {
      return newElementWith(element, {
        width: nextBoxWidth,
      });
    }
    return element;
  });
}

const FRAME_WIDTH = 440;
const FRAME_HEIGHT = 200;
const FRAME_X = Math.round((LOGO_WIDTH - FRAME_WIDTH) / 2);
const FRAME_Y = LOGO_HEIGHT + 56;

/** Left of the logo, so the arrow can drop beside the wordmark and then point at the frame. */
const ARROW_GUTTER_X = -40;
const ARROW_X = NOTE_X + 28;
const ARROW_Y = NOTE_Y + NOTE_HEIGHT;
const ARROW_DROP = 18;
const ARROW_END_X = FRAME_X;
const ARROW_END_Y = FRAME_Y + 48;

let cachedInitialData: Awaited<ReturnType<typeof buildInitialData>> | null = null;

async function buildInitialData() {
  const logoRes = await fetch("/gps24h-logo-horizontal-light.svg");
  const logoSvgText = await logoRes.text();
  const logoDataURL = `data:image/svg+xml;base64,${btoa(
    unescape(encodeURIComponent(logoSvgText))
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

  const logoImageElement = {
    ...baseRect,
    id: LOGO_FILE_ID,
    type: "image",
    x: 0,
    y: 0,
    width: LOGO_WIDTH,
    height: LOGO_HEIGHT,
    fileId: LOGO_FILE_ID,
    link: LOGO_LINK,
    status: "saved",
    scale: [1, 1] as [number, number],
    crop: null,
    groupIds: [],
    frameId: null,
    boundElements: null,
  };

  const noteTextWidth = await measureNoteTextWidth();
  const noteWidth = noteTextWidth + NOTE_TEXT_PADDING * 2;

  const doodleElements = fitNoteElements(
    convertToExcalidrawElements(
    [
      {
        type: "rectangle",
        id: NOTE_ID,
        x: NOTE_X,
        y: NOTE_Y,
        width: noteWidth,
        height: NOTE_HEIGHT,
        strokeColor: "#1e1e1e",
        backgroundColor: "#fff3bf",
        fillStyle: "solid",
        strokeWidth: 2,
        roughness: 1,
        label: {
          text: NOTE_TEXT,
          fontSize: NOTE_FONT_SIZE,
          fontFamily: 5,
          strokeColor: "#1e1e1e",
        },
      },
      {
        type: "arrow",
        x: ARROW_X,
        y: ARROW_Y,
        strokeColor: "#ff0000",
        strokeWidth: 2,
        roughness: 1,
        endArrowhead: "arrow",
        points: [
          [0, 0],
          [0, ARROW_DROP],
          [ARROW_GUTTER_X - ARROW_X, ARROW_DROP],
          [ARROW_GUTTER_X - ARROW_X, ARROW_END_Y - ARROW_Y],
          [ARROW_END_X - ARROW_X, ARROW_END_Y - ARROW_Y],
        ],
        start: { id: NOTE_ID },
      },
      {
        type: "frame",
        name: "Draw here",
        children: [],
        x: FRAME_X,
        y: FRAME_Y,
        width: FRAME_WIDTH,
        height: FRAME_HEIGHT,
        strokeColor: "#ced926",
      },
    ],
    { regenerateIds: true }
  ),
    noteTextWidth
  );

  const files: Record<string, { id: string; mimeType: string; dataURL: string; created: number }> = {
    [LOGO_FILE_ID]: {
      id: LOGO_FILE_ID,
      mimeType: MIME_TYPES.svg,
      dataURL: logoDataURL,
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
      strokeColor: FACE_COLOR,
      backgroundColor: FACE_COLOR,
      strokeWidth: 0,
    },
    {
      type: "ellipse" as const,
      x: 22,
      y: 28,
      width: 12,
      height: 12,
      strokeColor: EYE_COLOR,
      backgroundColor: EYE_COLOR,
      strokeWidth: 0,
    },
    {
      type: "ellipse" as const,
      x: 46,
      y: 28,
      width: 12,
      height: 12,
      strokeColor: EYE_COLOR,
      backgroundColor: EYE_COLOR,
      strokeWidth: 0,
    },
    ...smileSegments.map(([x, y, w, h]) => ({
      type: "line" as const,
      x,
      y,
      width: w,
      height: h,
      strokeColor: SMILE_COLOR,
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

  return {
    elements: [logoImageElement, ...doodleElements],
    files,
    libraryItems,
    appState: {
      theme: "dark" as const,
      viewBackgroundColor: THEME_BACKGROUND.dark,
      currentItemStrokeColor: THEME_STROKE.dark,
      scrollToContent: true,
    },
  };
}

async function fetchInitialScene() {
  if (cachedInitialData) return cachedInitialData;
  cachedInitialData = await buildInitialData();
  return cachedInitialData;
}

/** Excalidraw does not resize bound text after Excalifont replaces the fallback. */
async function syncNoteToLoadedFont(api: ExcalidrawImperativeAPI) {
  const textWidth = await measureNoteTextWidth();
  const current = api.getSceneElements();
  const next = fitNoteElements(current, textWidth);
  const changed = next.some((element, index) => element !== current[index]);
  if (!changed) return;
  api.updateScene({ elements: next, captureUpdate: "NEVER" });
}

/** Canvas scene only. Library is applied once below so the item id is not inserted twice. */
async function fetchCanvasScene() {
  const { libraryItems: _libraryItems, ...scene } = await fetchInitialScene();
  return scene;
}

type SceneElements = Parameters<ExcalidrawImperativeAPI["scrollToContent"]>[0];

/** Keep the logo inside the viewport, clear of the mobile tool stack on the right. */
function canvasOffsets() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const sideTools = document
    .querySelector(".mobile-misc-tools-container")
    ?.getBoundingClientRect();
  const mobile = document.querySelector(".excalidraw--mobile") != null;
  const sideToolsOnRight =
    sideTools != null &&
    sideTools.width > 0 &&
    sideTools.left > width * 0.5;
  const right = sideToolsOnRight
    ? Math.ceil(width - sideTools.left) + 12
    : 24;
  const top = mobile ? 72 : 88;
  const bottom = mobile ? 96 : 80;
  const left = 16;

  return {
    top: Math.min(top, Math.max(24, height * 0.2)),
    right: Math.min(right, Math.max(16, width * 0.22)),
    bottom: Math.min(bottom, Math.max(24, height * 0.25)),
    left: Math.min(left, Math.max(12, width * 0.08)),
  };
}

function fitScene(api: ExcalidrawImperativeAPI, elements: SceneElements) {
  api.scrollToContent(elements, {
    fitToContent: true,
    animate: false,
    canvasOffsets: canvasOffsets(),
  });
}

/** Excalidraw updates its canvas size on a later frame. Fitting before that scrolls the logo away. */
async function waitForViewport(api: ExcalidrawImperativeAPI) {
  for (let attempt = 0; attempt < 20; attempt++) {
    const rect = document.querySelector(".excalidraw")?.getBoundingClientRect();
    const { width, height } = api.getAppState();
    if (
      rect &&
      width > 0 &&
      height > 0 &&
      Math.abs(width - rect.width) < 2 &&
      Math.abs(height - rect.height) < 2
    ) {
      return;
    }
    await new Promise((resolve) => window.setTimeout(resolve, 50));
  }
}

export default function ExcalidrawScene() {
  const [excalidrawAPI, setExcalidrawAPI] = useState<ExcalidrawImperativeAPI | null>(null);
  const apiRef = useRef<ExcalidrawImperativeAPI | null>(null);
  const themeRef = useRef<Theme>("dark");

  const handleChange = useCallback<
    NonNullable<React.ComponentProps<typeof Excalidraw>["onChange"]>
  >((_elements, appState) => {
    const theme: Theme = appState.theme === "light" ? "light" : "dark";
    if (theme === themeRef.current) return;
    const previous = themeRef.current;
    themeRef.current = theme;
    applyPageBackground(theme);
    const viewBackgroundColor = THEME_BACKGROUND[theme];
    if (appState.currentItemStrokeColor.toLowerCase() === THEME_STROKE[previous]) {
      apiRef.current?.updateScene({
        appState: {
          viewBackgroundColor,
          currentItemStrokeColor: THEME_STROKE[theme],
        },
        captureUpdate: "NEVER",
      });
      return;
    }
    apiRef.current?.updateScene({
      appState: { viewBackgroundColor },
      captureUpdate: "NEVER",
    });
  }, []);

  useEffect(() => {
    if (!excalidrawAPI) return;

    let resizeTimer = 0;
    let resizeGeneration = 0;
    const timer = window.setTimeout(() => {
      fetchInitialScene().then(async ({ elements, libraryItems }) => {
        await syncNoteToLoadedFont(excalidrawAPI);
        const scene = excalidrawAPI.getSceneElements();
        fitScene(
          excalidrawAPI,
          (scene.length > 0 ? scene : elements) as SceneElements
        );
        if (libraryItems.length > 0) {
          void excalidrawAPI.updateLibrary({
            libraryItems: libraryItems as Parameters<
              ExcalidrawImperativeAPI["updateLibrary"]
            >[0]["libraryItems"],
            merge: false,
          });
        }
      });
    }, 150);

    const onResize = () => {
      const generation = ++resizeGeneration;
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        void waitForViewport(excalidrawAPI).then(() => {
          if (generation !== resizeGeneration) return;
          const scene = excalidrawAPI.getSceneElements();
          if (scene.length === 0) return;
          fitScene(excalidrawAPI, scene);
        });
      }, 50);
    };

    const onFontsLoaded = () => {
      void syncNoteToLoadedFont(excalidrawAPI);
    };
    document.fonts.addEventListener("loadingdone", onFontsLoaded);
    window.addEventListener("resize", onResize);
    window.addEventListener("orientationchange", onResize);
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(resizeTimer);
      document.fonts.removeEventListener("loadingdone", onFontsLoaded);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("orientationchange", onResize);
    };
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
        initialData={
          fetchCanvasScene as React.ComponentProps<typeof Excalidraw>["initialData"]
        }
        excalidrawAPI={(api) => {
          apiRef.current = api;
          setExcalidrawAPI(api);
        }}
        onChange={handleChange}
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
