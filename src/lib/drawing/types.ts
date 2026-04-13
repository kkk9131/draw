export type DrawingObjectType = "wall" | "scaffold-unit" | "dimension" | "note";

export type Point = {
  x: number;
  y: number;
};

export type DrawingObject = {
  id: string;
  type: DrawingObjectType;
  label?: string;
  points?: Point[];
};

export type DrawingDocument = {
  metadata: {
    version: number;
    name: string;
    createdAt: string;
    updatedAt: string;
  };
  canvas: {
    width: number;
    height: number;
    grid: number;
  };
  objects: DrawingObject[];
  view: {
    zoom: number;
    pan: Point;
    selectedIds: string[];
  };
};
