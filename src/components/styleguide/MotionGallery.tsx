import {
  animate,
  motion,
  MotionConfig,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { RotateCcw } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  duration,
  ease,
  revealVariants,
  spring,
  staggerContainer,
} from "@/lib/motion";
import { useMotionEnabled } from "@/lib/use-prefs";

/** One labelled box in the gallery. */
function Demo({
  name,
  what,
  children,
}: {
  name: string;
  what: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3 rounded-lg border border-border bg-card p-5 shadow-low">
      <header>
        <h3 className="font-medium">{name}</h3>
        <p className="text-caption text-muted-foreground">{what}</p>
      </header>
      <div className="flex min-h-28 flex-1 items-center justify-center">
        {children}
      </div>
    </section>
  );
}

const PLATE =
  "rounded-lg border border-border bg-muted px-4 py-3 text-caption text-foreground";

function RevealDemo({ enabled }: { enabled: boolean }) {
  return (
    <motion.div
      className={PLATE}
      variants={revealVariants}
      initial={enabled ? "hidden" : false}
      whileInView="shown"
      viewport={{ once: true, amount: 0.6 }}
    >
      Khối nội dung hiện lên khi cuộn tới
    </motion.div>
  );
}

function StaggerDemo({ enabled }: { enabled: boolean }) {
  const chips = ["Nền tảng", "Ngoại vi", "Mạng xe", "Đồ án", "Ôn tập"];

  return (
    <motion.ul
      className="flex flex-wrap justify-center gap-2"
      variants={staggerContainer}
      initial={enabled ? "hidden" : false}
      whileInView="shown"
      viewport={{ once: true, amount: 0.6 }}
    >
      {chips.map((chip) => (
        <motion.li
          key={chip}
          variants={revealVariants}
          className="rounded-sm border border-border bg-muted px-3 py-1 text-caption"
        >
          {chip}
        </motion.li>
      ))}
    </motion.ul>
  );
}

function HoverLiftDemo({ enabled }: { enabled: boolean }) {
  return (
    <motion.button
      type="button"
      className="rounded-lg border border-border bg-surface px-5 py-4 text-caption shadow-low focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      whileHover={enabled ? { y: -4, boxShadow: "var(--elev-raised)" } : undefined}
      whileFocus={enabled ? { y: -4, boxShadow: "var(--elev-raised)" } : undefined}
      transition={spring.soft}
    >
      Rê chuột lên thẻ này
    </motion.button>
  );
}

function TiltDemo({ enabled }: { enabled: boolean }) {
  const [coarse, setCoarse] = useState(true);
  const rotateX = useSpring(useMotionValue(0), spring.soft);
  const rotateY = useSpring(useMotionValue(0), spring.soft);

  useEffect(() => {
    setCoarse(window.matchMedia("(pointer: coarse)").matches);
  }, []);

  const active = enabled && !coarse;

  return (
    <div
      className="[perspective:900px]"
      onPointerMove={(event) => {
        if (!active) return;
        const box = event.currentTarget.getBoundingClientRect();
        const x = (event.clientX - box.left) / box.width - 0.5;
        const y = (event.clientY - box.top) / box.height - 0.5;
        rotateY.set(x * 14);
        rotateX.set(-y * 14);
      }}
      onPointerLeave={() => {
        rotateX.set(0);
        rotateY.set(0);
      }}
    >
      <motion.div
        style={active ? { rotateX, rotateY } : undefined}
        className="rounded-lg border border-border bg-surface px-6 py-5 text-caption shadow-mid"
      >
        {active ? "Nghiêng tối đa 7 độ theo con trỏ" : "Tắt trên màn hình cảm ứng"}
      </motion.div>
    </div>
  );
}

