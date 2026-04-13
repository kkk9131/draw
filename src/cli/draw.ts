#!/usr/bin/env bun

import { copyFile, mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { createDefaultDrawing } from "@/lib/drawing/default-drawing";
import type { DrawingDocument } from "@/lib/drawing/types";
import { validateDrawing } from "@/lib/drawing/validate";

const rootDir = process.cwd();
const defaultDrawingsDir = path.join(rootDir, "drawings");
const defaultExportsDir = path.join(rootDir, "exports");

async function main() {
  const [, , command = "help", ...restArgs] = process.argv;

  switch (command) {
    case "new":
      await createNewDrawing(restArgs);
      break;
    case "open":
      await openDrawing(restArgs);
      break;
    case "list":
      await listDrawings(restArgs);
      break;
    case "validate":
      await validateDrawingFile(restArgs);
      break;
    case "export":
      await exportDrawing(restArgs);
      break;
    case "help":
    default:
      printHelp();
      break;
  }
}

function printHelp() {
  console.log(`
draw CLI

Commands:
  bun run draw:new -- --name "新規図面"
  bun run draw:open -- --file drawings/sample.draw.json
  bun run draw:list
  bun run draw:validate -- --file drawings/sample.draw.json
  bun run draw:export -- --file drawings/sample.draw.json --format json
`);
}

function getFlag(args: string[], flag: string) {
  const index = args.indexOf(flag);

  if (index === -1) {
    return undefined;
  }

  return args[index + 1];
}

async function ensureDir(dir: string) {
  await mkdir(dir, { recursive: true });
}

async function loadDrawing(filePath: string) {
  const raw = await readFile(filePath, "utf8");
  return JSON.parse(raw) as DrawingDocument;
}

async function createNewDrawing(args: string[]) {
  const name = getFlag(args, "--name") ?? "新規図面";
  const fileFlag = getFlag(args, "--file");

  await ensureDir(defaultDrawingsDir);

  const safeName = name
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^\p{L}\p{N}\-_]/gu, "")
    .toLowerCase();

  const filePath =
    fileFlag ??
    path.join(defaultDrawingsDir, `${safeName || "drawing"}-${Date.now()}.draw.json`);

  const drawing = createDefaultDrawing(name);
  await writeFile(filePath, `${JSON.stringify(drawing, null, 2)}\n`, "utf8");

  console.log(`created: ${path.relative(rootDir, filePath)}`);
}

async function openDrawing(args: string[]) {
  const filePath = getFlag(args, "--file");

  if (!filePath) {
    console.error("missing --file");
    process.exitCode = 1;
    return;
  }

  const drawing = await loadDrawing(path.resolve(rootDir, filePath));

  console.log(`name: ${drawing.metadata.name}`);
  console.log(`version: ${drawing.metadata.version}`);
  console.log(`canvas: ${drawing.canvas.width} x ${drawing.canvas.height}`);
  console.log(`objects: ${drawing.objects.length}`);
}

async function listDrawings(args: string[]) {
  const dir = path.resolve(rootDir, getFlag(args, "--dir") ?? defaultDrawingsDir);

  await ensureDir(dir);

  const files = (await readdir(dir)).filter((file) => file.endsWith(".draw.json"));

  if (files.length === 0) {
    console.log("no drawings found");
    return;
  }

  for (const file of files) {
    console.log(file);
  }
}

async function validateDrawingFile(args: string[]) {
  const filePath = getFlag(args, "--file");

  if (!filePath) {
    console.error("missing --file");
    process.exitCode = 1;
    return;
  }

  const resolvedFilePath = path.resolve(rootDir, filePath);
  const drawing = await loadDrawing(resolvedFilePath);
  const errors = validateDrawing(drawing);

  if (errors.length === 0) {
    console.log(`valid: ${path.relative(rootDir, resolvedFilePath)}`);
    return;
  }

  console.error(`invalid: ${path.relative(rootDir, resolvedFilePath)}`);
  for (const error of errors) {
    console.error(`- ${error}`);
  }
  process.exitCode = 1;
}

async function exportDrawing(args: string[]) {
  const filePath = getFlag(args, "--file");
  const format = getFlag(args, "--format") ?? "json";

  if (!filePath) {
    console.error("missing --file");
    process.exitCode = 1;
    return;
  }

  const resolvedFilePath = path.resolve(rootDir, filePath);
  const sourceFileName = path.basename(resolvedFilePath, ".draw.json");

  await ensureDir(defaultExportsDir);

  if (format !== "json") {
    console.error("only --format json is available in the bootstrap phase");
    process.exitCode = 1;
    return;
  }

  const exportPath = path.join(defaultExportsDir, `${sourceFileName}.export.json`);
  await copyFile(resolvedFilePath, exportPath);

  console.log(`exported: ${path.relative(rootDir, exportPath)}`);
}

void main();
