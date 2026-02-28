/**
 * Library "lib" – single item: the Pincel carita feliz.
 */

import { ICON_ITEM_ID, LIBRARY_NAME } from "./icon-skeleton";

export { LIBRARY_NAME, ICON_ITEM_ID } from "./icon-skeleton";

export type LibraryItemShape = {
  id: string;
  status: "published" | "unpublished";
  elements: readonly unknown[];
  created: number;
  name?: string;
};

/**
 * Builds the library items for "lib": exactly one item containing the icon elements.
 * Do not add more than one item to avoid duplicate key errors in the library panel.
 */
export function getLibraryItems(elements: readonly unknown[]): LibraryItemShape[] {
  if (elements.length === 0) return [];
  return [
    {
      id: ICON_ITEM_ID,
      status: "published",
      elements: [...elements],
      created: Date.now(),
      name: LIBRARY_NAME,
    },
  ];
}