function DrawDemo({ enabled }: { enabled: boolean }) {
  return (
    <svg viewBox="0 0 180 60" className="h-16 w-full" aria-hidden="true">
      <motion.path
        d="M8 46 C 48 46, 48 14, 90 14 S 132 46, 172 46"
        fill="none"
        stroke="var(--primary)"
        strokeWidth="3"
        strokeLinecap="round"
        initial={enabled ? { pathLength: 0 } : false}
        whileInView={{ pathLength: 1 }}
        viewport={{ once: true, amount: 0.6 }}
        transition={{ duration: duration.story, ease: ease.out }}
      />
    </svg>
  );
}

function CountUpDemo({ enabled }: { enabled: boolean }) {
  const [value, setValue] = useState(enabled ? 0 : 24);
  const started = useRef(false);

  return (
    <motion.p
      className="text-h1 font-bold text-primary tabular-nums"
      onViewportEnter={() => {
        if (!enabled || started.current) return;
        started.current = true;
        animate(0, 24, {
          duration: duration.slow,
          ease: ease.out,
          onUpdate: (latest) => setValue(Math.round(latest)),
        });
      }}
      viewport={{ once: true, amount: 0.6 }}
    >
      {value}
      <span className="text-body font-normal text-muted-foreground"> / 24 bài</span>
    </motion.p>
  );
}

function FlipDemo({ enabled }: { enabled: boolean }) {
  const [flipped, setFlipped] = useState(false);

  return (
    <div className="[perspective:900px]">
      <motion.button
        type="button"
        aria-pressed={flipped}
        onClick={() => setFlipped(!flipped)}
        animate={{ rotateY: flipped ? 180 : 0 }}
        transition={enabled ? spring.flip : { duration: 0 }}
        className="relative h-28 w-56 [transform-style:preserve-3d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <span className="absolute inset-0 flex items-center justify-center rounded-lg border border-border bg-card px-4 text-caption [backface-visibility:hidden]">
          Mình từng hiểu sai điều gì?
        </span>
        <span className="absolute inset-0 flex items-center justify-center rounded-lg border border-warm bg-warm/12 px-4 text-caption [backface-visibility:hidden] [transform:rotateY(180deg)]">
          Mặt sau: câu trả lời đúng
        </span>
      </motion.button>
    </div>
  );
}

function SharedLayoutDemo({ enabled }: { enabled: boolean }) {
  const tabs = ["Ghi nhớ", "Hiểu sai", "Output"];
  const [active, setActive] = useState(tabs[0]);

  return (
    <div className="flex gap-1 rounded-lg border border-border bg-muted p-1">
      {tabs.map((tab) => (
        <button
          key={tab}
          type="button"
          onClick={() => setActive(tab)}
          aria-pressed={tab === active}
          className="relative rounded-sm px-3 py-1.5 text-caption focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {tab === active && (
            <motion.span
              layoutId="styleguide-tab"
              layout={enabled}
              className="absolute inset-0 rounded-sm bg-primary"
              transition={spring.soft}
            />
          )}
          <span
            className={
              tab === active
                ? "relative text-primary-foreground"
                : "relative text-muted-foreground"
            }
          >
            {tab}
          </span>
        </button>
      ))}
    </div>
  );
}

function CelebrateDemo({ enabled }: { enabled: boolean }) {
  const [run, setRun] = useState(0);

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative">
        <motion.span
          key={run}
          className="block size-6 rounded-sm bg-success"
          initial={enabled && run > 0 ? { opacity: 0.35, scale: 0.9 } : false}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: duration.story, ease: ease.out }}
        />
        {enabled && run > 0 && (
          <span key={`spark-${run}`} aria-hidden="true">
            {[-1, 0, 1].map((dir) => (
              <motion.span
                key={dir}
                className="absolute left-1/2 top-1/2 size-1.5 rounded-sm bg-warm"
                initial={{ opacity: 1, x: 0, y: 0 }}
                animate={{ opacity: 0, x: dir * 26, y: -24 }}
                transition={{ duration: duration.story, ease: ease.out }}
              />
            ))}
          </span>
        )}
      </div>
      <Button variant="secondary" size="sm" onClick={() => setRun(run + 1)}>
        Trả lời đúng
      </Button>
    </div>
  );
}

