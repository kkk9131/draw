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

const objectTypeLabels: Record<DrawingObjectType, string> = {
  pen: "ペン",
  marker: "マーカー",
  arrow: "→",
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
    label: "→",
  },
  {
    value: "select",
    label: "選択",
  },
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
        label: "外壁ライン",
        points: [
          { x: 180, y: 240 },
          { x: 1200, y: 260 },
        ],
      },
      {
        id: "marker-1",
        type: "marker",
        label: "注意エリア",
        points: [
          { x: 300, y: 420 },
          { x: 920, y: 420 },
        ],
      },
      {
        id: "arrow-1",
        type: "arrow",
        label: "入口導線",
        points: [
          { x: 480, y: 640 },
          { x: 980, y: 520 },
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

function createObjectAt(
  type: DrawingObjectType,
  startPoint: Point,
  endPoint: Point,
  index: number,
): DrawingObject {
  const label = type === "arrow" ? `矢印 ${index}` : `${objectTypeLabels[type]} ${index}`;

  return {
    id: `${type}-${index}`,
    type,
    label,
    points: [startPoint, endPoint],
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

  if (object.type === "pen" && points.length >= 2 && bounds) {
    return (
      <g {...sharedProps}>
        <line
          x1={points[0].x}
          y1={points[0].y}
          x2={points[1].x}
          y2={points[1].y}
          stroke={isSelected ? "#0f3d6b" : "#215f9a"}
          strokeWidth={4}
          strokeLinecap="round"
        />
        <text
          x={bounds.midX}
          y={bounds.minY - 18}
          fill="#18486f"
          fontSize="22"
          textAnchor="middle"
        >
          {object.label}
        </text>
      </g>
    );
  }

  if (object.type === "marker" && points.length >= 2 && bounds) {
    return (
      <g {...sharedProps}>
        <line
          x1={points[0].x}
          y1={points[0].y}
          x2={points[1].x}
          y2={points[1].y}
          stroke={isSelected ? "rgba(255, 193, 7, 0.72)" : "rgba(255, 221, 87, 0.58)"}
          strokeWidth={22}
          strokeLinecap="round"
        />
        <line
          x1={points[0].x}
          y1={points[0].y}
          x2={points[1].x}
          y2={points[1].y}
          stroke={isSelected ? "#9a7b00" : "#b99400"}
          strokeWidth={3}
          strokeLinecap="round"
        />
        <text
          x={bounds.midX}
          y={bounds.minY - 20}
          fill="#8a6e00"
          fontSize="22"
          fontWeight="600"
          textAnchor="middle"
        >
          {object.label}
        </text>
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
          stroke={isSelected ? "#8a3d10" : "#c15c1d"}
          strokeWidth={5}
          strokeLinecap="round"
        />
        <polygon
          points={getArrowHeadPoints(points[0], points[1], 24)}
          fill={isSelected ? "#8a3d10" : "#c15c1d"}
        />
        <text
          x={bounds.midX}
          y={bounds.minY - 16}
          fill="#8a3d10"
          fontSize="20"
          fontWeight="600"
          textAnchor="middle"
        >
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
  const [draftStartPoint, setDraftStartPoint] = useState<Point | null>(null);
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [isDirty, setIsDirty] = useState(false);
  const [viewportSize, setViewportSize] = useState({ width: 0, height: 0 });
  const canvasViewportRef = useRef<HTMLDivElement | null>(null);

  const selectedObject = document.objects.find((object) =>
    document.view.selectedIds.includes(object.id),
  );
  const activeTool = tools.find((item) => item.value === tool) ?? tools[0];
  const activeToolHint =
    tool === "select"
      ? "要素をクリックして選択"
      : draftStartPoint
        ? "次点をクリックして線を確定"
        : "始点をクリックして線を書き始める";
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
      setDraftStartPoint(null);
      return;
    }

    const point = getCanvasPoint(event);

    if (!draftStartPoint) {
      setDraftStartPoint(point);
      updateSelection([]);
      return;
    }

    if (isSamePoint(draftStartPoint, point)) {
      return;
    }

    setDocument((current) => {
      const nextIndex = current.objects.filter((item) => item.type === tool).length + 1;
      const nextObject = createObjectAt(tool, draftStartPoint, point, nextIndex);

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
    setDraftStartPoint(null);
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
            <p className="text-xs text-[#5f816b]">
              {activeTool.label} | {activeToolHint}
            </p>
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
            <p className="mb-3 rounded-[16px] bg-white px-3 py-2 text-xs leading-5 text-[#4d6a5a]">
              線ツールは「1回目で始点、2回目で次点」を選ぶと線が確定します。
            </p>
            <div className="flex-1 space-y-2 overflow-auto">
              {tools.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => {
                    setTool(item.value);
                    setDraftStartPoint(null);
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

                  {tool !== "select" && draftStartPoint && hoverPoint ? (
                    <g className="pointer-events-none">
                      {tool === "pen" ? (
                        <line
                          x1={draftStartPoint.x}
                          y1={draftStartPoint.y}
                          x2={hoverPoint.x}
                          y2={hoverPoint.y}
                          stroke="#215f9a"
                          strokeWidth={4}
                          strokeLinecap="round"
                          opacity="0.45"
                        />
                      ) : null}
                      {tool === "marker" ? (
                        <>
                          <line
                            x1={draftStartPoint.x}
                            y1={draftStartPoint.y}
                            x2={hoverPoint.x}
                            y2={hoverPoint.y}
                            stroke="rgba(255, 221, 87, 0.42)"
                            strokeWidth={22}
                            strokeLinecap="round"
                          />
                          <line
                            x1={draftStartPoint.x}
                            y1={draftStartPoint.y}
                            x2={hoverPoint.x}
                            y2={hoverPoint.y}
                            stroke="#b99400"
                            strokeWidth={3}
                            strokeLinecap="round"
                            opacity="0.45"
                          />
                        </>
                      ) : null}
                      {tool === "arrow" ? (
                        <>
                          <line
                            x1={draftStartPoint.x}
                            y1={draftStartPoint.y}
                            x2={hoverPoint.x}
                            y2={hoverPoint.y}
                            stroke="#c15c1d"
                            strokeWidth={5}
                            strokeLinecap="round"
                            opacity="0.45"
                          />
                          {!isSamePoint(draftStartPoint, hoverPoint) ? (
                            <polygon
                              points={getArrowHeadPoints(draftStartPoint, hoverPoint, 24)}
                              fill="#c15c1d"
                              opacity="0.45"
                            />
                          ) : null}
                        </>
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
                    <p className="mt-1 font-semibold text-[#1f3c2d]">
                      {objectTypeLabels[selectedObject.type]}
                    </p>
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
