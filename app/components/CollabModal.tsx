"use client";

import React, { useCallback, useState } from "react";

interface CollabModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStart: (
    roomId?: string,
    initialElements?: readonly unknown[],
    initialFiles?: Record<
      string,
      { id: string; mimeType: string; dataURL: string; created: number }
    >,
    displayName?: string | null
  ) => void;
  onStop: () => void;
  getShareableUrl: (roomId: string, viewOnly?: boolean) => string;
  getRoomIdFromUrl: () => string | null;
  getInitialElements?: () => readonly unknown[];
  getInitialData?: () => Promise<{
    elements: readonly unknown[];
    files: Record<string, { id: string; mimeType: string; dataURL: string; created: number }>;
  }>;
  isCollaborating: boolean;
  roomId: string | null;
}

const COLLAB_USERNAME_KEY = "pincel-collab-username";

export function CollabModal({
  isOpen,
  onClose,
  onStart,
  onStop,
  getShareableUrl,
  getRoomIdFromUrl,
  getInitialElements,
  getInitialData,
  isCollaborating,
  roomId,
}: CollabModalProps) {
  const [roomInput, setRoomInput] = useState("");
  const [copied, setCopied] = useState<"edit" | "view" | null>(null);
  const [isStarting, setIsStarting] = useState(false);
  const [displayName, setDisplayName] = useState(() => {
    if (typeof window === "undefined") return "";
    return window.localStorage?.getItem(COLLAB_USERNAME_KEY) ?? "";
  });

  const shareableUrl = roomId ? getShareableUrl(roomId) : "";
  const viewOnlyUrl = roomId ? getShareableUrl(roomId, true) : "";
  const urlRoomId = getRoomIdFromUrl();

  const copyToClipboard = useCallback(async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const input = document.createElement("input");
      input.value = text;
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      document.body.removeChild(input);
      return true;
    }
  }, []);

  const handleCopyLink = useCallback(async () => {
    if (!shareableUrl) return;
    await copyToClipboard(shareableUrl);
    setCopied("edit");
    setTimeout(() => setCopied(null), 2000);
  }, [shareableUrl, copyToClipboard]);

  const handleCopyViewOnlyLink = useCallback(async () => {
    if (!viewOnlyUrl) return;
    await copyToClipboard(viewOnlyUrl);
    setCopied("view");
    setTimeout(() => setCopied(null), 2000);
  }, [viewOnlyUrl, copyToClipboard]);

  const handleStartNew = useCallback(async () => {
    if (typeof window !== "undefined" && displayName.trim()) {
      window.localStorage?.setItem(COLLAB_USERNAME_KEY, displayName.trim());
    }
    if (getInitialData) {
      setIsStarting(true);
      try {
        const data = await getInitialData();
        onStart(undefined, data.elements, data.files, displayName.trim() || null);
      } finally {
        setIsStarting(false);
      }
    } else {
      const elements = getInitialElements?.() ?? [];
      onStart(undefined, elements, undefined, displayName.trim() || null);
    }
  }, [onStart, getInitialElements, getInitialData, displayName]);

  const handleJoin = useCallback(() => {
    if (typeof window !== "undefined" && displayName.trim()) {
      window.localStorage?.setItem(COLLAB_USERNAME_KEY, displayName.trim());
    }
    const id = roomInput.trim() || urlRoomId;
    if (id) {
      onStart(id, undefined, undefined, displayName.trim() || null);
    }
  }, [roomInput, urlRoomId, onStart, displayName]);

  if (!isOpen) return null;

  return (
    <div
      className="collab-modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isCollaborating) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="collab-modal-title"
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.6)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 100,
      }}
    >
      <div
        className="collab-modal"
        style={{
          background: "var(--modal-bg, #1e1e2e)",
          borderRadius: 12,
          padding: 24,
          maxWidth: 420,
          width: "90%",
          boxShadow: "0 8px 32px rgba(0,0,0,0.4)",
          color: "var(--modal-fg, #eee)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <h2
          id="collab-modal-title"
          style={{ margin: "0 0 16px", fontSize: 18, fontWeight: 600 }}
        >
          {isCollaborating ? "Live collaboration" : "Start collaboration"}
        </h2>

        {isCollaborating ? (
          <>
            <p style={{ margin: "0 0 16px", fontSize: 14, opacity: 0.9 }}>
              Share this link with others to collaborate in real time. Everyone
              with the link can view and edit the canvas.
            </p>
            <p style={{ margin: "0 0 8px", fontSize: 13, opacity: 0.8 }}>
              Edit link (can edit):
            </p>
            <div
              style={{
                display: "flex",
                gap: 8,
                marginBottom: 12,
              }}
            >
              <input
                type="text"
                readOnly
                value={shareableUrl}
                style={{
                  flex: 1,
                  padding: "10px 12px",
                  background: "rgba(0,0,0,0.3)",
                  border: "1px solid rgba(255,255,255,0.2)",
                  borderRadius: 8,
                  color: "inherit",
                  fontSize: 13,
                }}
              />
              <button
                onClick={handleCopyLink}
                style={{
                  padding: "10px 16px",
                  background: copied === "edit" ? "#22c55e" : "#3b82f6",
                  border: "none",
                  borderRadius: 8,
                  color: "#fff",
                  fontWeight: 500,
                  cursor: "pointer",
                }}
              >
                {copied === "edit" ? "Copied!" : "Copy"}
              </button>
            </div>
            <p style={{ margin: "0 0 8px", fontSize: 13, opacity: 0.8 }}>
              View-only link (can only see):
            </p>
            <div
              style={{
                display: "flex",
                gap: 8,
                marginBottom: 16,
              }}
            >
              <input
                type="text"
                readOnly
                value={viewOnlyUrl}
                style={{
                  flex: 1,
                  padding: "10px 12px",
                  background: "rgba(0,0,0,0.3)",
                  border: "1px solid rgba(255,255,255,0.2)",
                  borderRadius: 8,
                  color: "inherit",
                  fontSize: 13,
                }}
              />
              <button
                onClick={handleCopyViewOnlyLink}
                style={{
                  padding: "10px 16px",
                  background: copied === "view" ? "#22c55e" : "rgba(255,255,255,0.2)",
                  border: "1px solid rgba(255,255,255,0.3)",
                  borderRadius: 8,
                  color: "inherit",
                  fontWeight: 500,
                  cursor: "pointer",
                }}
              >
                {copied === "view" ? "Copied!" : "Copy"}
              </button>
            </div>
            <div style={{ display: "flex", gap: 8, flexDirection: "column" }}>
              <button
                onClick={onClose}
                style={{
                  width: "100%",
                  padding: "10px 16px",
                  background: "rgba(255,255,255,0.1)",
                  border: "1px solid rgba(255,255,255,0.2)",
                  borderRadius: 8,
                  color: "inherit",
                  cursor: "pointer",
                }}
              >
                Done
              </button>
              <button
                onClick={onStop}
                style={{
                  width: "100%",
                  padding: "10px 16px",
                  background: "transparent",
                  border: "1px solid rgba(239,68,68,0.6)",
                  borderRadius: 8,
                  color: "#ef4444",
                  cursor: "pointer",
                }}
              >
                Stop collaboration
              </button>
            </div>
          </>
        ) : (
          <>
            <p style={{ margin: "0 0 16px", fontSize: 14, opacity: 0.9 }}>
              Create a new room or join an existing one by pasting a room link.
            </p>
            <div style={{ marginBottom: 12 }}>
              <label
                htmlFor="collab-display-name"
                style={{
                  display: "block",
                  marginBottom: 4,
                  fontSize: 13,
                  opacity: 0.9,
                }}
              >
                Your name (optional)
              </label>
              <input
                id="collab-display-name"
                type="text"
                placeholder="e.g. Host"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  background: "rgba(0,0,0,0.3)",
                  border: "1px solid rgba(255,255,255,0.2)",
                  borderRadius: 8,
                  color: "inherit",
                  fontSize: 14,
                  boxSizing: "border-box",
                }}
              />
            </div>
            <button
              onClick={handleStartNew}
              disabled={isStarting}
              style={{
                width: "100%",
                padding: "12px 16px",
                marginBottom: 12,
                background: "#3b82f6",
                border: "none",
                borderRadius: 8,
                color: "#fff",
                fontWeight: 500,
                cursor: "pointer",
              }}
            >
              {isStarting ? "Creating…" : "Create new room"}
            </button>
            <div style={{ marginBottom: 12 }}>
              <input
                type="text"
                placeholder="Or paste room ID to join..."
                value={roomInput}
                onChange={(e) => setRoomInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleJoin()}
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  background: "rgba(0,0,0,0.3)",
                  border: "1px solid rgba(255,255,255,0.2)",
                  borderRadius: 8,
                  color: "inherit",
                  fontSize: 14,
                  boxSizing: "border-box",
                }}
              />
            </div>
            <button
              onClick={handleJoin}
              disabled={!roomInput.trim() && !urlRoomId}
              style={{
                width: "100%",
                padding: "10px 16px",
                background: "rgba(255,255,255,0.1)",
                border: "1px solid rgba(255,255,255,0.2)",
                borderRadius: 8,
                color: "inherit",
                cursor: roomInput.trim() || urlRoomId ? "pointer" : "not-allowed",
                opacity: roomInput.trim() || urlRoomId ? 1 : 0.5,
              }}
            >
              Join room
            </button>
          </>
        )}

        {!isCollaborating && (
          <button
            onClick={onClose}
            style={{
              marginTop: 12,
              width: "100%",
              padding: 8,
              background: "none",
              border: "none",
              color: "rgba(255,255,255,0.6)",
              cursor: "pointer",
              fontSize: 13,
            }}
          >
            Cancel
          </button>
        )}
      </div>
    </div>
  );
}
