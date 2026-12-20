// One-off closures, separate from recurring month/day closure periods.
// Add reopensOn only once the operator confirms an exact date.
export const renovationClosures: Readonly<
  Partial<
    Record<
      string,
      {
        closedFrom: string;
        reopensOn?: string;
        sourceUrl: string;
        checkedAt: string;
      }
    >
  >
> = {
  "nogeyama-zoo": {
    closedFrom: "2027-01-07",
    sourceUrl: "https://www.hama-midorinokyokai.or.jp/zoo/nogeyama/welcome.php",
    checkedAt: "2026-12-20",
  },
};
