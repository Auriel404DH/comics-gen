import type { Project } from "../../shared/model";
import { currentCropBasis, confirmCrop, restoreCrop } from "./cropCommands";
import { changeProject } from "../projects/projectStore";
export function CropReview({
  project,
  frameId,
}: {
  project: Project;
  frameId: string;
}) {
  const f = project.frames[frameId],
    v = f.variants.find((v) => v.id === f.activeVariantId);
  if (!v) return null;
  const changed =
    v.cropBasis !== undefined &&
    v.cropBasis !== currentCropBasis(project, frameId);
  return (
    <div>
      {changed && (
        <p className="warning" role="status">
          Форма или пропорции панели изменились. Проверьте кадрирование;
          оригинал и прежние настройки сохранены.
        </p>
      )}
      {changed && (
        <button onClick={() => changeProject((q) => confirmCrop(q, frameId))}>
          Кадрирование проверено
        </button>
      )}
      <button
        disabled={!v.cropHistory?.length}
        onClick={() => changeProject((q) => restoreCrop(q, frameId))}
      >
        Вернуть предыдущее кадрирование
      </button>
    </div>
  );
}
