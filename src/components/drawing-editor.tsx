"use client";

import { type PointerEvent, type ReactNode, useCallback, useEffect, useRef, useState } from "react";

import { createDefaultDrawing } from "@/lib/drawing/default-drawing";
import type {
  ArrowDirection,
  DrawingColor,
  DrawingDocument,
  DrawingObject,
  DrawingObjectType,
  MarkerShape,
  Point,
} from "@/lib/drawing/types";
import { validateDrawing } from "@/lib/drawing/validate";

type ToolMode = "select" | DrawingObjectType;

type ToolDefinition = {
  value: ToolMode;
  label: string;
};

type ToolSettings = {
  penColor: DrawingColor;
  markerColor: DrawingColor;
  markerShape: MarkerShape;
  arrowColor: DrawingColor;
  arrowDirection: ArrowDirection;
};

type OptionDefinition<T extends string> = {
  value: T;
  label: string;
};

const objectTypeLabels: Record<DrawingObjectType, string> = {
  pen: "ペン",
  marker: "マーカー",
  arrow: "矢印",
};

const colorLabels: Record<DrawingColor, string> = {
  black: "黒",
  red: "赤",
  blue: "青",
  green: "緑",
};

const markerShapeLabels: Record<MarkerShape, string> = {
  circle: "○",
  triangle: "△",
  square: "◻︎",
};

const arrowDirectionLabels: Record<ArrowDirection, string> = {
  up: "↑",
  down: "↓",
  left: "←",
  right: "→",
};

const colorButtonStyles: Record<DrawingColor, string> = {
  black: "bg-[#1f2937]",
  red: "bg-[#c84c4c]",
  blue: "bg-[#215f9a]",
  green: "bg-[#2f6f4f]",
};

const colorStyles: Record<
  DrawingColor,
  {
    stroke: string;
    selectedStroke: string;
    text: string;
    soft: string;
    selectedSoft: string;
  }
> = {
  black: {
    stroke: "#1f2937",
    selectedStroke: "#111827",
    text: "#1f2937",
    soft: "rgba(31, 41, 55, 0.16)",
    selectedSoft: "rgba(31, 41, 55, 0.26)",
  },
  red: {
    stroke: "#c84c4c",
    selectedStroke: "#9f2f2f",
    text: "#8f2b2b",
    soft: "rgba(200, 76, 76, 0.18)",
    selectedSoft: "rgba(200, 76, 76, 0.3)",
  },
  blue: {
    stroke: "#215f9a",
    selectedStroke: "#0f3d6b",
    text: "#18486f",
    soft: "rgba(33, 95, 154, 0.18)",
    selectedSoft: "rgba(33, 95, 154, 0.28)",
  },
  green: {
    stroke: "#2f6f4f",
    selectedStroke: "#1f5c43",
    text: "#24583d",
    soft: "rgba(47, 111, 79, 0.2)",
    selectedSoft: "rgba(47, 111, 79, 0.3)",
  },
};

const tools: ToolDefinition[] = [
  {
    value: "pen",
    label: "ペン",
  },
  {
    value: "marker",
    label: "マーカー",
  },
  {
    value: "arrow",
    label: "矢印",
  },
  {
    value: "select",
    label: "選択",
  },
];

const colorOptions: OptionDefinition<DrawingColor>[] = [
  { value: "black", label: "黒" },
  { value: "red", label: "赤" },
  { value: "blue", label: "青" },
  { value: "green", label: "緑" },
];

const markerShapeOptions: OptionDefinition<MarkerShape>[] = [
  { value: "circle", label: "○" },
  { value: "triangle", label: "△" },
  { value: "square", label: "◻︎" },
];

const arrowDirectionOptions: OptionDefinition<ArrowDirection>[] = [
  { value: "up", label: "↑" },
  { value: "down", label: "↓" },
  { value: "left", label: "←" },
  { value: "right", label: "→" },
];

function createSeedDrawing(): DrawingDocument {
  const drawing = createDefaultDrawing("現場メモ ラフスケッチ");

  return {
    ...drawing,
    canvas: {
      width: 1600,
      height: 960,
      grid: 20,
    },
    objects: [
      {
        id: "pen-1",
        type: "pen",
        color: "black",
        points: [
          { x: 180, y: 240 },
          { x: 1200, y: 260 },
        ],
      },
      {
        id: "marker-1",
        type: "marker",
        color: "red",
        markerShape: "circle",
        points: [{ x: 620, y: 420 }],
      },
      {
        id: "arrow-1",
        type: "arrow",
        color: "blue",
        arrowDirection: "right",
        points: [
          { x: 480, y: 640 },
          { x: 980, y: 640 },
        ],
      },
    ],
    view: {
      ...drawing.view,
      zoom: 0.8,
      selectedIds: ["arrow-1"],
    },
  };
}

function snapPoint(point: Point, grid: number) {
  return {
    x: Math.round(point.x / grid) * grid,
    y: Math.round(point.y / grid) * grid,
  };
}

function getObjectColor(object: DrawingObject): DrawingColor {
  return object.color ?? (object.type === "marker" ? "red" : object.type === "arrow" ? "blue" : "black");
}

function getMarkerShape(object: DrawingObject): MarkerShape {
  return object.markerShape ?? "circle";
}

