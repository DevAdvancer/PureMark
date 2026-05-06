import { cn } from "@/lib/utils";

export type ThemeKey = "aurora" | "sunset" | "forest" | "ocean" | "rose" | "paper" | "cyber";

export const themes: { key: ThemeKey; name: string; from: string; to: string }[] = [
  { key: "aurora", name: "Aurora", from: "#c026d3", to: "#22d3ee" },
  { key: "sunset", name: "Sunset", from: "#f97316", to: "#ec4899" },
  { key: "forest", name: "Forest", from: "#22c55e", to: "#14b8a6" },
  { key: "ocean", name: "Ocean", from: "#0ea5e9", to: "#06b6d4" },
  { key: "rose", name: "Rose", from: "#f43f5e", to: "#fb923c" },
  { key: "paper", name: "Paper", from: "#1f2937", to: "#f97316" },
  { key: "cyber", name: "Cyber", from: "#10ffb4", to: "#ff00ea" },
];

export const ThemeSwitcher = ({ active, onChange }: { active: ThemeKey; onChange: (t: ThemeKey) => void }) => {
  return (
    <div className="flex items-center gap-2 flex-wrap">
      {themes.map((t) => (
        <button
          key={t.key}
          onClick={() => onChange(t.key)}
          title={t.name}
          aria-label={`Theme ${t.name}`}
          className={cn(
            "group relative h-9 w-9 rounded-full transition-all duration-300 hover:scale-110",
            active === t.key && "ring-2 ring-offset-2 ring-offset-background ring-primary scale-110"
          )}
          style={{ background: `linear-gradient(135deg, ${t.from}, ${t.to})` }}
        >
          <span className="sr-only">{t.name}</span>
        </button>
      ))}
    </div>
  );
};
