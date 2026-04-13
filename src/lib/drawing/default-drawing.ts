import type { DrawingDocument } from "@/lib/drawing/types";

export function createDefaultDrawing(name = "新規図面"): DrawingDocument {
  const now = new Date().toISOString();

  return {
    metadata: {
      version: 1,
      name,
      createdAt: now,
      updatedAt: now,
    },
    canvas: {
      width: 1600,
      height: 900,
      grid: 10,
    },
    objects: [],
    view: {
      zoom: 1,
      pan: {
        x: 0,
        y: 0,
      },
      selectedIds: [],
    },
  };
}