function getArrowDirection(object: DrawingObject): ArrowDirection {
  return object.arrowDirection ?? "right";
}

function constrainArrowPoint(startPoint: Point, endPoint: Point, direction: ArrowDirection): Point {
  const distance = Math.max(
    Math.abs(endPoint.x - startPoint.x),
    Math.abs(endPoint.y - startPoint.y),
    1,
  );

  if (direction === "up") {
    return { x: startPoint.x, y: startPoint.y - distance };
  }

  if (direction === "down") {
    return { x: startPoint.x, y: startPoint.y + distance };
  }

  if (direction === "left") {
    return { x: startPoint.x - distance, y: startPoint.y };
  }

  return { x: startPoint.x + distance, y: startPoint.y };
}

function constrainOrthogonalPoint(startPoint: Point, endPoint: Point): Point {
  const deltaX = Math.abs(endPoint.x - startPoint.x);
  const deltaY = Math.abs(endPoint.y - startPoint.y);

  if (deltaX >= deltaY) {
    return { x: endPoint.x, y: startPoint.y };
  }

  return { x: startPoint.x, y: endPoint.y };
}

function createObjectAt(
  type: DrawingObjectType,
  startPoint: Point,
  endPoint: Point,
  index: number,
  settings: ToolSettings,
): DrawingObject {
  if (type === "pen") {
    return {
      id: `${type}-${index}`,
      type,
      color: settings.penColor,
      points: [startPoint, endPoint],
    };
  }

  if (type === "marker") {
    return {
      id: `${type}-${index}`,
      type,
      color: settings.markerColor,
      markerShape: settings.markerShape,
      points: [startPoint],
    };
  }

  return {
    id: `${type}-${index}`,
    type,
    color: settings.arrowColor,
    arrowDirection: settings.arrowDirection,
    points: [startPoint, endPoint],
  };
}

function formatPoint(point?: Point) {
  if (!point) {
    return "-";
  }

  return `${Math.round(point.x)}, ${Math.round(point.y)}`;
}

function getLastPoint(points?: Point[]) {
  if (!points || points.length === 0) {
    return undefined;
  }

  return points[points.length - 1];
}

function getObjectBounds(object: DrawingObject) {
  if (!object.points || object.points.length === 0) {
    return null;
  }

  const xs = object.points.map((point) => point.x);
  const ys = object.points.map((point) => point.y);

  return {
    minX: Math.min(...xs),
    maxX: Math.max(...xs),
    minY: Math.min(...ys),
    maxY: Math.max(...ys),
    midX: (Math.min(...xs) + Math.max(...xs)) / 2,
    midY: (Math.min(...ys) + Math.max(...ys)) / 2,
  };
}

function getArrowHeadPoints(start: Point, end: Point, size: number) {
  const angle = Math.atan2(end.y - start.y, end.x - start.x);
  const spread = Math.PI / 7;
  const left = {
    x: end.x - size * Math.cos(angle - spread),
    y: end.y - size * Math.sin(angle - spread),
  };
  const right = {
    x: end.x - size * Math.cos(angle + spread),
    y: end.y - size * Math.sin(angle + spread),
  };

  return `${end.x},${end.y} ${left.x},${left.y} ${right.x},${right.y}`;
}

function isSamePoint(start: Point, end: Point) {
  return start.x === end.x && start.y === end.y;
}

function hasPoint(points: Point[], target: Point) {
  return points.some((point) => isSamePoint(point, target));
}

function isEditableTarget(target: EventTarget | null) {
  return (
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement ||
    (target instanceof HTMLElement && target.isContentEditable)
  );
}

function renderMarkerSymbol(shape: MarkerShape, point: Point, color: string, fill: string) {
  if (shape === "triangle") {
    return (
      <polygon
        points={`${point.x},${point.y - 14} ${point.x - 12},${point.y + 10} ${point.x + 12},${point.y + 10}`}
        fill={fill}
        stroke={color}
        strokeWidth={2.5}
      />
    );
  }

  if (shape === "square") {
    return (
      <rect
        x={point.x - 11}
        y={point.y - 11}
        width={22}
        height={22}
        rx={3}
        fill={fill}
        stroke={color}
        strokeWidth={2.5}
      />
    );
  }

  return <circle cx={point.x} cy={point.y} r={11} fill={fill} stroke={color} strokeWidth={2.5} />;
}

function OptionButton<T extends string>({
  option,
  active,
  onClick,
  children,
}: {
  option: OptionDefinition<T>;
  active: boolean;
  onClick: (value: T) => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={() => onClick(option.value)}
      aria-pressed={active}
      className={`rounded-[14px] border px-3 py-2 text-sm font-semibold transition ${
        active
          ? "border-[#6e9879] bg-[#e4f1e7] text-[#173425]"
          : "border-[#d0e0d3] bg-white text-[#365444] hover:border-[#aac3af] hover:bg-[#eff6f0]"
      }`}
    >
      {children}
    </button>
  );
}

