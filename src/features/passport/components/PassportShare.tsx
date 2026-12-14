import { MEGURUTO_MARK_PATH } from "@/shared/components/brand/markPath";
import { useEffect, useState, type RefObject } from "react";
import { useTranslation } from "react-i18next";
import { Download, Share2 } from "lucide-react";

async function renderMap(
  svg: SVGSVGElement | null | undefined,
  ids: string[],
  heading: string,
) {
  if (!svg) throw new Error("Missing map");
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(0, 0, 1080, 1350);
  // Draw the bundled brand mark even when the traveler has lost connectivity.
  ctx.save();
  ctx.translate(64, 56);
  ctx.scale(80 / 64, 80 / 64);
  ctx.fillStyle = "#243C58";
  ctx.beginPath();
  ctx.roundRect(0, 0, 64, 64, 14);
  ctx.fill();
  ctx.translate(5, 52);
  ctx.scale(0.054, -0.054);
  ctx.fillStyle = "#fff";
  ctx.fill(new Path2D(MEGURUTO_MARK_PATH));
  ctx.restore();
  ctx.fillStyle = "#fff";
  ctx.font = "bold 44px sans-serif";
  ctx.fillText("Meguruto", 164, 112);
  ctx.fillStyle = "#6ee7b7";
  ctx.font = "bold 36px sans-serif";
  ctx.textAlign = "right";
  ctx.fillText("meguruto.app", 1016, 110);
  ctx.textAlign = "center";
  ctx.fillStyle = "#fff";
  ctx.font = "bold 54px sans-serif";
  ctx.fillText(heading + " · " + ids.length + " / 47", 540, 240, 960);
  const { x, y, width, height } = svg.getBBox();
  if (!width || !height) throw new Error("Missing map");
  const scale = Math.min(960 / width, 990 / height);
  ctx.translate(540, 790);
  ctx.scale(scale, scale);
  ctx.translate(-x - width / 2, -y - height / 2);
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 2 / scale;
  // Read geometry only. Hover and selection change the rendered SVG fills.
  for (const path of svg.querySelectorAll("path[d]")) {
    const shape = new Path2D(path.getAttribute("d")!);
    ctx.fillStyle = ids.includes(path.id.split("-")[0]) ? "#34d399" : "#94a3b8";
    ctx.fill(shape);
    ctx.stroke(shape);
  }
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/png"),
  );
  if (!blob) throw new Error("PNG unavailable");
  return new File([blob], "meguruto-japan.png", { type: "image/png" });
}

export function PassportShare({
  map,
  visitedIds,
}: {
  map: RefObject<HTMLDivElement | null>;
  visitedIds: string[];
}) {
  const { t } = useTranslation();
  const [image, setImage] = useState<{ file: File; url: string } | null>(null);
  const [status, setStatus] = useState("");
  const [ids] = useState(visitedIds);
  const heading = t("travelLog.prefecturesVisited");
  const text =
    t("travelLog.shareProgress", { count: visitedIds.length }) +
    " https://meguruto.app/";
  // Prepare before the share click so mobile browsers retain user activation.
  useEffect(() => {
    let disposed = false;
    let url = "";
    const svg = map.current?.querySelector("svg");
    renderMap(svg, ids, heading)
      .then((file) => {
        if (disposed) return;
        url = URL.createObjectURL(file);
        setImage({ file, url });
      })
      .catch(() => {
        if (!disposed) setStatus(t("travelLog.mapError"));
      });
    return () => {
      disposed = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [map, ids, heading, t]);
  const payload = image && { files: [image.file], text };
  const supported =
    payload &&
    typeof navigator.share === "function" &&
    navigator.canShare?.(payload);
  async function share() {
    if (!payload) return;
    setStatus("");
    try {
      await navigator.share(payload);
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError"))
        setStatus(t("travelLog.shareError"));
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus(t("travelLog.captionCopied"));
    } catch {
      setStatus(t("travelLog.copyError"));
    }
  }
  return (
    <div className="mt-4 flex flex-wrap items-center gap-4 rounded-control bg-slate-50 p-4 text-sm dark:bg-slate-800">
      {image && (
        <img src={image.url} alt={heading} className="w-28 rounded-control" />
      )}
      <div className="min-w-0 flex-1 basis-64 space-y-2">
        <p className="select-all break-words">{text}</p>
        {image && (
          <p>{t(supported ? "travelLog.shareHint" : "travelLog.manualHint")}</p>
        )}
        <div className="flex flex-wrap items-center gap-3 font-semibold text-emerald-700 dark:text-emerald-300">
          {supported && (
            <button
              type="button"
              onClick={share}
              className="inline-flex min-h-11 items-center gap-2 rounded-control bg-emerald-700 px-4 text-white"
            >
              <Share2 size={16} />
              {t("travelLog.shareImage")}
            </button>
          )}
          {image && (
            <a
              href={image.url}
              download={image.file.name}
              className="inline-flex min-h-11 items-center gap-2"
            >
              <Download size={16} />
              {t("travelLog.download")}
            </a>
          )}
          <button type="button" className="min-h-11" onClick={copy}>
            {t("travelLog.copyCaption")}
          </button>
        </div>
        <p role="status">
          {status ? status : !image ? t("travelLog.preparing") : ""}
        </p>
      </div>
    </div>
  );
}
