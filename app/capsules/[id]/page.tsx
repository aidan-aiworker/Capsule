"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  deleteCapsule,
  getCapsule,
  isUnlocked,
  markOpened,
  type Capsule,
} from "@/lib/capsule";
import { formatCountdown, formatUnlockDate } from "@/lib/capsule-format";

type LoadState =
  | { status: "loading" }
  | { status: "missing" }
  | { status: "found"; capsule: Capsule };

export default function CapsuleDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params?.id ?? "";

  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [now, setNow] = useState<number>(() => Date.now());
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  useEffect(() => {
    if (!id) return;
    const capsule = getCapsule(id);
    setState(
      capsule === null ? { status: "missing" } : { status: "found", capsule }
    );
    setNow(Date.now());
  }, [id]);

  const unlocked =
    state.status === "found" && isUnlocked(state.capsule, new Date(now));

  useEffect(() => {
    if (state.status !== "found" || unlocked) return;
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [state.status, unlocked]);

  if (state.status === "loading") return null;

  if (state.status === "missing") {
    return (
      <section
        aria-labelledby="not-found-heading"
        className="rounded-lg border border-gray-200 bg-white p-6 text-center"
      >
        <h1
          id="not-found-heading"
          className="text-xl font-semibold text-gray-900"
        >
          Capsule not found
        </h1>
        <p className="mt-2 text-sm text-gray-600">
          We couldn&apos;t find a capsule with this id.
        </p>
        <Link
          href="/capsules"
          className="mt-4 inline-flex items-center rounded-md border border-gray-900 bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
        >
          Back to capsules
        </Link>
      </section>
    );
  }

  const { capsule } = state;

  function handleOpen() {
    const updated = markOpened(capsule.id);
    if (updated !== null) {
      setState({ status: "found", capsule: updated });
    }
  }

  function handleDelete() {
    deleteCapsule(capsule.id);
    router.push("/capsules");
  }

  return (
    <article aria-labelledby="capsule-heading" className="flex flex-col gap-6">
      <header className="flex items-start justify-between gap-4">
        <h1
          id="capsule-heading"
          className="text-2xl font-semibold tracking-tight text-gray-900"
        >
          {capsule.title}
        </h1>
        <button
          type="button"
          onClick={() => setConfirmingDelete(true)}
          className="rounded-md border border-gray-300 px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-100"
        >
          Delete
        </button>
      </header>

      {confirmingDelete && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-delete-heading"
          className="rounded-lg border border-red-200 bg-red-50 p-4"
        >
          <p
            id="confirm-delete-heading"
            className="text-sm font-medium text-red-900"
          >
            Delete this capsule? This cannot be undone.
          </p>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={handleDelete}
              className="rounded-md bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-700"
            >
              Confirm delete
            </button>
            <button
              type="button"
              onClick={() => setConfirmingDelete(false)}
              className="rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-100"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {!unlocked ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-8 text-center">
          <p className="text-xs font-medium uppercase tracking-wide text-amber-700">
            Sealed
          </p>
          <p
            aria-live="polite"
            aria-label={`opens in ${formatCountdown(
              Date.parse(capsule.unlockAt) - now
            )}`}
            className="mt-3 font-mono text-4xl font-semibold tabular-nums text-amber-900 sm:text-5xl"
          >
            {formatCountdown(Date.parse(capsule.unlockAt) - now)}
          </p>
          <p className="mt-4 text-sm text-amber-800">
            This capsule will reveal itself when the timer hits zero.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-4 rounded-lg border border-gray-200 bg-white p-6">
          <p className="whitespace-pre-wrap text-base leading-relaxed text-gray-900">
            {capsule.body}
          </p>
          <dl className="grid grid-cols-1 gap-2 border-t border-gray-100 pt-4 text-sm text-gray-600 sm:grid-cols-2">
            <div>
              <dt className="text-xs uppercase tracking-wide text-gray-500">
                Sealed on
              </dt>
              <dd className="mt-0.5">{formatUnlockDate(capsule.createdAt)}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-gray-500">
                Unlocked on
              </dt>
              <dd className="mt-0.5">{formatUnlockDate(capsule.unlockAt)}</dd>
            </div>
            {capsule.openedAt !== null && (
              <div className="sm:col-span-2">
                <dt className="text-xs uppercase tracking-wide text-gray-500">
                  Opened on
                </dt>
                <dd className="mt-0.5">{formatUnlockDate(capsule.openedAt)}</dd>
              </div>
            )}
          </dl>
          {capsule.openedAt === null && (
            <button
              type="button"
              onClick={handleOpen}
              className="self-start rounded-md bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
            >
              Open capsule
            </button>
          )}
        </div>
      )}
    </article>
  );
}
