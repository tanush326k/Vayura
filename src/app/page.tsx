export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-6 text-center">
      <div className="max-w-xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-700">
          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          Milestone 0: Foundation & CPCB Engine Active
        </div>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          VAYURA
        </h1>
        <p className="mt-2 text-base text-slate-600">
          Everyday Air Intelligence — Deterministic Indian CPCB AQI Calculations
        </p>
      </div>
    </main>
  );
}
