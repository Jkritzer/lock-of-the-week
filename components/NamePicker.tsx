"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

type Participant = { id: string; name: string };

/** "Who's picking?" grid — sets the identity cookie shared by Lock of the Week and the playoff. */
export default function NamePicker({ title, participants }: { title: string; participants: Participant[] }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="font-display text-3xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-1 mb-8 text-zinc-500 dark:text-zinc-400">Who&apos;s picking?</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {participants.map((p) => (
          <button
            key={p.id}
            disabled={isPending}
            onClick={() => {
              setError(null);
              startTransition(async () => {
                const res = await fetch("/api/identity", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ participantId: p.id }),
                });
                if (!res.ok) {
                  setError("Couldn't select that name. Try again.");
                  return;
                }
                router.refresh();
              });
            }}
            className="flex flex-col items-center gap-2.5 rounded-2xl border border-zinc-200 bg-white px-4 py-5 text-sm font-medium text-zinc-700 shadow-sm transition-colors hover:border-blue-300 hover:bg-blue-50 disabled:opacity-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-blue-500/50 dark:hover:bg-blue-500/10"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-100 text-base font-semibold text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
              {initials(p.name)}
            </span>
            {p.name}
          </button>
        ))}
      </div>
      {error && <p className="mt-4 text-sm text-red-600 dark:text-red-400">{error}</p>}
    </div>
  );
}

function initials(name: string): string {
  const letters = name.match(/\p{L}/gu) ?? [];
  return (letters[0] ?? "?").toUpperCase();
}
