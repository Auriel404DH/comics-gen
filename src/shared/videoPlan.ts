export function pageHeight(asset: { width: number; height: number }) {
  return Math.max(1, Math.round((asset.height * 1080) / asset.width));
}
export function scrollSteps(heights: number[]) {
  let remaining = Math.max(0, heights.reduce((sum, h) => sum + h, 0) - 1920);
  return heights.map((height) => {
    const distance = Math.min(height, remaining);
    remaining -= distance;
    return distance;
  });
}
export function scrollDuration(
  pages: number | { width: number; height: number }[],
  speed: number,
) {
  const heights =
    typeof pages === "number"
      ? Array.from({ length: pages }, () => 1920)
      : pages.map(pageHeight);
  return (
    scrollSteps(heights).reduce(
      (sum, distance) => sum + Math.ceil((distance / speed) * 30) / 30,
      0,
    ) + 2
  );
}
