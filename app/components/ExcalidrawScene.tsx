"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Excalidraw,
  MainMenu,
  convertToExcalidrawElements,
  FONT_FAMILY,
  MIME_TYPES,
} from "@excalidraw/excalidraw";
import { getLibraryItems } from "@/lib";
import { useCollab } from "@/app/hooks/useCollab";
import { CollabModal } from "./CollabModal";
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

function LocalExcalidraw({
  onCollabSelect,
  localApiRef,
  restoredScene,
}: {
  onCollabSelect: () => void;
  localApiRef: React.MutableRefObject<{
    getSceneElements?: () => readonly unknown[];
    scrollToContent?: (a?: unknown, b?: unknown) => void;
    updateLibrary?: (opts: unknown) => Promise<unknown>;
  } | null>;
  restoredScene?: {
    elements: readonly unknown[];
    files: Record<string, { id: string; mimeType: string; dataURL: string; created: number }>;
  } | null;
}) {
  const [excalidrawAPI, setExcalidrawAPI] = useState<{
    scrollToContent: (
      target?: unknown,
      opts?: { fitToContent?: boolean; animate?: boolean }
    ) => void;
  } | null>(null);

  useEffect(() => {
    if (!excalidrawAPI) return;
    localApiRef.current = excalidrawAPI as typeof localApiRef.current;
    const timer = setTimeout(() => {
      if (restoredScene) {
        excalidrawAPI.scrollToContent(restoredScene.elements, {
          fitToContent: true,
          animate: false,
        });
      } else {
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
      }
    }, 150);
    return () => {
      clearTimeout(timer);
      localApiRef.current = null;
    };
  }, [excalidrawAPI, localApiRef, restoredScene]);

  return (
    <Excalidraw
      theme="dark"
      initialData={
        restoredScene
          ? (Promise.resolve({
              elements: restoredScene.elements,
              files: restoredScene.files,
              appState: { theme: "dark" as const, scrollToContent: true },
            }) as React.ComponentProps<typeof Excalidraw>["initialData"])
          : (fetchInitialScene as React.ComponentProps<typeof Excalidraw>["initialData"])
      }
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
          onSelect={onCollabSelect}
          isCollaborating={false}
        />
      </MainMenu>
    </Excalidraw>
  );
}

const COLLAB_DARK_APP_STATE = {
  theme: "dark" as const,
  // Pre-inverted so that after Excalidraw's canvas invert filter it appears dark (#1e1e2e)
  viewBackgroundColor: invertHexColor("#1e1e2e"),
  currentItemStrokeColor: "#ffffff",
};

