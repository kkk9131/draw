import type { DrawingDocument } from "@/lib/drawing/types";

export function validateDrawing(document: DrawingDocument): string[] {
  const errors: string[] = [];

  if (!document.metadata?.name) {
    errors.push("metadata.name is required");
  }

  if (!document.metadata?.version) {
    errors.push("metadata.version is required");
  }

  if (!document.canvas || document.canvas.width <= 0 || document.canvas.height <= 0) {
    errors.push("canvas width and height must be greater than zero");
  }

  if (document.canvas?.grid <= 0) {
    errors.push("canvas.grid must be greater than zero");
  }

  if (!Array.isArray(document.objects)) {
    errors.push("objects must be an array");
  }

  if (!document.view || typeof document.view.zoom !== "number") {
    errors.push("view.zoom is required");
  }

  if (!Array.isArray(document.view?.selectedIds)) {
    errors.push("view.selectedIds must be an array");
  }

  return errors;
}
