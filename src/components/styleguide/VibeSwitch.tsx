import { setVibe, useVibe, type Vibe } from "@/lib/prefs";

/**
 * TEMPORARY, for choosing the style direction in milestone M1. Once a vibe is
 * picked this component, the other two token sets in src/styles/global.css and
 * this whole folder go away.
 */
const VIBES: { id: Vibe; name: string; note: string }[] = [
  { id: "a", name: "A · Mạch đêm", note: "Nền tối, xanh ngọc và tím" },
  { id: "b", name: "B · Lò hàn", note: "Nền tối ấm, cam và hồng" },
  { id: "c", name: "C · Giấy pastel", note: "Nền sáng, pastel dịu" },
];

export function VibeSwitch() {
  const active = useVibe();

  return (
    <div
      aria-label="Chọn phương án giao diện"
      className="flex flex-col gap-2 sm:flex-row"
    >
      {VIBES.map((vibe) => {
        const selected = vibe.id === active;
        return (
          <button
            key={vibe.id}
            type="button"
            aria-pressed={selected}
            onClick={() => setVibe(vibe.id)}
            className={[
              "flex-1 rounded-lg border px-4 py-3 text-left transition-colors duration-(--duration-fast)",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              selected
                ? "border-primary bg-primary/12 text-foreground"
                : "border-border bg-card text-muted-foreground hover:bg-accent hover:text-accent-foreground",
            ].join(" ")}
          >
            <span className="block font-medium">{vibe.name}</span>
            <span className="block text-caption">{vibe.note}</span>
          </button>
        );
      })}
    </div>
  );
}