function DrawingShape({
  object,
  isSelected,
  isSelectable,
  onSelect,
}: {
  object: DrawingObject;
  isSelected: boolean;
  isSelectable: boolean;
  onSelect: (id: string) => void;
}) {
  const points = object.points ?? [];
  const bounds = getObjectBounds(object);
  const color = colorStyles[getObjectColor(object)];
  const markerShape = getMarkerShape(object);
  const sharedProps = {
    onClick: isSelectable
      ? (event: PointerEvent<SVGGElement>) => {
          event.stopPropagation();
          onSelect(object.id);
        }
      : undefined,
    className: `${isSelectable ? "cursor-pointer hover:opacity-90" : ""} transition-opacity`,
  };

  if (object.type === "pen" && points.length >= 2 && bounds) {
    return (
      <g {...sharedProps}>
        <polyline
          points={points.map((point) => `${point.x},${point.y}`).join(" ")}
          stroke="transparent"
          strokeWidth={18}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        <polyline
          points={points.map((point) => `${point.x},${point.y}`).join(" ")}
          stroke={isSelected ? color.selectedStroke : color.stroke}
          strokeWidth={4}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </g>
    );
  }

  if (object.type === "marker" && points.length >= 1 && bounds) {
    return (
      <g {...sharedProps}>
        <circle cx={points[0].x} cy={points[0].y} r={20} fill="transparent" />
        {renderMarkerSymbol(
          markerShape,
          points[0],
          isSelected ? color.selectedStroke : color.stroke,
          isSelected ? color.selectedSoft : "#ffffff",
        )}
      </g>
    );
  }

  if (object.type === "arrow" && points.length >= 2 && bounds) {
    return (
      <g {...sharedProps}>
        <line
          x1={points[0].x}
          y1={points[0].y}
          x2={points[1].x}
          y2={points[1].y}
          stroke="transparent"
          strokeWidth={22}
          strokeLinecap="round"
        />
        <line
          x1={points[0].x}
          y1={points[0].y}
          x2={points[1].x}
          y2={points[1].y}
          stroke={isSelected ? color.selectedStroke : color.stroke}
          strokeWidth={5}
          strokeLinecap="round"
        />
        <polygon
          points={getArrowHeadPoints(points[0], points[1], 24)}
          fill={isSelected ? color.selectedStroke : color.stroke}
        />
      </g>
    );
  }

  return null;
}

