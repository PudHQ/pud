"use client";

import { useActionState, useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { analytics } from "@/lib/analytics";
import { joinAlpha, type SignupState } from "./actions";

const initialState: SignupState = { status: "idle" };

export function WaitlistSignup() {
  const [serverState, nativeAction] = useActionState(joinAlpha, initialState, "/#alpha-entry");
  const [clientState, setClientState] = useState<SignupState | null>(null);
  const [pending, startTransition] = useTransition();
  const state = clientState ?? serverState;
  const email = useRef<HTMLInputElement>(null);
  const feedback = useRef<HTMLDivElement>(null);
  const reportedState = useRef<SignupState>(initialState);

  // The form action also works before hydration. Once hydrated, keep the input on network errors.
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    analytics?.capture("alpha_signup_submitted");
    const data = new FormData(event.currentTarget);
    startTransition(async () => {
      try {
        setClientState(await joinAlpha(initialState, data));
      } catch {
        setClientState({ status: "unavailable" });
      }
    });
  }

  useEffect(() => {
    if (state.status === "joined") feedback.current?.focus({ preventScroll: true });
    if (state.status === "invalid") email.current?.focus();
    if (state.status !== "idle" && reportedState.current !== state) {
      reportedState.current = state;
      analytics?.capture("alpha_signup_result", { outcome: state.status });
    }
  }, [state]);

  return (
    <div className="notice-form w-full min-w-0" data-status={state.status}>
      {state.status !== "joined" && (
        <form
          className="grid grid-cols-signup items-end gap-x-2 gap-y-1"
          action={nativeAction}
          onSubmit={submit}
          onInvalid={() => analytics?.capture("alpha_signup_result", { outcome: "invalid" })}
          aria-labelledby="waitlist-title"
          aria-busy={pending}
        >
          <label className="col-span-full font-mono text-xs font-bold tracking-wider uppercase text-wordmark-ink" htmlFor="alpha-entry">Email address</label>
          <input
            className="notice-input min-h-11 w-full min-w-0 scroll-my-24 rounded-none border-b-2 border-wordmark-ink bg-transparent px-1 text-base text-ink
              placeholder:text-stone-600 aria-invalid:border-red-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-wordmark-domain"
            ref={email}
            id="alpha-entry"
            name="email"
            type="email"
            autoComplete="email"
            maxLength={254}
            placeholder="you@example.com"
            required
            defaultValue={state.email}
            aria-invalid={state.status === "invalid"}
            aria-describedby={state.status === "invalid" ? "email-error" : "waitlist-help"}
          />
          <button
            className="notice-submit min-h-11 cursor-pointer rounded-xs bg-wordmark-ink px-3 font-bold whitespace-nowrap text-amber-50 hover:bg-wordmark-domain focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-wordmark-ink disabled:cursor-progress sm:px-4"
            type="submit"
            disabled={pending}
          >
            {pending ? "Joining…" : "Notify me"} <span aria-hidden="true" className="font-mono text-lg leading-none">↵</span>
          </button>
          {state.status === "invalid" && (
            <small id="email-error" className="col-span-full mt-2 text-sm text-red-700">Enter a valid email address.</small>
          )}
        </form>
      )}
      <div
        ref={feedback}
        id={state.status === "joined" ? "alpha-entry" : undefined}
        className="scroll-my-16 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ink"
        role="status"
        aria-atomic="true"
        tabIndex={-1}
      >
        {state.status === "joined" && (
          <div className="notice-receipt">
            <p className="notice-stamp inline-block border-[3px] border-double px-2 py-1 font-mono text-sm leading-none font-bold tracking-tight text-rose-950 uppercase">
              <span aria-hidden="true">✓ </span>You’re on the waitlist.
            </p>
            <p className="mt-2 text-sm text-stone-700">We’ll email you when the Pud alpha is ready.</p>
          </div>
        )}
        {state.status === "unavailable" && <p className="mt-3 leading-signup-feedback">We couldn’t save your signup. Please try again.</p>}
      </div>
    </div>
  );
}
