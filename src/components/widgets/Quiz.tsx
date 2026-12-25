import { Check, RotateCcw, X } from "lucide-react";
import { useState } from "react";

import { duration, ease } from "@/lib/motion";
import { useMotionEnabled } from "@/lib/use-prefs";
import { motion } from "motion/react";

export interface QuizItem {
  question: string;
  options: string[];
  answer: number;
  explain: string;
}

interface Props {
  items: QuizItem[];
}

const LETTER = "ABCDEFGH";

/** "Tự kiểm tra": pick an answer, see straight away whether it was right. */
export function Quiz({ items }: Props) {
  const enabled = useMotionEnabled();
  const [chosen, setChosen] = useState<Record<number, number>>({});

  const answered = Object.keys(chosen).length;
  const correct = items.filter(
    (item, index) => chosen[index] === item.answer,
  ).length;

  return (
    <div className="flex flex-col gap-4">
      <ol className="flex flex-col gap-4">
        {items.map((item, index) => {
          const pick = chosen[index];
          const done = pick !== undefined;
          const right = pick === item.answer;

          return (
            <li
              key={item.question}
              className="rounded-lg border border-border bg-card p-4 shadow-low"
            >
              <p className="font-medium">
                <span className="font-mono text-muted-foreground">
                  {index + 1}.
                </span>{" "}
                {item.question}
              </p>

              <ul className="mt-3 flex flex-col gap-1.5">
                {item.options.map((option, optionIndex) => {
                  const isAnswer = optionIndex === item.answer;
                  const isPick = optionIndex === pick;
                  const tone = !done
                    ? "border-border hover:border-primary/50 hover:bg-accent"
                    : isAnswer
                      ? "border-status-done/50 bg-status-done/12"
                      : isPick
                        ? "border-danger/50 bg-danger/12"
                        : "border-border opacity-70";

                  return (
                    <li key={option}>
                      <button
                        type="button"
                        disabled={done}
                        aria-pressed={isPick}
                        onClick={() =>
                          setChosen({ ...chosen, [index]: optionIndex })
                        }
                        className={`flex w-full items-start gap-2 rounded-sm border px-3 py-2 text-left text-caption transition-colors duration-(--duration-instant) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-default ${tone}`}
                      >
                        <span className="font-mono text-muted-foreground">
                          {LETTER[optionIndex]}.
                        </span>
                        <span className="flex-1">{option}</span>
                        {done && isAnswer && (
                          <Check
                            aria-hidden="true"
                            className="mt-0.5 size-4 shrink-0 text-status-done"
                          />
                        )}
                        {done && isPick && !isAnswer && (
                          <X
                            aria-hidden="true"
                            className="mt-0.5 size-4 shrink-0 text-danger"
                          />
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>

              {done && (
                <motion.p
                  className="mt-3 border-t border-border pt-3 text-caption"
                  initial={enabled ? { opacity: 0 } : false}
                  animate={{ opacity: 1 }}
                  transition={{ duration: duration.fast, ease: ease.out }}
                >
                  <span
                    className={
                      right
                        ? "font-medium text-status-done"
                        : "font-medium text-danger"
                    }
                  >
                    {right ? "Đúng. " : "Chưa đúng. "}
                  </span>
                  {item.explain}
                </motion.p>
              )}

              {/* Always in the page, so the explanation is never out of reach
                  for someone without JavaScript. */}
              {!done && (
                <details className="mt-3 border-t border-border pt-3">
                  <summary className="cursor-pointer rounded-sm text-caption text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                    Xem đáp án mà không trả lời
                  </summary>
                  <p className="mt-2 text-caption">
                    <span className="font-medium text-primary">
                      {LETTER[item.answer]}.
                    </span>{" "}
                    {item.explain}
                  </p>
                </details>
              )}
            </li>
          );
        })}
      </ol>

      {answered > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-muted/40 px-4 py-3">
          <p className="text-caption">
            Đúng{" "}
            <span className="font-medium text-primary tabular-nums">
              {correct}/{answered}
            </span>{" "}
            câu đã trả lời.
          </p>
          <button
            type="button"
            onClick={() => setChosen({})}
            className="inline-flex items-center gap-1.5 rounded-sm border border-border px-2.5 py-1 text-caption text-muted-foreground transition-colors duration-(--duration-instant) hover:bg-accent hover:text-accent-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <RotateCcw aria-hidden="true" className="size-3.5" />
            Làm lại
          </button>
        </div>
      )}
    </div>
  );
}
