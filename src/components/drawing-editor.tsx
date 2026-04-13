"use client";

import { type PointerEvent, useEffect, useRef, useState } from "react";

import { createDefaultDrawing } from "@/lib/drawing/default-drawing";
import type {
  DrawingDocument,
  DrawingObject,
  DrawingObjectType,
  Point,
} from "@/lib/drawing/types";
import { validateDrawing } from "@/lib/drawing/validate";

type ToolMode = "select" | DrawingObjectType;

type ToolDefinition = {
  value: ToolMode;
  label: string;
};

const tools: ToolDefinition[] = [
  {
    value: "select",
    label: "選択",
  },
  {
    value: "wall",
    label: "壁",
  },
  {
    value: "scaffold-unit",
    label: "足場",
  },
  {
    value: "dimension",
    label: "寸法",
  },
  {
    value: "note",
    label: "注記",
  },
];

function createSeedDrawing(): DrawingDocument {
  const drawing = createDefaultDrawing("A棟 南面 足場計画図");

  return {
    ...drawing,
    canvas: {
      width: 1600,
      height: 960,
      grid: 20,
    },
    objects: [
      {
        id: "wall-1",
        type: "wall",
        label: "建物外形",
        points: [
          { x: 180, y: 220 },
          { x: 1180, y: 220 },
        ],
      },
      {
        id: "scaffold-unit-1",
        type: "scaffold-unit",
        label: "足場 1",
        points: [
          { x: 240, y: 300 },
          { x: 360, y: 300 },
          { x: 360, y: 460 },
          { x: 240, y: 460 },
        ],
      },
      {
        id: "scaffold-unit-2",
        type: "scaffold-unit",
        label: "足場 2",
        points: [
          { x: 380, y: 300 },
          { x: 500, y: 300 },
          { x: 500, y: 460 },
          { x: 380, y: 460 },
        ],
      },
      {
        id: "dimension-1",
        type: "dimension",
        label: "間口",
        points: [
          { x: 180, y: 160 },
          { x: 1180, y: 160 },
        ],
      },
      {
        id: "note-1",
        type: "note",
        label: "道路側に養生を追加",
        points: [{ x: 560, y: 560 }],
      },
    ],
    view: {
      ...drawing.view,
      zoom: 0.8,
      selectedIds: ["scaffold-unit-1"],
    },
  };
}

function snapPoint(point: Point, grid: number) {
  return {
    x: Math.round(point.x / grid) * grid,
    y: Math.round(point.y / grid) * grid,
  };
}

function createObjectAt(type: DrawingObjectType, point: Point, index: number): DrawingObject {
  if (type === "wall") {
    return {
      id: `wall-${index}`,
      type,
      label: `壁 ${index}`,
      points: [
        { x: point.x - 100, y: point.y },
        { x: point.x + 100, y: point.y },
      ],
    };
  }

  if (type === "scaffold-unit") {
    return {
      id: `scaffold-unit-${index}`,
      type,
      label: `足場 ${index}`,
      points: [
        { x: point.x - 60, y: point.y - 80 },
        { x: point.x + 60, y: point.y - 80 },
        { x: point.x + 60, y: point.y + 80 },
        { x: point.x - 60, y: point.y + 80 },
      ],
    };
  }

  if (type === "dimension") {
    return {
      id: `dimension-${index}`,
      type,
      label: `寸法 ${index}`,
      points: [
        { x: point.x - 80, y: point.y },
        { x: point.x + 80, y: point.y },
      ],
    };
  }

  return {
    id: `note-${index}`,
    type,
    label: `注記 ${index}`,
    points: [point],
  };
}

