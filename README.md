# draw

住宅足場の仮設計画図を、手書きから半自動化へ進めるための作図エディタです。

今の段階では、案件管理ではなく「図面を描くこと」に集中したセットアップになっています。

## アーキテクチャ

```text
Browser UI (Next.js)
        |
        +----> Application Layer
        |        - drawing flow
CLI (Bun) ------+ - validation
                 - export control
                         |
                         v
                 Drawing JSON (*.draw.json)
```

## セットアップ済みのもの

- `Next.js 16` + `TypeScript` + `Tailwind CSS`
- `Bun` ベースの開発実行
- 作図用の CLI 雛形
- 図面 JSON の基本モデル
- `docs/` の設計資料

## 開発を始める

```bash
bun install
```

```bash
bun dev
```

ブラウザで [http://localhost:3000](http://localhost:3000) を開くと初期画面が表示されます。

## CLI

```bash
bun run draw:new -- --name "新規図面"
bun run draw:list
bun run draw:validate -- --file drawings/sample.draw.json
```

## 主なディレクトリ

- `src/app`
  - Next.js の画面
- `src/cli`
  - CLI コマンドの入口
- `src/lib/drawing`
  - 図面データの型と初期データ
- `drawings`
  - 作成した図面 JSON の保存先
- `exports`
  - 出力ファイルの置き場

## 次にやること

1. 作図キャンバスを置く
2. 壁や足場ユニットのオブジェクトを定義する
3. UI 上で配置と寸法編集をできるようにする
4. PDF/画像出力を本実装する
