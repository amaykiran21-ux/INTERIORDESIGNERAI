"use client";

import { useState, type FormEvent } from "react";
import { browserClient } from "@/lib/supabase/browser";

export function SignIn({ note }: { note?: string }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");

  async function send(e: FormEvent) {
    e.preventDefault();
    setState("sending");
    setError("");
    const { error: failed } = await browserClient().auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${location.origin}/auth/callback` },
    });
    if (failed) {
      console.error(failed.message);
      setError(failed.status === 429 ? "Too many sign-in emails for now. Please wait a while and try again." : "We couldn't send the email. Check the address and try again.");
      setState("idle");
    } else setState("sent");
  }

  if (state === "sent")
    return (
      <p role="status">
        We&rsquo;ve sent a sign-in link to {email}. Open it in this browser. {note}
      </p>
    );
  return (
    <form className="signin" onSubmit={(e) => void send(e)}>
      <div className="field">
        <label htmlFor="email">Email</label>
        <input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <button className="primary" disabled={state === "sending"}>
        {state === "sending" ? "Sending" : "Email me a sign-in link"}
      </button>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
