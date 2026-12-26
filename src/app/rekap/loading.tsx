export default function RekapLoading() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 p-4 sm:p-6 md:p-8">
      <div className="mx-auto max-w-5xl space-y-6 animate-pulse">
        <div className="h-24 bg-white/5 border border-white/10 rounded-2xl" />
        <div className="h-64 bg-white/5 border border-white/10 rounded-2xl" />
        <div className="h-96 bg-white/10 border border-white/15 rounded-2xl" />
      </div>
    </div>
  );
}
