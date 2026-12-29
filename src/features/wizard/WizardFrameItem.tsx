import type { Project } from "../../shared/model";
import { useAsset } from "../frames/useAsset";
export function WizardFrameItem({
  project,
  frameId,
  number,
  selected,
  onSelect,
}: {
  project: Project;
  frameId: string;
  number: number;
  selected: boolean;
  onSelect: (frame: string) => void;
}) {
  const frame = project.frames[frameId];
  const variant = frame.variants.find(
    (item) => item.id === frame.activeVariantId,
  );
  const asset = variant ? project.assets[variant.assetId] : undefined;
  const url = useAsset(
    asset
      ? { ...asset, previewPath: asset.thumbnailPath ?? asset.previewPath }
      : undefined,
  );
  return (
    <button
      className={selected ? "selected" : ""}
      onClick={() => onSelect(frameId)}
    >
      {url ? (
        <img src={url} alt="" width={32} height={44} />
      ) : (
        <span className="wizard-frame-placeholder" aria-hidden="true">
          {number}
        </span>
      )}
      <span>
        Кадр {number}
        <small>
          {!variant
            ? "Нет изображения"
            : variant.review === "approved"
              ? "Готово"
              : "Нужна проверка"}
        </small>
      </span>
    </button>
  );
}
