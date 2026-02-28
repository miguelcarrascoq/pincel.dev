"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import * as Y from "yjs";
import { WebsocketProvider } from "y-websocket";
import { ExcalidrawBinding, yjsToExcalidraw } from "y-excalidraw";
import { generateNKeysBetween } from "fractional-indexing";

const USER_COLORS = [
  { color: "#30bced", light: "#30bced33" },
  { color: "#6eeb83", light: "#6eeb8333" },
  { color: "#ffbc42", light: "#ffbc4233" },
  { color: "#ecd444", light: "#ecd44433" },
  { color: "#ee6352", light: "#ee635233" },
  { color: "#9ac2c9", light: "#9ac2c933" },
  { color: "#8acb88", light: "#8acb8833" },
  { color: "#1be7ff", light: "#1be7ff33" },
];

function pickUserColor() {
  return USER_COLORS[Math.floor(Math.random() * USER_COLORS.length)];
}

function generateRoomId(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID().slice(0, 8);
  }
  return Math.random().toString(36).slice(2, 10);
}

function getWebSocketUrl(): string {
  if (typeof window === "undefined") return "ws://localhost:1234";
  const env = process.env.NEXT_PUBLIC_WS_URL;
  if (env) return env;
  const { protocol, hostname } = window.location;
  const wsProtocol = protocol === "https:" ? "wss:" : "ws:";
  return `${wsProtocol}//${hostname}:1234`;
}

const COLLAB_USERNAME_KEY = "pincel-collab-username";

export interface CollabState {
  roomId: string;
  ydoc: Y.Doc;
  yElements: Y.Array<Y.Map<unknown>>;
  yAssets: Y.Map<unknown>;
  provider: WebsocketProvider;
  binding: ExcalidrawBinding | null;
  userColor: { color: string; light: string };
  isViewOnly: boolean;
}

