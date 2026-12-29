import type { Project } from "../../shared/model";
import { changeProject } from "../projects/projectStore";
import { LetteringProperties } from "../lettering/LetteringProperties";
import { uid } from "../../shared/model";
import { layoutLettering } from "../lettering/layoutLettering";
import { layoutPage } from "../pages/geometry";
export function FrameLettering({
  project: p,
  pageId,
  frameId,
  textId,
  onSelect,
}: {
  project: Project;
  pageId: string;
  frameId: string;
  textId?: string;
  onSelect: (frame: string, text?: string) => void;
}) {
  const page = p.pages.find((item) => item.id === pageId),
    f = p.frames[frameId];
  const v = f?.variants.find((item) => item.id === f.activeVariantId);
  if (!page || !f || !v) return <p>Сначала добавьте изображение кадра.</p>;
  return (
    <>
      <div className="divider" />
      <label>Текстовые элементы</label>
      {v.lettering.map((t, i) => (
        <button
          className={`page-item ${t.id === textId ? "selected" : ""}`}
          key={t.id}
          onClick={() => onSelect(f.id, t.id)}
        >
          {{ dialogue: "Реплика", caption: "Рассказчик", sfx: "Звук" }[t.kind]}{" "}
          {i + 1}: {t.text.slice(0, 22)}
        </button>
      ))}
      <div className="toolbar-group">
        {(["dialogue", "caption", "sfx"] as const).map((kind) => (
          <button
            key={kind}
            onClick={() =>
              changeProject((q) => {
                const f = q.frames[frameId!],
                  v = f.variants.find((v) => v.id === f.activeVariantId)!;
                const rect = layoutPage(page!).get(f.id)!;
                v.lettering.push(
                  ...layoutLettering(
                    [
                      {
                        id: uid(),
                        kind,
                        text: kind === "sfx" ? "BOOM" : "Text",
                      },
                    ],
                    q.style,
                    rect,
                  ).map((t) => ({ ...t, sourceTextId: undefined })),
                );
                return q;
              })
            }
          >
            ＋ {{ dialogue: "Реплика", caption: "Подпись", sfx: "Звук" }[kind]}
          </button>
        ))}
      </div>
      {textId && (
        <>
          <LetteringProperties project={p} frameId={f.id} textId={textId} />
          <button
            className="danger"
            style={{ marginTop: 10 }}
            onClick={() => {
              changeProject((q) => {
                const ff = q.frames[f.id],
                  vv = ff.variants.find((v) => v.id === ff.activeVariantId)!;
                vv.lettering = vv.lettering.filter((t) => t.id !== textId);
                return q;
              });
              onSelect(f.id);
            }}
          >
            Удалить элемент
          </button>
        </>
      )}
    </>
  );
}
