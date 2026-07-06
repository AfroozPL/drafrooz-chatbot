import Link from "next/link";

const surfaces = [
  {
    title: "Full chat page",
    description: "The complete chat experience.",
    href: "/chat",
    cta: "Open /chat",
  },
  {
    title: "Embeddable widget demo",
    description: "A floating chat bubble embedded on a standalone page via a single <script> tag.",
    href: "/widget-demo.html",
    cta: "Open demo page",
  },
];

export default function Home() {
  return (
    <div className="flex flex-1 flex-col items-center bg-zinc-50 px-6 py-20">
      <div className="w-full max-w-2xl text-center">
        <h1 className="text-3xl font-semibold tracking-tight text-zinc-900">AI Chatbot</h1>
        <p className="mt-3 text-zinc-600">
          One centralized backend brain — RAG, memory, and function calling — exposed through
          a Telegram bot, a full chat page, and an embeddable widget.
        </p>
      </div>

      <div className="mt-10 grid w-full max-w-2xl gap-4 sm:grid-cols-2">
        {surfaces.map((s) => (
          <Link
            key={s.href}
            href={s.href}
            className="flex flex-col rounded-xl border border-zinc-200 bg-white p-5 transition-shadow hover:shadow-md"
          >
            <h2 className="font-medium text-zinc-900">{s.title}</h2>
            <p className="mt-1 flex-1 text-sm text-zinc-500">{s.description}</p>
            <span className="mt-4 text-sm font-medium text-blue-600">{s.cta} →</span>
          </Link>
        ))}
      </div>

      <p className="mt-10 text-sm text-zinc-500">
        The Telegram bot has no UI here — see{" "}
        <code className="rounded bg-zinc-100 px-1.5 py-0.5">docs/SETUP.md</code> to register it.
      </p>
    </div>
  );
}
