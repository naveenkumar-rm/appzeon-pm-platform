
const colors: Record<string, string> = {
  active: "bg-green-100 text-green-700",
  inactive: "bg-red-100 text-red-700",
  admin: "bg-violet-100 text-violet-700",
  project_manager: "bg-blue-100 text-blue-700",
  developer: "bg-cyan-100 text-cyan-700",
  pending: "bg-amber-100 text-amber-700",
  in_progress: "bg-blue-100 text-blue-700",
  in_review: "bg-violet-100 text-violet-700",
  completed: "bg-green-100 text-green-700",
  planned: "bg-slate-100 text-slate-700",
  on_hold: "bg-orange-100 text-orange-700",
  low: "bg-slate-100 text-slate-700",
  medium: "bg-blue-100 text-blue-700",
  high: "bg-orange-100 text-orange-700",
  critical: "bg-red-100 text-red-700",
};

export default function StatusBadge({
  value,
}: {
  value: string;
}) {
  return (
    <span
      className={`inline-flex rounded-full
        px-2.5 py-1 text-xs font-medium capitalize
        ${colors[value] || "bg-slate-100 text-slate-700"}`}
    >
      {value.replaceAll("_", " ")}
    </span>
  );
}
