"use client";

import type { FeedbackItem, FeedbackTone } from "@/hooks/usePoseDetection";

type FeedbackPanelProps = {
  feedback: string;
  feedbackTimeline: FeedbackItem[];
  tone: FeedbackTone;
};

const toneClasses: Record<FeedbackTone, string> = {
  good: "border-orange-300/30 bg-orange-500/10 text-orange-100",
  neutral: "border-white/10 bg-white/[0.04] text-white/72",
  warning: "border-red-400/30 bg-red-500/10 text-red-200",
};

export function FeedbackPanel({ feedback, feedbackTimeline, tone }: FeedbackPanelProps) {
  const uniqueTimeline = feedbackTimeline.filter(
    (item, index, timeline) => timeline.findIndex((entry) => entry.id === item.id) === index,
  );

  return (
    <section className="glass-panel rounded-[2rem] p-5">
      <p className="text-sm font-bold uppercase tracking-[0.24em] text-orange-300/80">AI feedback</p>
      <div className={`mt-4 rounded-3xl border p-5 text-lg font-black ${toneClasses[tone]}`}>{feedback}</div>

      <div className="mt-5 space-y-3">
        <p className="text-sm font-bold text-white/58">Timeline</p>
        {uniqueTimeline.length ? (
          uniqueTimeline.map((item) => (
            <div key={item.id} className="flex items-center justify-between rounded-2xl border border-white/10 bg-black/25 px-4 py-3">
              <span className="text-sm font-semibold text-white/72">{item.message}</span>
              <span className="text-xs font-bold text-white/34">{item.time}</span>
            </div>
          ))
        ) : (
          <div className="rounded-2xl border border-white/10 bg-black/25 px-4 py-3 text-sm text-white/42">
            Feedback messages will appear here.
          </div>
        )}
      </div>
    </section>
  );
}
