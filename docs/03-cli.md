# 03 CLI

## What

このプロジェクトでは、ブラウザ画面だけでなく、すべての主要操作を CLI からも実行できる設計を目指します。

## Why

CLI に対応しておくと、次の価値があります。

- 定型処理を自動化できる
- GUI を開かずに作業できる
- 将来的にバッチ処理や CI に組み込みやすい
- UI 実装前でもコア機能を先に検証できる

## How

### 設計方針

- `bun` で CLI を実行する
- UI と CLI は同じアプリケーション層を呼ぶ
- コマンドは「人が読んで意味がわかる名前」にする

### 想定コマンド

```bash
bun run draw:new
bun run draw:open --file ./drawings/sample.draw.json
bun run draw:save --file ./drawings/sample.draw.json
bun run draw:export --file ./drawings/sample.draw.json --format pdf
bun run draw:validate --file ./drawings/sample.draw.json
bun run draw:list
```

### コマンドの役割

- `draw:new`
  - 新しい図面を作る
- `draw:open`
  - 既存図面を読み込む
- `draw:save`
  - 編集中の図面を保存する
- `draw:export`
  - PDF や画像を書き出す
- `draw:validate`
  - 必須情報の不足や図面上の不整合を確認する
- `draw:list`
  - 管理中の図面一覧を出す

## CLI と UI の関係

```text
CLI Command
   |
   v
Use Case
   |
   v
Drawing Service
   |
   +--> JSON 保存
   +--> PDF/画像出力
```

この形にすると、画面からでも CLI からでも同じ品質で処理できます。

## 初期実装の優先順位

1. `new`
2. `save`
3. `export`
4. `validate`
5. `list`
