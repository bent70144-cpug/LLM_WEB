export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-zinc-200 bg-white">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-6 text-[13px] text-zinc-500">
        <span>&copy; 2025 LLMBench</span>
        <span className="hidden sm:block">
          Data from an independent LLM benchmarking research knowledge base (2026-11-29). No
          composite scores.
        </span>
      </div>
    </footer>
  )
}
