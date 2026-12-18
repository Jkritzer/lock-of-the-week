export default function PickStatusList({
  roster,
  total,
}: {
  roster: { id: string; name: string; submitted: number }[];
  total: number;
}) {
  if (roster.length === 0) return null;

  const completed = roster.filter(({ submitted }) => submitted === total).length;
  return (
    <section className="mb-6" aria-label="This week's pick status">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm">
        <h2 className="font-display text-lg font-semibold">This week&apos;s pick status</h2>
        <span className="text-zinc-500 dark:text-zinc-400">
          {completed} of {roster.length} complete
        </span>
      </div>
      <ul className="divide-y divide-zinc-100 overflow-hidden rounded-2xl border border-zinc-200 bg-white text-sm dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900">
        {roster.map(({ id, name, submitted }) => (
          <li key={id} className="flex items-center justify-between gap-3 px-4 py-2.5">
            <span className="font-medium">{name}</span>
            <span className={submitted === total ? "text-emerald-700 dark:text-emerald-300" : "text-zinc-500 dark:text-zinc-400"}>
              {total === 1 ? (submitted ? "Submitted" : "No pick submitted") : (
                `${submitted} of ${total}${submitted === total ? " · Complete" : ""}`
              )}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
