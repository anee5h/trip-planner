import {
  Cloud,
  CloudLightning,
  CloudRain,
  Snowflake,
  Sun,
  type LucideIcon,
} from "lucide-react";
import type { DayForecastData } from "@/shared/services/weather/WeatherTabService";

const GLYPHS: Record<DayForecastData["icon"], LucideIcon> = {
  sun: Sun,
  cloud: Cloud,
  rain: CloudRain,
  snow: Snowflake,
  storm: CloudLightning,
};

/** A forecast condition as an icon. Decorative: pair it with text or a label. */
export function WeatherGlyph({
  icon,
  className = "size-3.5",
}: {
  icon: DayForecastData["icon"];
  className?: string;
}) {
  const Glyph = GLYPHS[icon] ?? Cloud;
  return <Glyph aria-hidden="true" className={className} />;
}
