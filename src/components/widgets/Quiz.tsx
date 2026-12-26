import { Check, RotateCcw, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export interface QuizItem {
  /** The question, word for word from the guide (inline HTML). */
  question: string;
  /** The guide's "Đáp án", word for word (inline HTML). */
  answer: string;
}

interface Props {
  items: QuizItem[];
}

type Mark = "right" | "wrong";

/**
 * "Tự kiểm tra": think of an answer, open the guide's answer, then mark
 * yourself. The guide gives only the question and the answer, so the quiz
 * offers no made-up choices. The answer sits in a native <details>, so it
 * opens before any JavaScript has loaded; the marking buttons only appear
 * once the island is live.
 */
export function Quiz({ items }: Props) {
  const [live, setLive] = useState(false);
  const [marks, setMarks] = useState<Record<number, Mark>>({});
  const answers = useRef<(HTMLDetailsElement | null)[]>([]);

  useEffect(() => setLive(true), []);

  const marked = Object.keys(marks).length;
  const right = Object.values(marks).filter((mark) => mark === "right").length;

  function reset() {
    setMarks({});
    answers.current.forEach((element) => {
      if (element) element.open = false;
    });
  }

  const markClass =
    "inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1 text-caption transition-colors duration-(--duration-instant) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

  return (
    <div className="flex flex-col gap-4">
      <ol className="flex flex-col gap-4">
        {items.map((item, index) => {
          const mark = marks[index];
          return (
            <li
              key={item.question}
              className="rounded-lg border border-border bg-card p-4 shadow-low"
            >
              <p className="font-medium">
                <span className="font-mono text-muted-foreground">
                  {index + 1}.
                </span>{" "}
                <span
                  className="guide-inline"
                  dangerouslySetInnerHTML={{ __html: item.question }}
                />
              </p>

              <details
                ref={(element) => {
                  answers.current[index] = element;
                }}
                className="group mt-3 border-t border-border pt-3"
              >
                <summary className="cursor-pointer rounded-sm text-caption text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                  <span className="group-open:hidden">
                    Nghĩ ra câu trả lời rồi bấm để xem đáp án
                  </span>
                  <span className="hidden group-open:inline">Ẩn đáp án</span>
                </summary>
                <p className="mt-2">
                  <span className="font-medium text-primary">Đáp án:</span>{" "}
                  <span
                    className="guide-inline"
                    dangerouslySetInnerHTML={{ __html: item.answer }}
                  />
                </p>

                {live && (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span className="text-caption text-muted-foreground">
                      Bạn trả lời:
                    </span>
                    <button
                      type="button"
                      aria-pressed={mark === "right"}
                      onClick={() => setMarks({ ...marks, [index]: "right" })}
                      className={`${markClass} ${
                        mark === "right"
                          ? "border-status-done/50 bg-status-done/12 text-status-done"
                          : "border-border text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                      }`}
                    >
                      <Check aria-hidden="true" className="size-3.5" />
                      Đúng
                    </button>
                    <button
                      type="button"
                      aria-pressed={mark === "wrong"}
                      onClick={() => setMarks({ ...marks, [index]: "wrong" })}
                      className={`${markClass} ${
                        mark === "wrong"
                          ? "border-danger/50 bg-danger/12 text-danger"
                          : "border-border text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                      }`}
                    >
                      <X aria-hidden="true" className="size-3.5" />
                      Chưa đúng
                    </button>
                  </div>
                )}
              </details>
            </li>
          );
        })}
      </ol>

      <div aria-live="polite">
        {marked > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-muted/40 px-4 py-3">
            <p className="text-caption">
              Bạn tự chấm đúng{" "}
              <span className="font-medium text-primary tabular-nums">
                {right}/{marked}
              </span>{" "}
              câu đã chấm, trên tổng {items.length} câu.
            </p>
            <button
              type="button"
              onClick={reset}
              className="inline-flex items-center gap-1.5 rounded-sm border border-border px-2.5 py-1 text-caption text-muted-foreground transition-colors duration-(--duration-instant) hover:bg-accent hover:text-accent-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <RotateCcw aria-hidden="true" className="size-3.5" />
              Làm lại
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
