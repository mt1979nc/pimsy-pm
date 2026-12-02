"use client";

import { useState, useTransition } from "react";

import { setTemporaryPassword } from "@/actions/temporary-password";
import { inputClass } from "@/components/ui";

/**
 * Inline disclosure on a People row. Not a nested form: Settings already wraps
 * the table in the workspace form, and a second form would submit that instead.
 */
export function SetTemporaryPassword({ userId }: { userId: string }) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [issued, setIssued] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();

  function close() {
    setOpen(false);
    setTyped("");
    setIssued(null);
    setError(null);
    setCopied(false);
  }

  function save(password: string | null) {
    setError(null);
    setCopied(false);
    start(async () => {
      const result = await setTemporaryPassword(userId, password);
      if (!result.ok) {
        setIssued(null);
        setError(result.error);
        return;
      }
      setTyped("");
      setIssued(result.password);
    });
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-0.5 text-left text-[11.5px] text-ink-3 underline-offset-2 hover:text-ink hover:underline"
      >
        Set temporary password
      </button>
    );
  }

  return (
    <div className="mt-1.5 grid max-w-[16rem] gap-1.5 rounded-lg border border-border bg-surface-2 p-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11.5px] font-medium text-ink">Temporary password</p>
        <button type="button" onClick={close} className="text-[11.5px] text-ink-3 hover:text-ink">
          Close
        </button>
      </div>
      {issued ? (
        <>
          <input
            readOnly
            value={issued}
            aria-label="Temporary password"
            className={`${inputClass} font-mono text-[12.5px]`}
            onFocus={(event) => event.currentTarget.select()}
          />
          <button
            type="button"
            className="text-left text-[12px] font-medium text-brand hover:underline"
            onClick={() => {
              void navigator.clipboard.writeText(issued).then(
                () => setCopied(true),
                () => setCopied(false),
              );
            }}
          >
            {copied ? "Copied" : "Copy"}
          </button>
          <p className="text-[11.5px] leading-snug text-ink-3">
            Shown once. They will be prompted to change it on first sign-in.
          </p>
        </>
      ) : (
        <>
          <input
            type="text"
            autoComplete="off"
            value={typed}
            placeholder="Type one, or generate"
            aria-label="Temporary password"
            className={inputClass}
            onChange={(event) => setTyped(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== "Enter") return;
              event.preventDefault();
              save(typed);
            }}
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={pending}
              onClick={() => save(null)}
              className="text-[12px] font-medium text-brand hover:underline disabled:opacity-50"
            >
              Generate
            </button>
            <button
              type="button"
              disabled={pending || typed.length === 0}
              onClick={() => save(typed)}
              className="text-[12px] font-medium text-ink hover:underline disabled:opacity-50"
            >
              Save typed password
            </button>
          </div>
        </>
      )}
      {error ? <p className="text-[11.5px] text-red">{error}</p> : null}
    </div>
  );
}