export function DrawingEditor() {
  const [document, setDocument] = useState<DrawingDocument>(() => createSeedDrawing());
  const [undoHistory, setUndoHistory] = useState<DrawingDocument[]>([]);
  const [tool, setTool] = useState<ToolMode>("select");
  const [toolSettings, setToolSettings] = useState<ToolSettings>({
    penColor: "black",
    markerColor: "red",
    markerShape: "circle",
    arrowColor: "blue",
    arrowDirection: "right",
  });
  const [orthogonalMode, setOrthogonalMode] = useState(true);
  const [hoverPoint, setHoverPoint] = useState<Point | null>(null);
  const [draftStartPoint, setDraftStartPoint] = useState<Point | null>(null);
  const [draftPenPoints, setDraftPenPoints] = useState<Point[]>([]);
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [viewportSize, setViewportSize] = useState({ width: 0, height: 0 });
  const canvasViewportRef = useRef<HTMLDivElement | null>(null);
  const draftPenLastPoint = draftPenPoints[draftPenPoints.length - 1] ?? null;

  const selectedIds = document.view.selectedIds;
  const isDirty = undoHistory.length > 0;
  const selectedObject = document.objects.find((object) =>
    selectedIds.includes(object.id),
  );
  const activeTool = tools.find((item) => item.value === tool) ?? tools[0];
  const activeToolHint =
    tool === "select"
      ? "要素をクリックして選択。Deleteで削除、Escで1つ戻る"
      : tool === "marker"
        ? "置きたい場所を1回クリックしてマーカーを配置。Escで1つ戻る"
        : tool === "arrow"
          ? draftStartPoint
            ? "Escで今回の矢印を中止"
            : `始点を置いてから、${arrowDirectionLabels[toolSettings.arrowDirection]} 方向に長さを決めます`
        : draftPenPoints.length > 0
          ? `クリックで頂点追加。Enter で終了、既存頂点クリックで閉じて終了、Escで中止。現在 ${orthogonalMode ? "直角mode" : "自由mode"}`
          : `始点をクリックして線を書き始める。現在は${orthogonalMode ? "直角mode" : "自由mode"}`;
  const validationErrors = validateDrawing(document);
  const scaledWidth = document.canvas.width * document.view.zoom;
  const scaledHeight = document.canvas.height * document.view.zoom;
  const fitScale =
    viewportSize.width > 0 && viewportSize.height > 0
      ? Math.min(viewportSize.width / scaledWidth, viewportSize.height / scaledHeight, 1)
      : 1;
  const effectiveZoom = document.view.zoom * fitScale;
  const renderedWidth = scaledWidth * fitScale;
  const renderedHeight = scaledHeight * fitScale;
  const visibleMinorGridPx = Math.max(document.canvas.grid * effectiveZoom, 0.5);
  const visibleMajorGridPx = Math.max(document.canvas.grid * 5 * effectiveZoom, 0.5);
  const previewPoint =
    tool === "arrow" && draftStartPoint && hoverPoint
      ? constrainArrowPoint(draftStartPoint, hoverPoint, toolSettings.arrowDirection)
      : tool === "pen" && draftPenLastPoint && hoverPoint && orthogonalMode
        ? constrainOrthogonalPoint(draftPenLastPoint, hoverPoint)
        : hoverPoint;
  const draftPenPreviewPoints =
    tool === "pen" && draftPenPoints.length > 0
      ? previewPoint && draftPenLastPoint && !isSamePoint(draftPenLastPoint, previewPoint)
        ? [...draftPenPoints, previewPoint]
        : draftPenPoints
      : [];
  const previewColor =
    tool === "pen"
      ? colorStyles[toolSettings.penColor]
      : tool === "marker"
        ? colorStyles[toolSettings.markerColor]
        : colorStyles[toolSettings.arrowColor];
  const selectedAppearance =
    selectedObject?.type === "pen"
      ? `${colorLabels[getObjectColor(selectedObject)]}`
      : selectedObject?.type === "marker"
        ? `${colorLabels[getObjectColor(selectedObject)]} / ${markerShapeLabels[getMarkerShape(selectedObject)]}`
        : selectedObject?.type === "arrow"
          ? `${colorLabels[getObjectColor(selectedObject)]} / ${arrowDirectionLabels[getArrowDirection(selectedObject)]}`
          : "-";
  const gridBackgroundStyle = {
    backgroundColor: "#f7fbf7",
    backgroundImage: [
      "linear-gradient(to right, rgba(85,130,99,0.18) 1px, transparent 1px)",
      "linear-gradient(to bottom, rgba(85,130,99,0.18) 1px, transparent 1px)",
      "linear-gradient(to right, rgba(54,95,67,0.3) 1.5px, transparent 1.5px)",
      "linear-gradient(to bottom, rgba(54,95,67,0.3) 1.5px, transparent 1.5px)",
    ].join(", "),
    backgroundSize: [
      `${visibleMinorGridPx}px 100%`,
      `100% ${visibleMinorGridPx}px`,
      `${visibleMajorGridPx}px 100%`,
      `100% ${visibleMajorGridPx}px`,
    ].join(", "),
  } as const;

  useEffect(() => {
    if (!canvasViewportRef.current) {
      return;
    }

    const element = canvasViewportRef.current;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];

      if (!entry) {
        return;
      }

      setViewportSize({
        width: entry.contentRect.width - 16,
        height: entry.contentRect.height - 16,
      });
    });

    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  function updateSelection(selectedIds: string[]) {
    setDocument((current) => ({
      ...current,
      view: {
        ...current.view,
        selectedIds,
      },
    }));
  }

  const resetDraftState = useCallback(() => {
    setDraftStartPoint(null);
    setDraftPenPoints([]);
  }, []);

  const finalizePenDraft = useCallback(
    (points: Point[]) => {
      if (points.length < 2) {
        resetDraftState();
        return;
      }

      setUndoHistory((current) => [...current, document]);
      setDocument((current) => {
        const nextIndex = current.objects.filter((item) => item.type === "pen").length + 1;
        const nextObject: DrawingObject = {
          id: `pen-${nextIndex}`,
          type: "pen",
          color: toolSettings.penColor,
          points,
        };

        return {
          ...current,
          metadata: {
            ...current.metadata,
            updatedAt: new Date().toISOString(),
          },
          objects: [...current.objects, nextObject],
          view: {
            ...current.view,
            selectedIds: [nextObject.id],
          },
        };
      });
      resetDraftState();
    },
    [document, resetDraftState, toolSettings.penColor],
  );

  function getCanvasPoint(event: PointerEvent<SVGSVGElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    const logicalPoint = {
      x: ((event.clientX - bounds.left) / bounds.width) * document.canvas.width,
      y: ((event.clientY - bounds.top) / bounds.height) * document.canvas.height,
    };

    return snapEnabled ? snapPoint(logicalPoint, document.canvas.grid) : logicalPoint;
  }

  function handleCanvasPointerMove(event: PointerEvent<SVGSVGElement>) {
    setHoverPoint(getCanvasPoint(event));
  }

  function handleCanvasClick(event: PointerEvent<SVGSVGElement>) {
    if (tool === "select") {
      updateSelection([]);
      resetDraftState();
      return;
    }

    const point = getCanvasPoint(event);

    if (tool === "marker") {
      setUndoHistory((current) => [...current, document]);
      setDocument((current) => {
        const nextIndex = current.objects.filter((item) => item.type === tool).length + 1;
        const nextObject = createObjectAt(tool, point, point, nextIndex, toolSettings);

        return {
          ...current,
          metadata: {
            ...current.metadata,
            updatedAt: new Date().toISOString(),
          },
          objects: [...current.objects, nextObject],
          view: {
            ...current.view,
            selectedIds: [nextObject.id],
          },
        };
      });
      resetDraftState();
      return;
    }

    if (tool === "pen") {
      if (draftPenPoints.length === 0) {
        setDraftPenPoints([point]);
        setDraftStartPoint(point);
        updateSelection([]);
        return;
      }

      if (hasPoint(draftPenPoints, point)) {
        if (draftPenPoints.length >= 2) {
          const lastPoint = draftPenPoints[draftPenPoints.length - 1];

          if (isSamePoint(lastPoint, point)) {
            finalizePenDraft(draftPenPoints);
            return;
          }

          finalizePenDraft([...draftPenPoints, point]);
        }
        return;
      }

      const lastPoint = draftPenPoints[draftPenPoints.length - 1];
      const nextPoint = orthogonalMode ? constrainOrthogonalPoint(lastPoint, point) : point;

      if (isSamePoint(lastPoint, nextPoint)) {
        return;
      }

      setDraftPenPoints((current) => [...current, nextPoint]);
      setDraftStartPoint(draftPenPoints[0] ?? point);
      return;
    }

    if (!draftStartPoint) {
      setDraftStartPoint(point);
      updateSelection([]);
      return;
    }

    const finalizedPoint =
      tool === "arrow"
        ? constrainArrowPoint(draftStartPoint, point, toolSettings.arrowDirection)
        : tool === "pen" && orthogonalMode
          ? constrainOrthogonalPoint(draftStartPoint, point)
        : point;

    if (isSamePoint(draftStartPoint, finalizedPoint)) {
      return;
    }

    setUndoHistory((current) => [...current, document]);
    setDocument((current) => {
      const nextIndex = current.objects.filter((item) => item.type === tool).length + 1;
      const nextObject = createObjectAt(tool, draftStartPoint, finalizedPoint, nextIndex, toolSettings);

      return {
        ...current,
        metadata: {
          ...current.metadata,
          updatedAt: new Date().toISOString(),
        },
        objects: [...current.objects, nextObject],
        view: {
          ...current.view,
          selectedIds: [nextObject.id],
        },
        };
      });
    resetDraftState();
  }

  function handleZoom(nextZoom: number) {
    setDocument((current) => ({
      ...current,
      view: {
        ...current.view,
        zoom: Math.min(1.6, Math.max(0.5, Number(nextZoom.toFixed(2)))),
      },
    }));
  }

  const handleDeleteSelected = useCallback(() => {
    const deletableIds = selectedIds.filter((id) =>
      document.objects.some((object) => object.id === id),
    );

    if (deletableIds.length === 0) {
      return;
    }

    const deletableIdSet = new Set(deletableIds);

    setUndoHistory((current) => [...current, document]);
    setDocument((current) => ({
      ...current,
      metadata: {
        ...current.metadata,
        updatedAt: new Date().toISOString(),
      },
      objects: current.objects.filter((object) => !deletableIdSet.has(object.id)),
      view: {
        ...current.view,
        selectedIds: current.view.selectedIds.filter((id) => !deletableIdSet.has(id)),
      },
    }));
    resetDraftState();
  }, [document, resetDraftState, selectedIds]);

  const handleUndo = useCallback(() => {
    if (undoHistory.length === 0) {
      return;
    }

    const previousDocument = undoHistory[undoHistory.length - 1];

    setDocument(previousDocument);
    setUndoHistory((current) => current.slice(0, -1));
    resetDraftState();
    setHoverPoint(null);
  }, [resetDraftState, undoHistory]);

  useEffect(() => {
    function handleWindowKeyDown(event: KeyboardEvent) {
      if (isEditableTarget(event.target)) {
        return;
      }

      if (event.key === "Escape") {
        if (draftStartPoint || draftPenPoints.length > 0) {
          event.preventDefault();
          resetDraftState();
          return;
        }

        if (undoHistory.length === 0) {
          return;
        }

        event.preventDefault();
        handleUndo();
        return;
      }

      if (event.key === "Enter") {
        if (tool !== "pen" || draftPenPoints.length < 2) {
          return;
        }

        event.preventDefault();
        finalizePenDraft(draftPenPoints);
        return;
      }

      if (event.key !== "Delete" && event.key !== "Backspace") {
        return;
      }

      if (tool !== "select" || selectedIds.length === 0) {
        return;
      }

      event.preventDefault();
      handleDeleteSelected();
    }

    window.addEventListener("keydown", handleWindowKeyDown);

    return () => window.removeEventListener("keydown", handleWindowKeyDown);
  }, [
    draftPenPoints,
    draftStartPoint,
    finalizePenDraft,
    handleDeleteSelected,
    handleUndo,
    resetDraftState,
    selectedIds,
    tool,
    undoHistory.length,
  ]);

  return (
    <main className="h-screen overflow-hidden bg-[#dfeadf] p-3 text-[#20362a]">
      <div className="grid h-full grid-rows-[64px_minmax(0,1fr)_44px] gap-3">
        <header className="flex items-center justify-between rounded-[24px] border border-[#b8d0bd] bg-[#f7fbf7]/92 px-4 shadow-[0_10px_30px_rgba(59,94,72,0.08)]">
          <div className="min-w-0">
            <p className="truncate text-base font-semibold text-[#173425]">{document.metadata.name}</p>
            <p className="text-xs text-[#5f816b]">
              {activeTool.label} | {activeToolHint}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setOrthogonalMode((current) => !current)}
              className={`rounded-full border px-3 py-2 text-sm font-semibold ${
                orthogonalMode
                  ? "border-[#87a98f] bg-[#e4f1e7] text-[#1f5c43]"
                  : "border-[#c0d5c5] bg-white text-[#2f5a42] hover:bg-[#eff6f0]"
              }`}
            >
              直角mode {orthogonalMode ? "on" : "off"}
            </button>
            <button
              type="button"
              onClick={() => setSnapEnabled((current) => !current)}
              className="rounded-full border border-[#c0d5c5] bg-white px-3 py-2 text-sm font-semibold text-[#2f5a42] hover:bg-[#eff6f0]"
            >
              snap {snapEnabled ? "on" : "off"}
            </button>
            <button
              type="button"
              onClick={() => handleZoom(document.view.zoom - 0.1)}
              className="rounded-full border border-[#c0d5c5] bg-white px-3 py-2 text-sm font-semibold text-[#2f5a42] hover:bg-[#eff6f0]"
            >
              -
            </button>
            <div className="rounded-full border border-[#c0d5c5] bg-white px-3 py-2 text-sm font-semibold text-[#2f5a42]">
              {Math.round(document.view.zoom * 100)}%
            </div>
            <button
              type="button"
              onClick={() => handleZoom(document.view.zoom + 0.1)}
              className="rounded-full border border-[#c0d5c5] bg-white px-3 py-2 text-sm font-semibold text-[#2f5a42] hover:bg-[#eff6f0]"
            >
              +
            </button>
          </div>
        </header>

        <section className="grid min-h-0 gap-3 xl:grid-cols-[auto_minmax(0,1fr)_280px]">
          <aside className="group/leftpanel relative flex min-h-0 flex-col overflow-hidden rounded-[24px] border border-[#b8d0bd] bg-[#f7fbf7]/90 p-3 shadow-[0_10px_30px_rgba(59,94,72,0.08)] transition-[width] duration-200 ease-out xl:w-[76px] xl:hover:w-[220px] xl:focus-within:w-[220px]">
            <div className="pointer-events-none absolute inset-y-0 left-0 hidden w-[76px] items-center justify-center xl:flex xl:transition-opacity xl:duration-200 group-hover/leftpanel:opacity-0 group-focus-within/leftpanel:opacity-0">
              <span
                className="rounded-full border border-[#c9d9cd] bg-white px-2 py-3 text-xs font-semibold tracking-[0.2em] text-[#5f816b]"
                style={{ writingMode: "vertical-rl" }}
              >
                TOOLS
              </span>
            </div>

            <div className="flex min-h-0 flex-1 flex-col xl:opacity-0 xl:pointer-events-none xl:translate-x-[-12px] xl:transition-all xl:duration-200 group-hover/leftpanel:pointer-events-auto group-hover/leftpanel:translate-x-0 group-hover/leftpanel:opacity-100 group-focus-within/leftpanel:pointer-events-auto group-focus-within/leftpanel:translate-x-0 group-focus-within/leftpanel:opacity-100">
              <div className="mb-3 text-sm font-semibold text-[#173425]">ツール</div>
              <p className="mb-3 rounded-[16px] bg-white px-3 py-2 text-xs leading-5 text-[#4d6a5a]">
                ペンはクリックごとに頂点をつないで連続描画できます。Enter で終了、既存頂点クリックで閉じて終了します。矢印は2点指定、マーカーは1回クリックで配置します。
              </p>
              <div className="flex-1 space-y-2 overflow-auto">
                {tools.map((item) => (
                  <div key={item.value} className="space-y-2">
                    <button
                      type="button"
                      onClick={() => {
                        setTool(item.value);
                        resetDraftState();
                      }}
                      aria-pressed={tool === item.value}
                      className={`w-full rounded-[18px] border px-3 py-3 text-left text-sm font-semibold transition ${
                        tool === item.value
                          ? "border-[#6e9879] bg-[#e4f1e7] text-[#173425]"
                          : "border-[#d0e0d3] bg-white text-[#365444] hover:border-[#aac3af] hover:bg-[#eff6f0]"
                      }`}
                    >
                      {item.label}
                    </button>

                    {tool === item.value && item.value === "pen" ? (
                      <div className="rounded-[18px] border border-[#d5e3d8] bg-[#fbfdfb] p-3">
                        <div>
                          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#6b8b76]">
                            色
                          </p>
                          <div className="grid grid-cols-2 gap-2">
                            {colorOptions.map((option) => (
                              <OptionButton
                                key={option.value}
                                option={option}
                                active={toolSettings.penColor === option.value}
                                onClick={(value) =>
                                  setToolSettings((current) => ({ ...current, penColor: value }))
                                }
                              >
                                <span className="flex items-center gap-2">
                                  <span
                                    className={`h-3 w-3 rounded-full ${colorButtonStyles[option.value]}`}
                                  />
                                  {option.label}
                                </span>
                              </OptionButton>
                            ))}
                          </div>
                        </div>
                      </div>
                    ) : null}

                    {tool === item.value && item.value === "marker" ? (
                      <div className="space-y-3 rounded-[18px] border border-[#d5e3d8] bg-[#fbfdfb] p-3">
                        <div>
                          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#6b8b76]">
                            色
                          </p>
                          <div className="grid grid-cols-2 gap-2">
                            {colorOptions.map((option) => (
                              <OptionButton
                                key={option.value}
                                option={option}
                                active={toolSettings.markerColor === option.value}
                                onClick={(value) =>
                                  setToolSettings((current) => ({ ...current, markerColor: value }))
                                }
                              >
                                <span className="flex items-center gap-2">
                                  <span
                                    className={`h-3 w-3 rounded-full ${colorButtonStyles[option.value]}`}
                                  />
                                  {option.label}
                                </span>
                              </OptionButton>
                            ))}
                          </div>
                        </div>
                        <div>
                          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#6b8b76]">
                            形状
                          </p>
                          <div className="grid grid-cols-3 gap-2">
                            {markerShapeOptions.map((option) => (
                              <OptionButton
                                key={option.value}
                                option={option}
                                active={toolSettings.markerShape === option.value}
                                onClick={(value) =>
                                  setToolSettings((current) => ({ ...current, markerShape: value }))
                                }
                              >
                                {option.label}
                              </OptionButton>
                            ))}
                          </div>
                        </div>
                      </div>
                    ) : null}

                    {tool === item.value && item.value === "arrow" ? (
                      <div className="space-y-3 rounded-[18px] border border-[#d5e3d8] bg-[#fbfdfb] p-3">
                        <div>
                          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#6b8b76]">
                            色
                          </p>
                          <div className="grid grid-cols-2 gap-2">
                            {colorOptions.map((option) => (
                              <OptionButton
                                key={option.value}
                                option={option}
                                active={toolSettings.arrowColor === option.value}
                                onClick={(value) =>
                                  setToolSettings((current) => ({ ...current, arrowColor: value }))
                                }
                              >
                                <span className="flex items-center gap-2">
                                  <span
                                    className={`h-3 w-3 rounded-full ${colorButtonStyles[option.value]}`}
                                  />
                                  {option.label}
                                </span>
                              </OptionButton>
                            ))}
                          </div>
                        </div>
                        <div>
                          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#6b8b76]">
                            向き
                          </p>
                          <div className="grid grid-cols-4 gap-2">
                            {arrowDirectionOptions.map((option) => (
                              <OptionButton
                                key={option.value}
                                option={option}
                                active={toolSettings.arrowDirection === option.value}
                                onClick={(value) =>
                                  setToolSettings((current) => ({
                                    ...current,
                                    arrowDirection: value,
                                  }))
                                }
                              >
                                {option.label}
                              </OptionButton>
                            ))}
                          </div>
                        </div>
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
          </aside>

          <section className="flex min-h-0 flex-col rounded-[24px] border border-[#b8d0bd] bg-[#edf5ee] p-3 shadow-[0_10px_30px_rgba(59,94,72,0.08)]">
            <div
              ref={canvasViewportRef}
              className="flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-[20px] border border-[#c7d8cb] bg-[#f7fbf7] p-2"
              style={gridBackgroundStyle}
            >
              <div
                className="relative overflow-hidden rounded-[16px] shadow-[inset_0_0_0_1px_rgba(134,169,144,0.25)]"
                style={{
                  width: `${renderedWidth}px`,
                  height: `${renderedHeight}px`,
                  maxWidth: "100%",
                  maxHeight: "100%",
                }}
              >
                <svg
                  role="img"
                  aria-label="方眼紙の作図キャンバス"
                  width={document.canvas.width}
                  height={document.canvas.height}
                  viewBox={`0 0 ${document.canvas.width} ${document.canvas.height}`}
                  preserveAspectRatio="none"
                  onPointerMove={handleCanvasPointerMove}
                  onPointerLeave={() => setHoverPoint(null)}
                  onClick={handleCanvasClick}
                  className="block h-full w-full"
                >
                  <g>
                    {document.objects.map((object) => (
                      <DrawingShape
                        key={object.id}
                        object={object}
                        isSelected={document.view.selectedIds.includes(object.id)}
                        isSelectable={tool === "select"}
                        onSelect={(id) => updateSelection([id])}
                      />
                    ))}
                  </g>

                  {tool === "marker" && hoverPoint ? (
                    <g className="pointer-events-none opacity-70">
                      {renderMarkerSymbol(
                        toolSettings.markerShape,
                        hoverPoint,
                        previewColor.stroke,
                        "#ffffff",
                      )}
                    </g>
                  ) : null}

                  {tool === "pen" && draftPenPoints.length > 0 ? (
                    <>
                      <g className="pointer-events-none">
                        <polyline
                          points={draftPenPreviewPoints.map((point) => `${point.x},${point.y}`).join(" ")}
                          stroke={previewColor.stroke}
                          strokeWidth={4}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          fill="none"
                          opacity="0.45"
                        />
                      </g>
                      <g>
                        {draftPenPoints.map((point, index) => (
                          <g
                            key={`${point.x}-${point.y}-${index}`}
                            onClick={(event) => {
                              event.stopPropagation();
                              if (draftPenPoints.length >= 2) {
                                const lastPoint = draftPenPoints[draftPenPoints.length - 1];

                                if (isSamePoint(lastPoint, point)) {
                                  finalizePenDraft(draftPenPoints);
                                  return;
                                }

                                finalizePenDraft([...draftPenPoints, point]);
                              }
                            }}
                            className={draftPenPoints.length >= 2 ? "cursor-pointer" : ""}
                          >
                            <circle
                              cx={point.x}
                              cy={point.y}
                              r="12"
                              fill="#ffffff"
                              stroke={previewColor.stroke}
                              strokeWidth="2.5"
                              opacity="0.95"
                            />
                            <circle
                              cx={point.x}
                              cy={point.y}
                              r="4.5"
                              fill={previewColor.stroke}
                              opacity="0.85"
                            />
                          </g>
                        ))}
                      </g>
                    </>
                  ) : null}

                  {tool === "arrow" && draftStartPoint && previewPoint ? (
                    <g className="pointer-events-none">
                      <line
                        x1={draftStartPoint.x}
                        y1={draftStartPoint.y}
                        x2={previewPoint.x}
                        y2={previewPoint.y}
                        stroke={previewColor.stroke}
                        strokeWidth={5}
                        strokeLinecap="round"
                        opacity="0.45"
                      />
                      {!isSamePoint(draftStartPoint, previewPoint) ? (
                        <polygon
                          points={getArrowHeadPoints(draftStartPoint, previewPoint, 24)}
                          fill={previewColor.stroke}
                          opacity="0.45"
                        />
                      ) : null}
                      <circle
                        cx={draftStartPoint.x}
                        cy={draftStartPoint.y}
                        r="9"
                        fill="#ffffff"
                        stroke="#1f5c43"
                        strokeWidth="3"
                      />
                    </g>
                  ) : null}

                  {hoverPoint ? (
                    <g className="pointer-events-none">
                      <circle cx={hoverPoint.x} cy={hoverPoint.y} r="7" fill="#1f5c43" opacity="0.8" />
                      <line
                        x1={hoverPoint.x - 22}
                        y1={hoverPoint.y}
                        x2={hoverPoint.x + 22}
                        y2={hoverPoint.y}
                        stroke="#1f5c43"
                        strokeWidth="2"
                        opacity="0.75"
                      />
                      <line
                        x1={hoverPoint.x}
                        y1={hoverPoint.y - 22}
                        x2={hoverPoint.x}
                        y2={hoverPoint.y + 22}
                        stroke="#1f5c43"
                        strokeWidth="2"
                        opacity="0.75"
                      />
                    </g>
                  ) : null}
                </svg>
              </div>
            </div>
          </section>

          <aside className="flex min-h-0 flex-col rounded-[24px] border border-[#b8d0bd] bg-[#f7fbf7]/92 p-3 shadow-[0_10px_30px_rgba(59,94,72,0.08)]">
            <div className="mb-3 text-sm font-semibold text-[#173425]">選択中</div>
            <div className="flex-1 overflow-auto rounded-[18px] border border-[#d0e0d3] bg-white p-3">
              {selectedObject ? (
                <div className="mt-3 space-y-3 text-sm text-[#446252]">
                  <div className="rounded-2xl bg-white px-4 py-3">
                    <p className="text-xs uppercase tracking-[0.2em] text-[#6b8b76]">種類</p>
                    <p className="mt-1 font-semibold text-[#1f3c2d]">
                      {objectTypeLabels[selectedObject.type]}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-white px-4 py-3">
                    <p className="text-xs uppercase tracking-[0.2em] text-[#6b8b76]">見た目</p>
                    <p className="mt-1 font-semibold text-[#1f3c2d]">{selectedAppearance}</p>
                  </div>
                  <div className="rounded-2xl bg-white px-4 py-3">
                    <p className="text-xs uppercase tracking-[0.2em] text-[#6b8b76]">始点</p>
                    <p className="mt-1 font-semibold text-[#1f3c2d]">
                      {formatPoint(selectedObject.points?.[0])}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-white px-4 py-3">
                    <p className="text-xs uppercase tracking-[0.2em] text-[#6b8b76]">終点/補足</p>
                    <p className="mt-1 font-semibold text-[#1f3c2d]">
                      {formatPoint(getLastPoint(selectedObject.points))}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="mt-3 text-sm leading-6 text-[#4d6a5a]">
                  要素を選択すると情報を表示します。
                </p>
              )}
            </div>
          </aside>
        </section>

        <footer className="rounded-[20px] border border-[#b8d0bd] bg-[#f7fbf7]/92 px-4 shadow-[0_10px_30px_rgba(59,94,72,0.08)]">
          <div className="flex h-full flex-col justify-center gap-2 text-sm text-[#446252] lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#e9f3eb] px-3 py-1 font-semibold text-[#2f5a42]">
                pointer {formatPoint(hoverPoint ?? selectedObject?.points?.[0])}
              </span>
              {draftStartPoint ? (
                <span className="rounded-full bg-[#fff5e8] px-3 py-1 font-semibold text-[#8a5a1f]">
                  start {formatPoint(draftStartPoint)}
                </span>
              ) : null}
              <span className="rounded-full bg-[#eef6ef] px-3 py-1 font-semibold text-[#2f5a42]">
                grid {document.canvas.grid}
              </span>
              <span className="rounded-full bg-[#eef6ef] px-3 py-1 font-semibold text-[#2f5a42]">
                objects {document.objects.length}
              </span>
              <span className="rounded-full bg-[#eef6ef] px-3 py-1 font-semibold text-[#2f5a42]">
                {isDirty ? "edited" : "clean"}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {validationErrors.length === 0 ? (
                <span className="rounded-full bg-[#e8f3ea] px-3 py-1 font-semibold text-[#2f5a42]">
                  validation OK
                </span>
              ) : (
                <span className="rounded-full bg-[#fff1f1] px-3 py-1 font-semibold text-[#7a4e4e]">
                  validation NG {validationErrors.length}
                </span>
              )}
              <span className="rounded-full bg-[#f5f8f5] px-3 py-1 font-semibold text-[#476756]">
                updated {new Date(document.metadata.updatedAt).toLocaleTimeString("ja-JP")}
              </span>
            </div>
          </div>
        </footer>
      </div>
    </main>
  );
}