function formatPoint(point?: Point) {
  if (!point) {
    return "-";
  }

  return `${Math.round(point.x)}, ${Math.round(point.y)}`;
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

function DrawingShape({
  object,
  isSelected,
  onSelect,
}: {
  object: DrawingObject;
  isSelected: boolean;
  onSelect: (id: string) => void;
}) {
  const points = object.points ?? [];
  const bounds = getObjectBounds(object);
  const sharedProps = {
    onClick: (event: PointerEvent<SVGGElement>) => {
      event.stopPropagation();
      onSelect(object.id);
    },
    className: "cursor-pointer transition-opacity hover:opacity-90",
  };

  if (object.type === "wall" && points.length >= 2 && bounds) {
    return (
      <g {...sharedProps}>
        <line
          x1={points[0].x}
          y1={points[0].y}
          x2={points[1].x}
          y2={points[1].y}
          stroke={isSelected ? "#144d38" : "#24533f"}
          strokeWidth={10}
          strokeLinecap="round"
        />
        <text
          x={bounds.midX}
          y={bounds.minY - 18}
          fill="#1f4634"
          fontSize="22"
          textAnchor="middle"
        >
          {object.label}
        </text>
      </g>
    );
  }

  if (object.type === "scaffold-unit" && points.length >= 4 && bounds) {
    return (
      <g {...sharedProps}>
        <polygon
          points={points.map((point) => `${point.x},${point.y}`).join(" ")}
          fill={isSelected ? "rgba(46, 111, 79, 0.32)" : "rgba(113, 159, 129, 0.2)"}
          stroke={isSelected ? "#18553d" : "#47775e"}
          strokeWidth={4}
          rx={16}
        />
        <line
          x1={bounds.minX}
          y1={bounds.minY}
          x2={bounds.maxX}
          y2={bounds.maxY}
          stroke="#5b8d70"
          strokeWidth={2}
          strokeDasharray="10 6"
        />
        <line
          x1={bounds.maxX}
          y1={bounds.minY}
          x2={bounds.minX}
          y2={bounds.maxY}
          stroke="#5b8d70"
          strokeWidth={2}
          strokeDasharray="10 6"
        />
        <text
          x={bounds.midX}
          y={bounds.midY + 8}
          fill="#1f4634"
          fontSize="22"
          fontWeight="600"
          textAnchor="middle"
        >
          {object.label}
        </text>
      </g>
    );
  }

  if (object.type === "dimension" && points.length >= 2 && bounds) {
    const width = Math.abs(points[1].x - points[0].x);

    return (
      <g {...sharedProps}>
        <line
          x1={points[0].x}
          y1={points[0].y}
          x2={points[1].x}
          y2={points[1].y}
          stroke={isSelected ? "#1e6047" : "#47775e"}
          strokeWidth={3}
        />
        <line
          x1={points[0].x}
          y1={points[0].y - 12}
          x2={points[0].x}
          y2={points[0].y + 12}
          stroke="#47775e"
          strokeWidth={3}
        />
        <line
          x1={points[1].x}
          y1={points[1].y - 12}
          x2={points[1].x}
          y2={points[1].y + 12}
          stroke="#47775e"
          strokeWidth={3}
        />
        <text
          x={bounds.midX}
          y={bounds.minY - 16}
          fill="#1f4634"
          fontSize="20"
          fontWeight="600"
          textAnchor="middle"
        >
          {object.label} {width}mm
        </text>
      </g>
    );
  }

  if (object.type === "note" && points.length >= 1) {
    return (
      <g {...sharedProps}>
        <line
          x1={points[0].x}
          y1={points[0].y}
          x2={points[0].x + 48}
          y2={points[0].y - 52}
          stroke="#47775e"
          strokeWidth={3}
        />
        <rect
          x={points[0].x + 48}
          y={points[0].y - 94}
          width={220}
          height={58}
          rx={16}
          fill={isSelected ? "#f0f7f1" : "#f7fbf7"}
          stroke={isSelected ? "#1e6047" : "#7da98d"}
          strokeWidth={3}
        />
        <text x={points[0].x + 68} y={points[0].y - 58} fill="#2a513d" fontSize="18">
          {object.label}
        </text>
      </g>
    );
  }

  return null;
}

export function DrawingEditor() {
  const [document, setDocument] = useState<DrawingDocument>(() => createSeedDrawing());
  const [tool, setTool] = useState<ToolMode>("select");
  const [hoverPoint, setHoverPoint] = useState<Point | null>(null);
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [isDirty, setIsDirty] = useState(false);
  const [viewportSize, setViewportSize] = useState({ width: 0, height: 0 });
  const canvasViewportRef = useRef<HTMLDivElement | null>(null);

  const selectedObject = document.objects.find((object) =>
    document.view.selectedIds.includes(object.id),
  );
  const activeTool = tools.find((item) => item.value === tool) ?? tools[0];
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

  function handleCanvasPointerMove(event: PointerEvent<SVGSVGElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    const logicalPoint = {
      x: ((event.clientX - bounds.left) / bounds.width) * document.canvas.width,
      y: ((event.clientY - bounds.top) / bounds.height) * document.canvas.height,
    };

    setHoverPoint(snapEnabled ? snapPoint(logicalPoint, document.canvas.grid) : logicalPoint);
  }

  function handleCanvasClick(event: PointerEvent<SVGSVGElement>) {
    if (tool === "select") {
      updateSelection([]);
      return;
    }

    const bounds = event.currentTarget.getBoundingClientRect();
    const logicalPoint = {
      x: ((event.clientX - bounds.left) / bounds.width) * document.canvas.width,
      y: ((event.clientY - bounds.top) / bounds.height) * document.canvas.height,
    };
    const point = snapEnabled ? snapPoint(logicalPoint, document.canvas.grid) : logicalPoint;

    setDocument((current) => {
      const nextIndex = current.objects.filter((item) => item.type === tool).length + 1;
      const nextObject = createObjectAt(tool, point, nextIndex);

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
    setIsDirty(true);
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

  function handleDeleteSelected() {
    if (!selectedObject) {
      return;
    }

    setDocument((current) => ({
      ...current,
      metadata: {
        ...current.metadata,
        updatedAt: new Date().toISOString(),
      },
      objects: current.objects.filter((object) => object.id !== selectedObject.id),
      view: {
        ...current.view,
        selectedIds: [],
      },
    }));
    setIsDirty(true);
  }

  return (
    <main className="h-screen overflow-hidden bg-[#dfeadf] p-3 text-[#20362a]">
      <div className="grid h-full grid-rows-[64px_minmax(0,1fr)_44px] gap-3">
        <header className="flex items-center justify-between rounded-[24px] border border-[#b8d0bd] bg-[#f7fbf7]/92 px-4 shadow-[0_10px_30px_rgba(59,94,72,0.08)]">
          <div className="min-w-0">
            <p className="truncate text-base font-semibold text-[#173425]">{document.metadata.name}</p>
            <p className="text-xs text-[#5f816b]">{activeTool.label}</p>
          </div>

          <div className="flex items-center gap-2">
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

        <section className="grid min-h-0 gap-3 xl:grid-cols-[180px_minmax(0,1fr)_280px]">
          <aside className="flex min-h-0 flex-col rounded-[24px] border border-[#b8d0bd] bg-[#f7fbf7]/90 p-3 shadow-[0_10px_30px_rgba(59,94,72,0.08)]">
            <div className="mb-3 text-sm font-semibold text-[#173425]">ツール</div>
            <div className="flex-1 space-y-2 overflow-auto">
              {tools.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setTool(item.value)}
                  aria-pressed={tool === item.value}
                  className={`w-full rounded-[18px] border px-3 py-3 text-left text-sm font-semibold transition ${
                    tool === item.value
                      ? "border-[#6e9879] bg-[#e4f1e7] text-[#173425]"
                      : "border-[#d0e0d3] bg-white text-[#365444] hover:border-[#aac3af] hover:bg-[#eff6f0]"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={handleDeleteSelected}
              className="mt-3 rounded-[18px] border border-[#d8c9c9] bg-[#fff8f8] px-3 py-3 text-sm font-semibold text-[#7a4e4e] disabled:cursor-not-allowed disabled:opacity-50"
              disabled={!selectedObject}
            >
              選択中を削除
            </button>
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
                        onSelect={(id) => updateSelection([id])}
                      />
                    ))}
                  </g>

                  {hoverPoint ? (
                    <g>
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
                    <p className="mt-1 font-semibold text-[#1f3c2d]">{selectedObject.type}</p>
                  </div>
                  <div className="rounded-2xl bg-white px-4 py-3">
                    <p className="text-xs uppercase tracking-[0.2em] text-[#6b8b76]">ラベル</p>
                    <p className="mt-1 font-semibold text-[#1f3c2d]">{selectedObject.label ?? "-"}</p>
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
                      {formatPoint(selectedObject.points?.[1] ?? selectedObject.points?.[0])}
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
              <span className="rounded-full bg-[#eef6ef] px-3 py-1 font-semibold text-[#2f5a42]">
                grid {document.canvas.grid}
              </span>
              <span className="rounded-full bg-[#eef6ef] px-3 py-1 font-semibold text-[#2f5a42]">
                objects {document.objects.length}
              </span>
              <span className="rounded-full bg-[#eef6ef] px-3 py-1 font-semibold text-[#2f5a42]">{isDirty ? "edited" : "clean"}</span>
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
