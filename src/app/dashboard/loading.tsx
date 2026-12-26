export default function DashboardLoading() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 p-4 sm:p-6 md:p-8">
      <div className="mx-auto max-w-4xl space-y-6 animate-pulse">
        <div className="h-24 bg-white/5 border border-white/10 rounded-2xl" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="h-12 bg-white/5 border border-white/10 rounded-xl" />
          <div className="h-12 bg-white/5 border border-white/10 rounded-xl" />
          <div className="h-12 bg-white/5 border border-white/10 rounded-xl" />
        </div>
        <div className="h-80 bg-white/5 border border-white/10 rounded-2xl" />
        <div className="h-56 bg-white/5 border border-white/10 rounded-2xl" />
      </div>
    </div>
  );
}
