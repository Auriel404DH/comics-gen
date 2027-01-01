import type { ComparisonRegion } from "../../shared/versionComparison";

export function ImageRegion({
  region,
  className,
}: {
  region: ComparisonRegion;
  className: string;
}) {
  return (
    <div
      className={className}
      style={{
        left: `${region.x * 100}%`,
        top: `${region.y * 100}%`,
        width: `${region.width * 100}%`,
        height: `${region.height * 100}%`,
      }}
    />
  );
}