function CollabExcalidraw({
  collabState,
  connectBinding,
  disconnectBinding,
  excalidrawRef,
  yjsToExcalidraw,
  binding,
  onCollabSelect,
}: {
  collabState: NonNullable<ReturnType<typeof useCollab>["collabState"]>;
  connectBinding: (api: unknown) => void;
  disconnectBinding: () => void;
  excalidrawRef: React.RefObject<HTMLDivElement | null>;
  yjsToExcalidraw: (yArray: import("yjs").Array<import("yjs").Map<unknown>>) => unknown[];
  binding: ReturnType<typeof useCollab>["binding"];
  onCollabSelect: () => void;
}) {
  const { yElements, isViewOnly } = collabState;
  const [viewOnlyHasContent, setViewOnlyHasContent] = useState(false);
  const [viewOnlyShowGiveUpMessage, setViewOnlyShowGiveUpMessage] = useState(false);

  const initialData = useMemo(
    () =>
      ({
        elements: yjsToExcalidraw(yElements),
        appState: COLLAB_DARK_APP_STATE,
      }) as React.ComponentProps<typeof Excalidraw>["initialData"],
    [yElements, yjsToExcalidraw]
  );

  const [api, setApi] = useState<unknown>(null);
  const isRestoringThemeRef = useRef(false);

  const handleApi = useCallback((apiInstance: unknown) => {
    setApi(apiInstance);
  }, []);

  const handleChange = useCallback(
    (
      _elements: unknown,
      appState: { theme?: string; viewBackgroundColor?: string }
    ) => {
      if (isRestoringThemeRef.current || !api) return;
      if (
        appState.theme !== "dark" ||
        appState.viewBackgroundColor !== invertHexColor("#1e1e2e")
      ) {
        isRestoringThemeRef.current = true;
        (api as { updateScene: (s: unknown) => void }).updateScene({
          appState: COLLAB_DARK_APP_STATE,
        });
        queueMicrotask(() => {
          isRestoringThemeRef.current = false;
        });
      }
    },
    [api]
  );

  useEffect(() => {
    if (!api || !collabState) return;
    if (binding) return;

    const tryConnect = () => {
      if (collabState.yElements.length > 0 || collabState.yAssets.size > 0) {
        setViewOnlyHasContent(true);
        connectBinding(api);
        return true;
      }
      connectBinding(api);
      return true;
    };

    const provider = collabState.provider as {
      on?: (event: string, cb: (synced: boolean) => void) => void;
      off?: (event: string, cb: (synced: boolean) => void) => void;
    };

    if (isViewOnly) {
      const onSync = (synced: boolean) => {
        if (synced && tryConnect() && provider.off) provider.off("sync", onSync);
      };
      if (provider.on) provider.on("sync", onSync);
      const fallback = setTimeout(() => {
        tryConnect();
        if (provider.off) provider.off("sync", onSync);
      }, 8000);
      return () => {
        clearTimeout(fallback);
        if (provider.off) provider.off("sync", onSync);
        // Do not disconnect here: effect may re-run when binding is set and would tear down the binding
      };
    }

    const t = setTimeout(() => connectBinding(api), 0);
    return () => {
      clearTimeout(t);
      // Do not disconnect here: only disconnect on unmount (see effect below)
    };
  }, [api, collabState, isViewOnly, connectBinding, disconnectBinding, binding]);

  // View-only: subscribe to Yjs changes so the viewer gets real-time updates from the host
  useEffect(() => {
    if (!binding || !isViewOnly || !api || !collabState) return;
    const { yElements: yEls, yAssets: yAss } = collabState;
    const applyScene = () => {
      const elements = yjsToExcalidraw(yEls);
      setViewOnlyHasContent(elements.length > 0 || yAss.size > 0);
      (api as { updateScene: (s: { elements?: unknown[] }) => void }).updateScene({ elements });
      const fileIds = Array.from(yAss.keys());
      if (fileIds.length > 0) {
        const files = fileIds.map((k) => yAss.get(k));
        (api as { addFiles: (f: unknown[]) => void }).addFiles(files);
      }
    };
    const onYChange = () => applyScene();
    yEls.observeDeep(onYChange);
    yAss.observe(onYChange);
    return () => {
      yEls.unobserveDeep(onYChange);
      yAss.unobserve(onYChange);
    };
  }, [binding, isViewOnly, api, collabState, yjsToExcalidraw]);

  // View-only: re-apply scene after delays as fallback (e.g. late sync)
  useEffect(() => {
    if (!binding || !isViewOnly || !api || !collabState) return;
    const { yElements: yEls, yAssets: yAss } = collabState;
    const apply = () => {
      const elements = yjsToExcalidraw(yEls);
      if (elements.length > 0) {
        setViewOnlyHasContent(true);
        (api as { updateScene: (s: { elements?: unknown[] }) => void }).updateScene({ elements });
        const fileIds = Array.from(yAss.keys());
        if (fileIds.length > 0) {
          const files = fileIds.map((k) => yAss.get(k));
          (api as { addFiles: (f: unknown[]) => void }).addFiles(files);
        }
      }
    };
    const delays = [1000, 2000, 4000, 7000, 12000, 20000, 30000, 45000, 60000];
    const ids = delays.map((ms) => setTimeout(apply, ms));
    return () => ids.forEach((id) => clearTimeout(id));
  }, [binding, isViewOnly, api, collabState, yjsToExcalidraw]);

  useEffect(() => {
    return () => disconnectBinding();
  }, [disconnectBinding]);

  useEffect(() => {
    if (isViewOnly && binding && collabState.yElements.length > 0) {
      setViewOnlyHasContent(true);
    }
  }, [isViewOnly, binding, collabState.yElements.length]);

  // Hide "Waiting for host..." after 15s; show short "Could not connect" message
  useEffect(() => {
    if (!isViewOnly) return;
    const t = setTimeout(() => {
      setViewOnlyHasContent(true);
      setViewOnlyShowGiveUpMessage(true);
    }, 15000);
    return () => clearTimeout(t);
  }, [isViewOnly]);

  useEffect(() => {
    if (!viewOnlyShowGiveUpMessage) return;
    const t = setTimeout(() => setViewOnlyShowGiveUpMessage(false), 3000);
    return () => clearTimeout(t);
  }, [viewOnlyShowGiveUpMessage]);

  return (
    <div
      ref={excalidrawRef}
      className="excalidraw-wrapper-dark"
      style={{ width: "100%", height: "100%", position: "relative" }}
    >
      {isViewOnly && !viewOnlyHasContent && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "rgba(0,0,0,0.5)",
            zIndex: 10,
            pointerEvents: "none",
          }}
        >
          <span style={{ color: "#fff", fontSize: 18 }}>
            Waiting for host…
          </span>
        </div>
      )}
      {isViewOnly && viewOnlyShowGiveUpMessage && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "rgba(0,0,0,0.6)",
            zIndex: 11,
            pointerEvents: "none",
          }}
        >
          <span style={{ color: "#fff", fontSize: 16, textAlign: "center", maxWidth: 320 }}>
            Could not connect. Ensure the host has the room open. Try opening the link in another tab of the same browser.
          </span>
        </div>
      )}
      <Excalidraw
        theme="dark"
        initialData={initialData}
        excalidrawAPI={handleApi}
        isCollaborating={true}
        viewModeEnabled={isViewOnly}
        onChange={handleChange}
        onPointerUpdate={binding?.onPointerUpdate}
        UIOptions={{
          canvasActions: {
            toggleTheme: !isViewOnly,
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
            onSelect={onCollabSelect}
            isCollaborating={true}
          />
        </MainMenu>
      </Excalidraw>
    </div>
  );
}

export default function ExcalidrawScene() {
  const localApiRef = useRef<{
    getSceneElements?: () => readonly unknown[];
  } | null>(null);
  const [lastSceneFromCollab, setLastSceneFromCollab] = useState<{
    elements: readonly unknown[];
    files: Record<string, { id: string; mimeType: string; dataURL: string; created: number }>;
  } | null>(null);
  const {
    isCollaborating,
    collabState,
    binding,
    modalOpen,
    openModal,
    closeModal,
    startCollab,
    stopCollab,
    getCurrentScene,
    getShareableUrl,
    getRoomIdFromUrl,
    connectBinding,
    disconnectBinding,
    excalidrawRef,
    yjsToExcalidraw,
  } = useCollab();

  const getInitialElements = useCallback(() => {
    const api = localApiRef.current;
    if (!api || typeof api !== "object") return [];
    const getSceneElements = (api as { getSceneElements?: () => readonly unknown[] }).getSceneElements;
    if (typeof getSceneElements !== "function") return [];
    try {
      const elements = getSceneElements.call(api);
      return Array.isArray(elements) ? elements : [];
    } catch {
      return [];
    }
  }, []);

  const getInitialData = useCallback(async () => {
    const data = await fetchInitialScene();
    const elements = getInitialElements();
    return {
      elements: elements.length > 0 ? elements : data.elements,
      files: data.files,
    };
  }, [getInitialElements]);

  useEffect(() => {
    const roomId = getRoomIdFromUrl();
    if (roomId && !isCollaborating && !collabState) {
      setLastSceneFromCollab(null);
      startCollab(roomId);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- auto-join from URL on mount only

  const handleStartCollab = useCallback(
    (
      roomId?: string,
      initialElements?: readonly unknown[],
      initialFiles?: Record<string, { id: string; mimeType: string; dataURL: string; created: number }>,
      displayName?: string | null
    ) => {
      setLastSceneFromCollab(null);
      startCollab(roomId, initialElements, initialFiles, displayName);
    },
    [startCollab]
  );

  const handleStopCollab = useCallback(() => {
    const scene = getCurrentScene();
    if (scene) setLastSceneFromCollab({ elements: scene.elements, files: scene.files });
    stopCollab();
  }, [getCurrentScene, stopCollab]);

  const handleCollabSelect = useCallback(() => {
    openModal();
  }, [openModal]);

  return (
    <div style={{ width: "100vw", height: "100vh" }}>
      {isCollaborating && collabState ? (
        <CollabExcalidraw
          collabState={collabState}
          connectBinding={connectBinding}
          disconnectBinding={disconnectBinding}
          excalidrawRef={excalidrawRef}
          yjsToExcalidraw={yjsToExcalidraw}
          binding={binding}
          onCollabSelect={handleCollabSelect}
        />
      ) : (
        <LocalExcalidraw
          onCollabSelect={handleCollabSelect}
          localApiRef={localApiRef}
          restoredScene={lastSceneFromCollab}
        />
      )}

      <CollabModal
        isOpen={modalOpen}
        onClose={closeModal}
        onStart={handleStartCollab}
        onStop={handleStopCollab}
        getShareableUrl={getShareableUrl}
        getRoomIdFromUrl={getRoomIdFromUrl}
        getInitialElements={getInitialElements}
        getInitialData={getInitialData}
        isCollaborating={isCollaborating}
        roomId={collabState?.roomId ?? null}
      />
    </div>
  );
}
