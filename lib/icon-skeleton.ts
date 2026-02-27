/**
 * Icon skeleton for the "lib" library.
 * Vector representation of the Pincel icon (three brush strokes).
 * Used to build a library item and to place the logo on the initial canvas.
 */

export const LIBRARY_NAME = "lib";
// Must be globally unique to avoid "two children with the same key" when Excalidraw merges libraries
export const ICON_ITEM_ID = "pincel-vector-lib-v1";

export const iconSkeleton = [
  {
    type: "rectangle" as const,
    x: 0,
    y: 0,
    width: 100,
    height: 14,
    strokeColor: "#2d6b2d",
    backgroundColor: "#2d6b2d",
    fillStyle: "solid" as const,
    strokeWidth: 0,
    strokeStyle: "solid" as const,
  },
  {
    type: "rectangle" as const,
    x: 0,
    y: 20,
    width: 100,
    height: 14,
    strokeColor: "#4fc3f7",
    backgroundColor: "#4fc3f7",
    fillStyle: "solid" as const,
    strokeWidth: 0,
    strokeStyle: "solid" as const,
  },
  {
    type: "rectangle" as const,
    x: 0,
    y: 40,
    width: 100,
    height: 14,
    strokeColor: "#e91e8c",
    backgroundColor: "#e91e8c",
    fillStyle: "solid" as const,
    strokeWidth: 0,
    strokeStyle: "solid" as const,
  },
];
