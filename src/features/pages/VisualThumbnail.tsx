import type { Asset } from "../../shared/model";
import { useAsset } from "../frames/useAsset";
export function Thumbnail({ asset }: { asset?: Asset }) {
  const src = useAsset(asset);
  return src ? (
    <img src={src} alt="" />
  ) : (
    <span className="thumbnail-empty">—</span>
  );
}
