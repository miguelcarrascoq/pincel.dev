/**
 * Parses logo.svg and returns an Excalidraw-compatible skeleton (rectangles).
 * Keeps the logo as vector source; output is used with convertToExcalidrawElements.
 */

export type RectSkeleton = {
  type: "rectangle";
  x: number;
  y: number;
  width: number;
  height: number;
  strokeColor: string;
  backgroundColor: string;
  fillStyle: "solid";
  strokeWidth: number;
  strokeStyle: "solid";
};

/**
 * Parse SVG string and extract rectangles as skeleton items for Excalidraw.
 * Supports <rect> with x, y, width, height, fill (or style).
 * First rect is always forced to FIRST_STROKE_COLOR so it displays correctly.
 */
export const LOGO_FIRST_STROKE_COLOR = "#43F20D";

export function parseLogoSvgToSkeleton(svgText: string): RectSkeleton[] {
  const parser = new DOMParser();
  const doc = parser.parseFromString(svgText, "image/svg+xml");
  const rects = doc.querySelectorAll("rect");
  const result: RectSkeleton[] = [];

  rects.forEach((rect, index) => {
    const x = parseFloat(rect.getAttribute("x") ?? "0");
    const y = parseFloat(rect.getAttribute("y") ?? "0");
    const width = parseFloat(rect.getAttribute("width") ?? "0");
    const height = parseFloat(rect.getAttribute("height") ?? "0");
    if (width <= 0 || height <= 0) return;

    const fill = rect.getAttribute("fill") ?? "#000000";
    let color = fill.startsWith("#") ? fill : "#000000";
    if (index === 0) color = LOGO_FIRST_STROKE_COLOR;

    result.push({
      type: "rectangle",
      x,
      y,
      width,
      height,
      strokeColor: color,
      backgroundColor: color,
      fillStyle: "solid",
      strokeWidth: 0,
      strokeStyle: "solid",
    });
  });

  return result;
}
