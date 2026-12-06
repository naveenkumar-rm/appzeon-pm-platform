
export default function TaskProgress({
  progress,
}: {
  progress: number;
}) {
  const value = Math.min(
    100,
    Math.max(0, progress)
  );

  return (
    <div className="min-w-[100px]">
      <div className="flex items-center
        justify-between mb-2 text-xs">

        <span className="text-slate-500">
          Progress
        </span>

        <span className="font-semibold">
          {value}%
        </span>
      </div>

      <div
        role="progressbar"
        aria-label="Task progress"
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-2 rounded-full
          bg-slate-100 overflow-hidden"
      >
        <div
          className={`h-full rounded-full
            transition-all duration-300 ${
              value === 100
                ? "bg-green-500"
                : "bg-blue-500"
            }`}
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
}
