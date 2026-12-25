import { motion } from "motion/react";
import { useState } from "react";

import { duration, ease, spring } from "@/lib/motion";
import { useMotionEnabled } from "@/lib/use-prefs";

export interface PipelineStage {
  id: string;
  label: string;
  title: string;
  tool: string;
  input: string;
  output: string;
  command: string;
}

interface Props {
  stages: PipelineStage[];
}

/** Token names, so the ramp matches the one on /styleguide. */
const STAGE_FILL = [
  "fill-stage-1",
  "fill-stage-2",
  "fill-stage-3",
  "fill-stage-4",
  "fill-stage-5",
  "fill-stage-6",
];
const STAGE_TEXT = [
  "text-stage-1",
  "text-stage-2",
  "text-stage-3",
  "text-stage-4",
  "text-stage-5",
  "text-stage-6",
];

/** One isometric cube, drawn around its own centre. */
function cube(x: number, y: number) {
  return {
    top: `M ${x} ${y - 16} L ${x + 24} ${y - 2} L ${x} ${y + 12} L ${x - 24} ${y - 2} Z`,
    left: `M ${x - 24} ${y - 2} L ${x} ${y + 12} L ${x} ${y + 34} L ${x - 24} ${y + 20} Z`,
    right: `M ${x} ${y + 12} L ${x + 24} ${y - 2} L ${x + 24} ${y + 20} L ${x} ${y + 34} Z`,
  };
}

/** The build chain, one block per stage. Click a block to see what makes it. */
export function PipelineDiagram({ stages }: Props) {
  const enabled = useMotionEnabled();
  const [activeId, setActiveId] = useState(stages[0]?.id ?? "");
  const active = stages.find((stage) => stage.id === activeId) ?? stages[0];

  const step = 120;
  const width = step * stages.length;

  return (
    <section className="flex flex-col gap-5">
      <div>
        <h2 className="text-h2 font-bold">Chuỗi biên dịch</h2>
        <p className="prose-measure mt-2 text-muted-foreground">
          Bấm vào từng khối để xem chương trình nào tạo ra nó, từ cái gì, và
          bằng lệnh nào.
        </p>
      </div>

      <p className="text-caption text-muted-foreground sm:hidden">
        Vuốt ngang để xem hết chuỗi.
      </p>

      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} 150`}
          className="h-36 min-w-[36rem]"
          role="group"
          aria-label="Các bước của chuỗi biên dịch"
        >
          {stages.slice(0, -1).map((stage, index) => (
            <g key={`arrow-${stage.id}`} className="stroke-border" strokeWidth="2">
              <line
                x1={index * step + 94}
                y1={66}
                x2={index * step + 146}
                y2={66}
                strokeLinecap="round"
              />
              <polyline
                points={`${index * step + 138},60 ${index * step + 146},66 ${index * step + 138},72`}
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          ))}

          {stages.map((stage, index) => {
            const x = index * step + 60;
            const y = 60;
            const faces = cube(x, y);
            const selected = stage.id === active?.id;

            return (
              <motion.g
                key={stage.id}
                role="button"
                tabIndex={0}
                aria-pressed={selected}
                aria-label={`${stage.label} — ${stage.title}`}
                className="cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                style={{ transformOrigin: `${x}px ${y}px` }}
                animate={{ scale: selected ? 1.08 : 1, opacity: selected ? 1 : 0.65 }}
                transition={enabled ? spring.soft : { duration: 0 }}
                onClick={() => setActiveId(stage.id)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    setActiveId(stage.id);
                  }
                }}
              >
                <path d={faces.left} className={`${STAGE_FILL[index % 6]} opacity-55`} />
                <path d={faces.right} className={`${STAGE_FILL[index % 6]} opacity-35`} />
                <path d={faces.top} className={STAGE_FILL[index % 6]} />
                <text
                  x={x}
                  y={y + 60}
                  textAnchor="middle"
                  className="fill-foreground font-mono"
                  fontSize="15"
                >
                  {stage.label}
                </text>
              </motion.g>
            );
          })}
        </svg>
      </div>

      {active && (
        <motion.div
          key={active.id}
          className="flex flex-col gap-3 rounded-lg border border-border bg-card p-5 shadow-low"
          initial={enabled ? { opacity: 0, y: 8 } : false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: duration.fast, ease: ease.out }}
        >
          <h3 className="text-h3 font-medium">
            <span className={`font-mono ${STAGE_TEXT[stages.indexOf(active) % 6]}`}>
              {active.label}
            </span>{" "}
            {active.title}
          </h3>
          <dl className="grid gap-3 sm:grid-cols-3">
            <div>
              <dt className="text-caption text-muted-foreground">Vào</dt>
              <dd className="text-caption">{active.input || "—"}</dd>
            </div>
            <div>
              <dt className="text-caption text-muted-foreground">Chương trình</dt>
              <dd className="text-caption">{active.tool || "—"}</dd>
            </div>
            <div>
              <dt className="text-caption text-muted-foreground">Ra</dt>
              <dd className="text-caption">{active.output || "—"}</dd>
            </div>
          </dl>
          {active.command && (
            <code className="block overflow-x-auto rounded-sm border border-border bg-muted px-3 py-2 text-caption">
              <span className="select-none text-muted-foreground">$ </span>
              {active.command}
            </code>
          )}
        </motion.div>
      )}
    </section>
  );
}
