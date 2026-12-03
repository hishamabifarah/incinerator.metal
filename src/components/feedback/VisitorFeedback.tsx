"use client";

import { useEffect, useState, type FormEvent } from "react";
import { usePathname } from "next/navigation";
import { Heart, Guitar, Disc3 } from "lucide-react";

type Counts = { loved_it: number; great_collection: number; keep_it_metal: number };
const initialCounts: Counts = { loved_it: 0, great_collection: 0, keep_it_metal: 0 };
const reactions: { id: keyof Counts; label: string }[] = [
  { id: "loved_it", label: "Loved it" },
  { id: "great_collection", label: "Great collection" },
  { id: "keep_it_metal", label: "Keep it metal" },
];

export default function VisitorFeedback() {
  const pathname = usePathname();
  const [counts, setCounts] = useState<Counts>(initialCounts);
  const [selected, setSelected] = useState<keyof Counts | null>(null);
  const [message, setMessage] = useState("");
  const [reactionSent, setReactionSent] = useState(false);
  const [feedbackSent, setFeedbackSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");

useEffect(() => {
  let active = true;

  // Restore saved visitor reaction and feedback state.
  try {
    const savedReaction = localStorage.getItem("incin-feedback-reaction");
    const savedMessage = localStorage.getItem("incin-feedback-message");

    if (
      savedReaction &&
      reactions.some((reaction) => reaction.id === savedReaction)
    ) {
      setSelected(savedReaction as keyof Counts);
      setReactionSent(true);
    }

    if (savedMessage === "sent") {
      setFeedbackSent(true);
    }
  } catch {}

  // Load public reaction totals.
  fetch("/api/feedback", { cache: "no-store" })
    .then((response) => response.ok ? response.json() : null)
    .then((data) => {
      if (active && data?.counts) {
        setCounts(data.counts);
      }
    })
    .catch(() => {});

  return () => {
    active = false;
  };
}, []);

 async function sendReaction(reaction: keyof Counts) {
  if (reactionSent || busy) return;

  setBusy(true);
  setStatus("");

  try {
    const response = await fetch("/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reaction, pathname }),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Could not save your reaction.");
    }

    setSelected(reaction);
    setCounts((current) => ({
      ...current,
      [reaction]: current[reaction] + 1,
    }));

    setReactionSent(true);

    try {
      localStorage.setItem("incin-feedback-reaction", reaction);
    } catch {}

    setStatus("Thanks for leaving a mark.");
  } catch (error) {
    setStatus(
      error instanceof Error
        ? error.message
        : "Could not save your reaction."
    );
  } finally {
    setBusy(false);
  }
}

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!message.trim() || feedbackSent || busy) return;
    setBusy(true);
    setStatus("");
    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: message.trim(), pathname }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not send your feedback.");
      setFeedbackSent(true);
      setMessage("");
      try { localStorage.setItem("incin-feedback-message", "sent"); } catch {}
      setStatus("Feedback received. Thank you.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not send your feedback.");
    } finally { setBusy(false); }
  }

  if (pathname?.startsWith("/admin")) {
    return null;
  }

  return (
    <section className="visitor-feedback" aria-labelledby="visitor-feedback-title">
      <div className="visitor-feedback-inner">
        <div className="visitor-feedback-copy">
          <p className="eyebrow">YOUR TURN</p>
          <h2 id="visitor-feedback-title">Leave a mark<span>.</span></h2>
          <p>If something here caught your attention, leave a quick reaction. You can also send a suggestion or a note.</p>
        </div>
        <div className="visitor-feedback-actions">
          {/* <div className="visitor-reactions" aria-label="Choose a reaction">
            {reactions.map((reaction) => (
              <button key={reaction.id} type="button"
                className={`visitor-reaction${selected === reaction.id ? " is-selected" : ""}`}
                onClick={() => void sendReaction(reaction.id)}
                disabled={reactionSent || busy} aria-pressed={selected === reaction.id}>
                <span>{reaction.label}</span><strong>{counts[reaction.id].toLocaleString()}</strong>
              </button>
            ))}
          </div> */}
          <div className="visitor-reactions" aria-label="Choose a reaction">
            {reactions.map((reaction) => {
              const Icon =
                reaction.id === "loved_it"
                  ? Heart
                  : reaction.id === "keep_it_metal"
                    ? Guitar
                    : Disc3;

              return (
                <button
                  key={reaction.id}
                  type="button"
                  className={`visitor-reaction${selected === reaction.id ? " is-selected" : ""}`}
                  onClick={() => void sendReaction(reaction.id)}
                  disabled={reactionSent || busy}
                  aria-pressed={selected === reaction.id}
                >
                  <Icon size={16} aria-hidden="true" />
                  <span>{reaction.label}</span>
                  <strong>{counts[reaction.id].toLocaleString()}</strong>
                </button>
              );
            })}
          </div>
          {reactionSent ? <p className="visitor-feedback-note">Your reaction has been counted.</p> : null}
          <form className="visitor-feedback-form" onSubmit={sendMessage}>
            <label htmlFor="visitor-feedback-message">A suggestion, a favourite moment, or just a note</label>
            <textarea id="visitor-feedback-message" value={message}
              onChange={(event) => setMessage(event.target.value.slice(0, 600))}
              placeholder="What would you like to see in the archive?" maxLength={600} rows={3}
              disabled={feedbackSent || busy} />
            <div className="visitor-feedback-form-bottom">
              <span>{message.length}/600 · No name or email needed</span>
              <button type="submit" disabled={!message.trim() || feedbackSent || busy}>
                {feedbackSent ? "Feedback sent" : busy ? "Sending…" : "Send feedback"}
              </button>
            </div>
          </form>
          {status ? <p className="visitor-feedback-status" role="status">{status}</p> : null}
          <p className="visitor-feedback-privacy">Reactions and messages are stored for the site owner. No account or payment is required.</p>
        </div>
      </div>
    </section>
  );
}