export function useCollab() {
  const [isCollaborating, setIsCollaborating] = useState(false);
  const [collabState, setCollabState] = useState<CollabState | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const excalidrawRef = useRef<HTMLDivElement | null>(null);
  const bindingRef = useRef<ExcalidrawBinding | null>(null);
  const providerRef = useRef<WebsocketProvider | null>(null);
  const ydocRef = useRef<Y.Doc | null>(null);

  const getShareableUrl = useCallback(
    (roomId: string, viewOnly = false) => {
      if (typeof window === "undefined") return "";
      const url = new URL(window.location.href);
      url.searchParams.set("room", roomId);
      if (viewOnly) url.searchParams.set("viewOnly", "1");
      else url.searchParams.delete("viewOnly");
      return url.toString();
    },
    []
  );

  const getRoomIdFromUrl = useCallback(() => {
    if (typeof window === "undefined") return null;
    const params = new URLSearchParams(window.location.search);
    return params.get("room");
  }, []);

  const isViewOnlyFromUrl = useCallback(() => {
    if (typeof window === "undefined") return false;
    const params = new URLSearchParams(window.location.search);
    return params.get("viewOnly") === "1";
  }, []);

  const startCollab = useCallback(
    (
      roomId?: string,
      initialElements?: readonly unknown[],
      initialFiles?: Record<
        string,
        { id: string; mimeType: string; dataURL: string; created: number }
      >,
      displayName?: string | null
    ) => {
      if (typeof window === "undefined") return;

      const id = roomId || generateRoomId();
      const roomName = `pincel-${id}`;
      const isViewOnly = roomId != null && isViewOnlyFromUrl();

      if (providerRef.current) {
        providerRef.current.destroy();
        ydocRef.current?.destroy();
        providerRef.current = null;
        ydocRef.current = null;
      }

      const ydoc = new Y.Doc();
      const yElements = ydoc.getArray<Y.Map<unknown>>("elements");
      const yAssets = ydoc.getMap("assets");

      if (initialElements && initialElements.length > 0) {
        const keys = generateNKeysBetween(null, null, initialElements.length);
        ydoc.transact(() => {
          for (let i = 0; i < initialElements.length; i++) {
            const el = initialElements[i];
            if (el && typeof el === "object" && "id" in (el as object)) {
              const elObj = el as Record<string, unknown>;
              yElements.push([
                new Y.Map(
                  Object.entries({ pos: keys[i], el: { ...elObj } })
                ) as Y.Map<unknown>,
              ]);
            }
          }
        });
      }

      if (initialFiles && Object.keys(initialFiles).length > 0) {
        ydoc.transact(() => {
          for (const [fileId, asset] of Object.entries(initialFiles)) {
            yAssets.set(fileId, asset);
          }
        });
      }

      const provider = new WebsocketProvider(
        getWebSocketUrl(),
        roomName,
        ydoc
      );
      providerRef.current = provider;
      ydocRef.current = ydoc;
      const userColor = pickUserColor();

      const name =
        (typeof displayName === "string" && displayName.trim()
          ? displayName.trim()
          : typeof window !== "undefined" && window.localStorage?.getItem(COLLAB_USERNAME_KEY)) ||
        `Anonymous ${Math.floor(Math.random() * 100)}`;

      provider.awareness.setLocalStateField("user", {
        name,
        color: userColor.color,
        colorLight: userColor.light,
      });

      setCollabState({
        roomId: id,
        ydoc,
        yElements,
        yAssets,
        provider,
        binding: null,
        userColor,
        isViewOnly,
      });
      setIsCollaborating(true);
      setModalOpen(!isViewOnly);

      const url = new URL(window.location.href);
      url.searchParams.set("room", id);
      if (isViewOnly) url.searchParams.set("viewOnly", "1");
      else url.searchParams.delete("viewOnly");
      window.history.replaceState({}, "", url.toString());
    },
    [isViewOnlyFromUrl]
  );

  const stopCollab = useCallback(() => {
    if (bindingRef.current) {
      bindingRef.current.destroy();
      bindingRef.current = null;
      setBindingState(null);
    }
    if (providerRef.current) {
      providerRef.current.destroy();
      providerRef.current = null;
    }
    if (ydocRef.current) {
      ydocRef.current.destroy();
      ydocRef.current = null;
    }
    setCollabState(null);
    setIsCollaborating(false);
    setModalOpen(false);

    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.delete("room");
      window.history.replaceState({}, "", url.toString());
    }
  }, []);

  const openModal = useCallback(() => setModalOpen(true), []);
  const closeModal = useCallback(() => setModalOpen(false), []);

  const [binding, setBindingState] = useState<ExcalidrawBinding | null>(null);

  const connectBinding = useCallback(
    (api: unknown) => {
      if (!collabState || !api) return;
      if (bindingRef.current) return;

      try {
        const binding = new ExcalidrawBinding(
          collabState.yElements,
          collabState.yAssets,
          api as ConstructorParameters<typeof ExcalidrawBinding>[2],
          collabState.provider.awareness
        );
        bindingRef.current = binding;
        setBindingState(binding);
      } catch (err) {
        console.error("[useCollab] ExcalidrawBinding failed:", err);
      }
    },
    [collabState]
  );

  const disconnectBinding = useCallback(() => {
    if (bindingRef.current) {
      bindingRef.current.destroy();
      bindingRef.current = null;
      setBindingState(null);
    }
  }, []);

  const getCurrentScene = useCallback(() => {
    if (!collabState) return null;
    const elements = yjsToExcalidraw(collabState.yElements);
    const files: Record<string, { id: string; mimeType: string; dataURL: string; created: number }> = {};
    for (const key of collabState.yAssets.keys()) {
      const v = collabState.yAssets.get(key);
      if (v && typeof v === "object" && v !== null && "id" in v && "dataURL" in v) {
        files[key] = v as { id: string; mimeType: string; dataURL: string; created: number };
      }
    }
    return { elements, files };
  }, [collabState, yjsToExcalidraw]);

  useEffect(() => {
    return () => {
      if (bindingRef.current) {
        bindingRef.current.destroy();
        bindingRef.current = null;
        setBindingState(null);
      }
      if (providerRef.current) {
        providerRef.current.destroy();
        providerRef.current = null;
      }
      if (ydocRef.current) {
        ydocRef.current.destroy();
        ydocRef.current = null;
      }
    };
  }, []);

  return {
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
    isViewOnlyFromUrl,
    connectBinding,
    disconnectBinding,
    excalidrawRef,
    yjsToExcalidraw,
  };
}
