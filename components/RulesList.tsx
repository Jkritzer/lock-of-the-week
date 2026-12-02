export default function RulesList({
  title,
  subtitle,
  sections,
}: {
  title: string;
  subtitle: string;
  sections: { title: string; body: string[] }[];
}) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="font-display text-3xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-1 mb-6 text-sm text-zinc-500 dark:text-zinc-400">{subtitle}</p>

      <div className="flex flex-col gap-4">
        {sections.map((section) => (
          <div
            key={section.title}
            className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
          >
            <h2 className="font-display mb-2 text-lg font-semibold text-zinc-900 dark:text-zinc-100">
              {section.title}
            </h2>
            <ul className="flex flex-col gap-1.5 text-sm text-zinc-600 dark:text-zinc-400">
              {section.body.map((line) => (
                <li key={line} className="flex gap-2">
                  <span className="text-blue-400 dark:text-blue-500">·</span>
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
