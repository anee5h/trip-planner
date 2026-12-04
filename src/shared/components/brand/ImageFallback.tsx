import { cn } from "@/shared/utils/utils";
import { MegurutoMark } from "./MegurutoMark";

// Sky / far hills / near hills per region, so neighbouring cards are told apart.
const REGION_TONES: Record<string, [string, string, string]> = {
  Hokkaido: ["#dbeafe", "#93c5fd", "#3b82f6"],
  Tohoku: ["#e0f2fe", "#7dd3fc", "#0284c7"],
  Kanto: ["#e0e7ff", "#a5b4fc", "#4f46e5"],
  Chubu: ["#dcfce7", "#86efac", "#16a34a"],
  Kansai: ["#fce7f3", "#f9a8d4", "#db2777"],
  Chugoku: ["#fef3c7", "#fcd34d", "#d97706"],
  Shikoku: ["#ccfbf1", "#5eead4", "#0d9488"],
  Kyushu: ["#ffedd5", "#fdba74", "#ea580c"],
  Okinawa: ["#cffafe", "#67e8f9", "#0891b2"],
};
const DEFAULT_TONES: [string, string, string] = [
  "#e2e8f0",
  "#94a3b8",
  "#243c58",
];

interface ImageFallbackProps {
  region?: string;
  className?: string;
}

/** KAI-360: shown instead of a failed photo; decorative, so no alt text can leak. */
export function ImageFallback({ region, className }: ImageFallbackProps) {
  const [sky, far, near] = (region && REGION_TONES[region]) || DEFAULT_TONES;
  return (
    <div
      aria-hidden="true"
      data-testid="image-fallback"
      data-region={region && REGION_TONES[region] ? region : "default"}
      className={cn(
        "absolute inset-0 overflow-hidden dark:brightness-[0.55] dark:saturate-[0.8]",
        className,
      )}
      style={{ backgroundColor: sky }}
    >
      <svg
        className="absolute inset-x-0 bottom-0 h-3/4 w-full"
        viewBox="0 0 400 150"
        preserveAspectRatio="none"
        focusable="false"
      >
        <circle cx="300" cy="40" r="18" fill="#ffffff" opacity="0.7" />
        <path
          d="M0 150V90L70 45L130 85L200 30L280 80L340 50L400 75V150Z"
          fill={far}
        />
        <path
          d="M0 150V115L90 80L170 112L250 85L330 110L400 95V150Z"
          fill={near}
        />
      </svg>
      <MegurutoMark className="absolute left-1/2 top-1/2 size-10 -translate-x-1/2 -translate-y-1/2 opacity-90 shadow-md rounded-[22%]" />
    </div>
  );
}
