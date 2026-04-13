export default function Home() {
  const quickCommands = [
    "bun dev",
    "bun run draw:new -- --name \"新規図面\"",
    "bun run draw:list",
    "bun run draw:validate -- --file drawings/sample.draw.json",
  ];

  const setupCards = [
    {
      title: "What",
      body: "住宅足場の仮設計画図を、手書きから半自動化へ進める作図エディタです。",
    },
    {
      title: "Why",
      body: "まずは案件管理ではなく、図面をきれいに描いて保存できることに集中します。",
    },
    {
      title: "How",
      body: "Next.js の UI と Bun の CLI が同じ図面データを扱う構成で育てます。",
    },
  ];

  return (
    <main className="relative min-h-screen overflow-hidden bg-[radial-gradient(circle_at_top_left,_rgba(21,94,117,0.18),_transparent_35%),linear-gradient(180deg,_#f7f3ea_0%,_#f3efe6_52%,_#ebe5d8_100%)] text-slate-900">
      <div className="absolute inset-0 bg-[linear-gradient(rgba(15,23,42,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(15,23,42,0.05)_1px,transparent_1px)] bg-[size:32px_32px] opacity-40" />
      <div className="relative mx-auto flex w-full max-w-7xl flex-col gap-8 px-6 py-8 lg:px-10">
        <section className="rounded-[32px] border border-slate-900/10 bg-white/80 p-6 shadow-[0_30px_80px_rgba(15,23,42,0.12)] backdrop-blur md:p-8">
          <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <p className="text-sm font-semibold uppercase tracking-[0.28em] text-cyan-800">
                Draw Editor Bootstrap
              </p>
              <h1 className="mt-4 text-4xl font-semibold tracking-tight text-slate-950 md:text-6xl">
                仮設計画図を
                <span className="block text-cyan-800">描くことに集中する土台</span>
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-8 text-slate-700 md:text-lg">
                Next.js の画面、Bun の CLI、そして図面 JSON の基本形をそろえました。
                これで次からは、作図キャンバスと足場オブジェクトの実装にそのまま入れます。
              </p>
            </div>

            <div className="w-full max-w-sm rounded-[24px] border border-slate-900/10 bg-slate-950 p-5 text-slate-50">
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-cyan-300">
                Status
              </p>
              <div className="mt-4 grid gap-3 text-sm">
                <div className="rounded-2xl bg-white/8 p-4">
                  <p className="text-slate-300">UI</p>
                  <p className="mt-1 text-lg font-semibold">Next.js 16 / App Router</p>
                </div>
                <div className="rounded-2xl bg-white/8 p-4">
                  <p className="text-slate-300">CLI</p>
                  <p className="mt-1 text-lg font-semibold">Bun script scaffold</p>
                </div>
                <div className="rounded-2xl bg-white/8 p-4">
                  <p className="text-slate-300">Drawing Data</p>
                  <p className="mt-1 text-lg font-semibold">JSON first</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="grid gap-4 md:grid-cols-3">
          {setupCards.map((card) => (
            <article
              key={card.title}
              className="rounded-[28px] border border-slate-900/10 bg-white/75 p-6 shadow-[0_18px_40px_rgba(15,23,42,0.08)] backdrop-blur"
            >
              <p className="text-sm font-semibold uppercase tracking-[0.24em] text-cyan-800">
                {card.title}
              </p>
              <p className="mt-4 text-lg leading-8 text-slate-700">{card.body}</p>
            </article>
          ))}
        </section>

        <section className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
          <article className="rounded-[30px] border border-slate-900/10 bg-slate-950 p-6 text-slate-50 shadow-[0_25px_70px_rgba(15,23,42,0.18)]">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <p className="text-sm uppercase tracking-[0.22em] text-cyan-300">Architecture</p>
                <h2 className="mt-2 text-2xl font-semibold">UI と CLI が同じ図面を扱う構成</h2>
              </div>
              <div className="rounded-full border border-cyan-400/30 px-4 py-2 text-sm text-cyan-200">
                setup complete
              </div>
            </div>

            <pre className="mt-6 overflow-x-auto rounded-3xl bg-[#07111f] p-5 text-sm leading-7 text-slate-200">
{`+---------------------------+
| User                      |
| - Browser UI              |
| - CLI Command             |
+-------------+-------------+
              |
              v
+-------------+-------------+
| Application Layer         |
| - drawing use cases       |
| - validation              |
| - export control          |
+-------------+-------------+
              |
              v
+-------------+-------------+
| Drawing Data              |
| - *.draw.json             |
| - templates               |
| - exports                 |
+---------------------------+`}
            </pre>
          </article>

          <article className="rounded-[30px] border border-slate-900/10 bg-white/80 p-6 shadow-[0_18px_40px_rgba(15,23,42,0.08)]">
            <p className="text-sm font-semibold uppercase tracking-[0.22em] text-cyan-800">
              Quick Start
            </p>
            <h2 className="mt-3 text-2xl font-semibold text-slate-950">
              すぐ試せる CLI コマンド
            </h2>
            <div className="mt-5 space-y-3">
              {quickCommands.map((command) => (
                <code
                  key={command}
                  className="block rounded-2xl bg-slate-950 px-4 py-3 font-mono text-sm text-cyan-200"
                >
                  {command}
                </code>
              ))}
            </div>
            <p className="mt-5 text-sm leading-7 text-slate-600">
              `drawings/` に図面 JSON を作り、あとから UI と CLI の両方で同じファイルを使える形にしています。
            </p>
          </article>
        </section>
      </div>
    </main>
  );
}