function ScrubDemo({ enabled }: { enabled: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ container: box });
  const step = useTransform(scrollYProgress, (p) => Math.min(2, Math.floor(p * 3)));
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    return step.on("change", (value) => setCurrent(value));
  }, [enabled, step]);

  const steps = ["main.c", "main.o", "main.elf"];

  return (
    <div className="flex w-full flex-col gap-2">
      <div
        ref={box}
        className="h-24 overflow-y-auto rounded-lg border border-border bg-muted p-3"
      >
        <div className="h-60 text-caption text-muted-foreground">
          Cuộn trong khung này
        </div>
      </div>
      <ol className="flex gap-2">
        {steps.map((name, index) => (
          <li
            key={name}
            className={[
              "flex-1 rounded-sm border px-2 py-1 text-center text-caption transition-colors duration-(--duration-fast)",
              enabled && index === current
                ? "border-primary bg-primary/12 text-foreground"
                : "border-border text-muted-foreground",
            ].join(" ")}
          >
            {name}
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Every motion pattern in docs/03-MOTION.md, running side by side. */
export function MotionGallery() {
  const enabled = useMotionEnabled();
  const [run, setRun] = useState(0);

  return (
    <MotionConfig reducedMotion={enabled ? "user" : "always"}>
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="outline" size="sm" onClick={() => setRun(run + 1)}>
            <RotateCcw aria-hidden="true" />
            Chạy lại các hiệu ứng
          </Button>
          <p className="text-caption text-muted-foreground">
            {enabled
              ? "Hiệu ứng đang bật."
              : "Hiệu ứng đang tắt: chỉ còn trạng thái cuối."}
          </p>
        </div>

        <div key={run} className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <Demo name="Reveal" what="Mờ dần và trượt lên 20 px, chạy một lần">
            <RevealDemo enabled={enabled} />
          </Demo>
          <Demo name="Stagger reveal" what="Hiện lần lượt, cách nhau 60 ms">
            <StaggerDemo enabled={enabled} />
          </Demo>
          <Demo name="Hover lift" what="Thẻ nhấc lên 4 px, bóng đậm hơn">
            <HoverLiftDemo enabled={enabled} />
          </Demo>
          <Demo name="Tilt" what="Nghiêng theo con trỏ, tắt trên cảm ứng">
            <TiltDemo enabled={enabled} />
          </Demo>
          <Demo name="Draw" what="Nét SVG tự vẽ trong 800 ms">
            <DrawDemo enabled={enabled} />
          </Demo>
          <Demo name="Count up" what="Số chạy từ 0 đến giá trị thật">
            <CountUpDemo enabled={enabled} />
          </Demo>
          <Demo name="Flip" what="Lật quanh trục Y, mặt sau không lộ chữ ngược">
            <FlipDemo enabled={enabled} />
          </Demo>
          <Demo name="Shared layout" what="Vệt nền trượt sang tab đang chọn">
            <SharedLayoutDemo enabled={enabled} />
          </Demo>
          <Demo name="Celebrate" what="Đèn sáng và vài đốm sáng, dưới 800 ms">
            <CelebrateDemo enabled={enabled} />
          </Demo>
          <Demo name="Scrub" what="Sơ đồ đổi bước theo vị trí cuộn">
            <ScrubDemo enabled={enabled} />
          </Demo>
          <Demo
            name="Page transition"
            what="Thẻ bài bay vào đầu trang bài — dựng ở mốc M3"
          >
            <p className="text-caption text-muted-foreground">
              Cần trang chủ và trang bài thật mới xem được.
            </p>
          </Demo>
        </div>
      </div>
    </MotionConfig>
  );
}
