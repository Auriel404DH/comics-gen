import { ImageRegion } from "./ImageRegion";
import { PageInspector, type InspectorTab } from "./PageInspector";
import { PromptResourceContext } from "./PromptResourceContext";
import { VisualSolutionPicker } from "./VisualSolutionPicker";
import { Thumbnail } from "./VisualThumbnail";
import { SavePageStyle, PromptReferencePicker } from "./VisualResources";
import { useEffect, useRef, useState } from "react";
import {
  activeVersion,
  type Asset,
  type Project,
  type Visual,
} from "../../shared/model";
import { useAsset } from "../frames/useAsset";
import { changeProject, flushProject } from "../projects/projectStore";
import {
  addImage,
  appendPage,
  includedPages,
  movePage,
  type PromptReference,
  pageReady,
  preparePrompt,
  selectVersion,
  type Region,
} from "./pageWorkflow";
import type { Run } from "../setup/Setup";
import { WorkingScript } from "./WorkingScript";
import { ContinuityPanel, PromptContinuityNotice } from "./ContinuityPanel";
import { PageTextControls } from "./PageTextControls";
import { TextLayerOverlay } from "./TextLayerOverlay";
import type { PageLettering } from "../../shared/pageLettering";
import { pageLettering } from "../../shared/scriptLettering";
import { VersionComparison } from "./VersionComparison";
function ImageView({
  asset,
  editing,
  region,
  onRegion,
  overlay,
}: {
  asset: Asset;
  editing: boolean;
  region?: Region;
  onRegion: (region?: Region) => void;
  overlay?: React.ReactNode;
}) {
  const src = useAsset(asset),
    [zoom, setZoom] = useState(100),
    start = useRef<{ x: number; y: number } | null>(null);
  const point = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)),
      y: Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)),
    };
  };
  return (
    <>
      <div className="image-tools">
        <label>
          Масштаб{" "}
          <input
            aria-label="Масштаб изображения"
            type="range"
            min="50"
            max="200"
            step="10"
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
          />{" "}
          {zoom}%
        </label>
      </div>
      <div className="image-scroll">
        <div
          className="image-sheet"
          style={{
            width: `${zoom}%`,
            maxWidth: "none",
            cursor: editing ? "crosshair" : "default",
            touchAction: editing ? "none" : "auto",
          }}
          onPointerDown={(e) => {
            if (!editing || e.button !== 0) return;
            start.current = point(e);
            e.currentTarget.setPointerCapture(e.pointerId);
            onRegion(undefined);
          }}
          onPointerMove={(e) => {
            if (!start.current) return;
            const end = point(e),
              a = start.current;
            const width = Math.abs(end.x - a.x),
              height = Math.abs(end.y - a.y);
            if (width > 0.002 && height > 0.002)
              onRegion({
                x: Math.min(a.x, end.x),
                y: Math.min(a.y, end.y),
                width,
                height,
              });
          }}
          onPointerUp={() => {
            start.current = null;
          }}
          onPointerCancel={() => {
            start.current = null;
          }}
        >
          {src ? (
            <img
              src={src}
              alt="Активная версия изображения"
              draggable={false}
            />
          ) : (
            <p>Загрузка изображения…</p>
          )}
          {editing && region && (
            <ImageRegion className="edit-region" region={region} />
          )}
          {src && overlay}
        </div>
      </div>
    </>
  );
}
function PageScript({ p, id }: { p: Project; id: string }) {
  const script = p.script?.pages.find((page) => page.id === id);
  if (!script) return null;
  return (
    <details>
      <summary>Сценарий страницы</summary>
      <div className="page-script">
        {script.frames.map((f, index) => (
          <div key={f.id}>
            <strong>Кадр {index + 1}</strong>
            <p>{f.action}</p>
            {[f.composition, f.angle, f.shot, f.emotion, f.gaze, f.details]
              .filter(Boolean)
              .map((text, i) => (
                <p className="muted" key={i}>
                  {text}
                </p>
              ))}
            {f.texts.map((t) => (
              <p key={t.id}>
                {t.speakerId
                  ? `${p.story.characters.find((c) => c.id === t.speakerId)?.name}: `
                  : `${t.kind}: `}
                “{t.text}”
              </p>
            ))}
          </div>
        ))}
      </div>
    </details>
  );
}
function VisualHistory({
  visual,
  promptId,
  onVersion,
  onPrompt,
  run,
}: {
  visual: Visual;
  promptId?: string;
  onVersion: (id: string) => void;
  onPrompt: (id: string) => void;
  run: Run;
}) {
  return (
    <>
      <details>
        <summary>Версии · {visual.versions.length}</summary>
        {[...visual.versions].reverse().map((v, index) => (
          <div className="version-row" key={v.id}>
            <button
              aria-pressed={v.id === visual.activeVersionId}
              onClick={() => onVersion(v.id)}
            >
              Версия {visual.versions.length - index}
              {v.approved ? " · утверждена" : ""}
              {v.note ? ` · ${v.note}` : ""}
            </button>
            <small>{new Date(v.createdAt).toLocaleString("ru-RU")}</small>
            <button
              onClick={() =>
                void run(() => window.comics.saveOriginal(v.assetId))
              }
            >
              Сохранить оригинал
            </button>
          </div>
        ))}
      </details>
      <details>
        <summary>История запросов · {visual.prompts.length}</summary>
        {[...visual.prompts].reverse().map((v) => (
          <button
            key={v.id}
            aria-pressed={promptId === v.id}
            onClick={() => onPrompt(v.id)}
          >
            {new Date(v.createdAt).toLocaleString("ru-RU")} ·{" "}
            {
              {
                generate: "генерация",
                regenerate: "перегенерация",
                edit: "исправление",
              }[v.kind]
            }
          </button>
        ))}
      </details>
    </>
  );
}

function EditControls({
  ready,
  instruction,
  setInstruction,
  editing,
  setEditing,
  region,
  setRegion,
  onGenerate,
}: {
  ready: boolean;
  instruction: string;
  setInstruction: (value: string) => void;
  editing: boolean;
  setEditing: (value: boolean) => void;
  region?: Region;
  setRegion: (value?: Region) => void;
  onGenerate: (kind: "generate" | "regenerate" | "edit") => void;
}) {
  return (
    <div className="revision-actions">
      <label>
        Пожелание к перегенерации или исправление · English
        <textarea
          value={instruction}
          onChange={(e) => setInstruction(e.target.value)}
        />
      </label>
      <button disabled={!ready} onClick={() => onGenerate("regenerate")}>
        Перегенерировать целиком
      </button>
      <label className="check">
        <input
          type="checkbox"
          checked={editing}
          onChange={(e) => setEditing(e.target.checked)}
        />
        Выделить область исправления
      </label>
      {editing && (
        <>
          <p className="muted">
            Обведите область на изображении или задайте её в процентах. ChatGPT
            вернёт целое изображение; остальные области могут измениться.
          </p>
          <div className="region-fields">
            {(["x", "y", "width", "height"] as const).map((key) => (
              <label key={key}>
                {{ x: "X", y: "Y", width: "Ширина", height: "Высота" }[key]} %
                <input
                  type="number"
                  min="0"
                  max="100"
                  step=".1"
                  value={region ? Number((region[key] * 100).toFixed(1)) : ""}
                  onChange={(e) => {
                    const next = {
                      ...(region ?? {
                        x: 0,
                        y: 0,
                        width: 0.2,
                        height: 0.2,
                      }),
                      [key]: Number(e.target.value) / 100,
                    };
                    setRegion(next);
                  }}
                />
              </label>
            ))}
          </div>
        </>
      )}{" "}
      <button
        disabled={!ready || (editing && !region) || !instruction.trim()}
        onClick={() => onGenerate("edit")}
      >
        Подготовить исправление
      </button>
    </div>
  );
}

function PageCollection({
  p,
  run,
  onSelect,
}: {
  p: Project;
  run: Run;
  onSelect: (id: string | undefined) => void;
}) {
  return (
    <>
      <div className="row">
        <button
          onClick={() =>
            changeProject((q) => {
              const page = appendPage(q);
              onSelect(page.id);
              return q;
            })
          }
        >
          + Страница
        </button>
        <button
          onClick={() =>
            void run(async () => {
              const assets = await window.comics.importImages();
              if (!assets.length) return;
              changeProject((q) => {
                let first: string | undefined;
                for (const asset of assets) {
                  const page = appendPage(q);
                  addImage(q, page, asset, true);
                  first ??= page.id;
                }
                onSelect(first);
                return q;
              });
            })
          }
        >
          Добавить готовые страницы
        </button>
      </div>
      {p.pages.some((page) => page.excluded) && (
        <details>
          <summary>Исключённые страницы</summary>
          {p.pages
            .filter((page) => page.excluded)
            .map((page) => (
              <div key={page.id} className="row">
                <Thumbnail
                  asset={
                    activeVersion(page)
                      ? p.assets[activeVersion(page)!.assetId]
                      : undefined
                  }
                />
                <button
                  onClick={() =>
                    changeProject((q) => {
                      q.pages.find((v) => v.id === page.id)!.excluded = false;
                      onSelect(page.id);
                      return q;
                    })
                  }
                >
                  Восстановить страницу
                </button>
              </div>
            ))}
        </details>
      )}
    </>
  );
}
function PageOrderControls({ p, visual }: { p: Project; visual: Visual }) {
  const pages = includedPages(p),
    index = pages.findIndex((page) => page.id === visual.id);
  return (
    <div className="row">
      <button
        disabled={index === 0}
        onClick={() =>
          changeProject((q) => {
            movePage(q, visual.id, -1);
            return q;
          })
        }
      >
        Выше
      </button>
      <button
        disabled={index === pages.length - 1}
        onClick={() =>
          changeProject((q) => {
            movePage(q, visual.id, 1);
            return q;
          })
        }
      >
        Ниже
      </button>
      <button
        onClick={() =>
          changeProject((q) => {
            q.pages.find((page) => page.id === visual.id)!.excluded = true;
            return q;
          })
        }
      >
        Исключить из выпуска
      </button>
    </div>
  );
}
function versionStatus(visual: Visual) {
  const version = activeVersion(visual);
  if (!version) return "Нет изображения";
  return version.approved ? "Утверждена" : "На проверке";
}
function VisualItems({
  items,
  p,
  references,
  entities,
  selectedId,
  onSelect,
}: {
  items: Visual[];
  p: Project;
  references: boolean;
  entities: { id: string; name: string }[];
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  return (
    <>
      {items.map((item, index) => {
        const v = activeVersion(item);
        return (
          <button
            className="page-item"
            key={item.id}
            aria-pressed={item.id === selectedId}
            onClick={() => onSelect(item.id)}
          >
            <Thumbnail asset={v ? p.assets[v.assetId] : undefined} />
            <span>
              <strong>
                {references
                  ? entities.find((e) => e.id === item.id)?.name
                  : `Страница ${String(index + 1).padStart(2, "0")}`}
              </strong>
              <small>{versionStatus(item)}</small>
            </span>
          </button>
        );
      })}
    </>
  );
}

function StyleExport({ p, run }: { p: Project; run: Run }) {
  const [exported, setExported] = useState(false);
  const [preparing, setPreparing] = useState(false);
  useEffect(() => setExported(false), [p.id, p.style.id, p.style.version?.id]);
  return (
    <div className="style-handoff">
      <div>
        <strong>{p.style.name}</strong>
        <small>
          Передайте файл стиля в чат один раз, затем отправляйте запросы страниц
        </small>
      </div>
      <button
        disabled={preparing}
        onClick={() =>
          void run(async () => {
            setPreparing(true);
            setExported(false);
            try {
              await flushProject();
              await window.comics.exportProjectStyle();
              setExported(true);
            } finally {
              setPreparing(false);
            }
          })
        }
      >
        {preparing ? "Подготовка…" : "JSON стиля"}
      </button>
      {exported && (
        <small role="status">
          Файл готов — перетащите выделенный .style.json в чат
        </small>
      )}
    </div>
  );
}

function PromptOutput({
  prompt,
  p,
  run,
}: {
  prompt?: Visual["prompts"][number];
  p: Project;
  run: Run;
}) {
  const [copied, setCopied] = useState(false);
  useEffect(() => setCopied(false), [prompt?.id]);
  if (!prompt)
    return (
      <p className="muted small">Подготовьте запрос для выбранной страницы</p>
    );
  return (
    <div className="prompt-output">
      <button
        className="primary"
        onClick={() =>
          void run(async () => {
            await window.comics.copyText(prompt.text);
            setCopied(true);
          })
        }
      >
        Скопировать запрос
      </button>
      {copied && <small role="status">Запрос скопирован</small>}
      <PromptResourceContext prompt={prompt} />
      <details>
        <summary>Текст запроса</summary>
        <textarea
          className="prompt-text mono"
          readOnly
          value={prompt.text}
          aria-label="Подготовленный промпт"
        />
      </details>
      <details>
        <summary>Референсы и пакет · {prompt.assetIds.length}</summary>
        <p className="muted small">
          При необходимости передайте изображения отдельно вместе с запросом
        </p>
        <div className="prompt-attachments">
          {prompt.assetIds.map((id, index) => (
            <div className="attachment" key={id} title={id}>
              <Thumbnail asset={p.assets[id]} />
              <span>
                {(prompt.resourceContext?.style.exampleAssetIds ?? []).includes(
                  id,
                )
                  ? "Пример стиля"
                  : "Референс"}{" "}
                {index + 1}
              </span>
            </div>
          ))}
        </div>
        <button
          onClick={() =>
            void run(async () => {
              await flushProject();
              await window.comics.saveBundle(prompt.text, prompt.assetIds);
            })
          }
        >
          Сохранить запрос с изображениями
        </button>
      </details>
    </div>
  );
}

export function VisualWorkspace({
  p,
  kind,
  run,
}: {
  p: Project;
  kind: "characters" | "locations" | "pages";
  run: Run;
}) {
  const references = kind !== "pages",
    entities = kind === "characters" ? p.story.characters : p.story.locations;
  const items = references
    ? entities.map((e) => p.references[e.id])
    : includedPages(p);
  const [propertyTab, setPropertyTab] = useState<InspectorTab>("page");
  const [selectedId, setSelectedId] = useState<string | undefined>(
      items[0]?.id,
    ),
    [editing, setEditing] = useState(false),
    [comparing, setComparing] = useState(false),
    [textLayerId, setTextLayerId] = useState<string>(),
    [region, setRegion] = useState<Region>(),
    [instruction, setInstruction] = useState(""),
    [promptId, setPromptId] = useState<string>(),
    [promptRefs, setPromptRefs] = useState<PromptReference[]>([]),
    [resourcesKey, setResourcesKey] = useState(0);
  const visual = items.find((v) => v.id === selectedId) ?? items[0],
    current = visual && activeVersion(visual);
  const entity = entities.find((e) => e.id === visual?.id);
  useEffect(() => {
    setTextLayerId(undefined);
    setEditing(false);
    setRegion(undefined);
    setInstruction("");
    setPromptId(undefined);
    setPromptRefs([]);
    setResourcesKey((key) => key + 1);
  }, [visual?.id, current?.id]);
  const pageActions = !references && (
    <PageCollection p={p} run={run} onSelect={setSelectedId} />
  );
  if (!visual)
    return (
      <main className="setup-form">
        <h1>{references ? "Нет референсов" : "Страницы выпуска"}</h1>
        {pageActions}
      </main>
    );
  const getVisual = (q: Project) =>
    references
      ? q.references[visual.id]
      : q.pages.find((v) => v.id === visual.id)!;
  const update = (work: (v: Visual, q: Project) => void) =>
    changeProject((q) => {
      work(getVisual(q), q);
      return q;
    });
  const updateLettering = (lettering: PageLettering) =>
    update((v) => {
      const version = activeVersion(v)!;
      if (!version) {
        v.letteringPlan = lettering;
        return;
      }
      version.textMode = lettering.textMode;
      version.textLayers = lettering.textLayers;
      version.approved = false;
    });
  const prompt =
    visual.prompts.find((v) => v.id === promptId) ??
    visual.prompts.find((v) => v.id === visual.pendingPromptId) ??
    visual.prompts.at(-1);
  const ready = references || pageReady(p, visual.id);
  const generate = (type: "generate" | "regenerate" | "edit") => {
    let id: string | undefined;
    const ok = update((v, q) => {
      id = preparePrompt(
        q,
        v,
        references,
        type,
        instruction,
        editing ? region : undefined,
        promptRefs,
      ).id;
    });
    if (ok) {
      setPromptId(id);
      setPropertyTab("prompt");
    }
  };
  return (
    <main className="visual-workspace">
      <aside
        className="page-list"
        aria-label={references ? "Список референсов" : "Список страниц"}
      >
        {pageActions}
        <h2>
          {
            {
              characters: "Персонажи",
              locations: "Локации · необязательно",
              pages: "Страницы",
            }[kind]
          }
        </h2>
        <VisualItems
          items={items}
          p={p}
          references={references}
          entities={entities}
          selectedId={visual.id}
          onSelect={setSelectedId}
        />
      </aside>
      <section className="page-view" aria-label="Просмотр изображения">
        {current ? (
          <ImageView
            key={`${visual.id}-${current.id}`}
            asset={p.assets[current.assetId]}
            editing={editing}
            region={region}
            onRegion={setRegion}
            overlay={
              !references && (
                <TextLayerOverlay
                  page={current}
                  asset={p.assets[current.assetId]}
                  selectedId={textLayerId}
                  onSelect={(id) => {
                    setTextLayerId(id);
                    setPropertyTab("text");
                  }}
                  editing={editing}
                  onChange={(layer) =>
                    updateLettering({
                      ...current,
                      textLayers: current.textLayers?.map((item) =>
                        item.id === layer.id ? layer : item,
                      ),
                    })
                  }
                />
              )
            }
          />
        ) : (
          <div className="empty-state">
            <h1>{entity?.name ?? `Страница ${items.indexOf(visual) + 1}`}</h1>
            <p>
              {references
                ? "Подготовьте запрос и создайте референс в выбранном стиле"
                : "Одна генерация — одна целая страница 9:16"}
            </p>
          </div>
        )}
      </section>
      <PageInspector
        title={entity?.name ?? `Страница ${items.indexOf(visual) + 1}`}
        version={
          current
            ? `Версия ${visual.versions.indexOf(current) + 1} из ${visual.versions.length}`
            : "Изображение ещё не добавлено"
        }
        status={versionStatus(visual)}
        active={propertyTab}
        onChange={setPropertyTab}
        actions={
          <>
            <div className="inspector-action-row">
              <button
                className="import-result"
                onClick={() =>
                  void run(async () => {
                    const asset = await window.comics.importImage();
                    if (asset)
                      update((v, q) => addImage(q, v, asset, !references));
                  })
                }
              >
                Импортировать {current ? "новую версию" : "изображение"}
              </button>
              {current && (
                <button
                  onClick={() =>
                    update((v) => {
                      activeVersion(v)!.approved = !current.approved;
                    })
                  }
                >
                  {current.approved ? "Снять утверждение" : "Утвердить версию"}
                </button>
              )}
            </div>
          </>
        }
        panels={[
          {
            id: "page",
            label: "Страница",
            content: (
              <>
                {entity && (
                  <p className="inspector-description">{entity.description}</p>
                )}
                <section
                  className="property-section"
                  aria-label="Сценарий и постановка"
                >
                  <h3>Сценарий и постановка</h3>
                  <PageScript p={p} id={visual.id} />
                  {!references && (
                    <>
                      <WorkingScript key={p.id} p={p} />
                      <details>
                        <summary>Порядок страницы</summary>
                        <PageOrderControls p={p} visual={visual} />
                      </details>
                      <label>
                        Действия и пожелания страницы · English
                        <textarea
                          value={visual.brief ?? ""}
                          onChange={(e) =>
                            update((v) => {
                              v.brief = e.target.value;
                            })
                          }
                        />
                      </label>
                    </>
                  )}
                </section>
                <section
                  className="property-section"
                  aria-label="Результат и правки"
                >
                  <h3>Результат и правки</h3>
                  {current && (
                    <>
                      <label>
                        Заметка к версии
                        <input
                          value={current.note ?? ""}
                          onChange={(e) =>
                            update((v) => {
                              activeVersion(v)!.note = e.target.value;
                            })
                          }
                        />
                      </label>
                      <SavePageStyle
                        key={resourcesKey}
                        assetId={current.assetId}
                        run={run}
                      />
                      <EditControls
                        ready={ready}
                        instruction={instruction}
                        setInstruction={setInstruction}
                        editing={editing}
                        setEditing={setEditing}
                        region={region}
                        setRegion={setRegion}
                        onGenerate={generate}
                      />
                    </>
                  )}
                </section>
              </>
            ),
          },
          ...(!references
            ? [
                {
                  id: "text" as const,
                  label: "Текст",
                  content: (
                    <>
                      {!references && (
                        <PageTextControls
                          key={current?.id ?? visual.id}
                          page={pageLettering(visual)}
                          asset={
                            current ? p.assets[current.assetId] : undefined
                          }
                          selectedId={textLayerId}
                          onSelect={setTextLayerId}
                          onChange={updateLettering}
                          pageId={visual.id}
                          run={run}
                          project={p}
                          visual={visual}
                          onAccent={(id, color) =>
                            changeProject((project) => {
                              project.story.characters.find(
                                (character) => character.id === id,
                              )!.accentColor = color;
                              return project;
                            })
                          }
                        />
                      )}
                    </>
                  ),
                },
                {
                  id: "continuity" as const,
                  label: "Переход",
                  content: (
                    <ContinuityPanel
                      key={visual.id}
                      project={p}
                      visual={visual}
                    />
                  ),
                },
              ]
            : []),
          {
            id: "prompt",
            label: "Запрос",
            content: (
              <>
                <section
                  className="property-section"
                  aria-label="Запрос для ChatGPT"
                >
                  <h3>Запрос для ChatGPT</h3>
                  <StyleExport p={p} run={run} />
                  {!references && (
                    <VisualSolutionPicker p={p} visual={visual} run={run} />
                  )}
                  <PromptReferencePicker
                    p={p}
                    currentAssetId={current?.assetId}
                    selected={promptRefs}
                    onChange={setPromptRefs}
                  />
                  <button
                    className="prepare-prompt"
                    disabled={!ready}
                    onClick={() => generate("generate")}
                  >
                    Подготовить промпт
                  </button>
                  <PromptOutput prompt={prompt} p={p} run={run} />
                  {!references && (
                    <PromptContinuityNotice
                      project={p}
                      visual={visual}
                      prompt={prompt}
                    />
                  )}
                </section>
              </>
            ),
          },
          {
            id: "history",
            label: "Версии",
            content: (
              <>
                <VisualHistory
                  visual={visual}
                  promptId={prompt?.id}
                  onVersion={(id) =>
                    update((target) => selectVersion(target, id))
                  }
                  onPrompt={(id) => {
                    setPromptId(id);
                    setPropertyTab("prompt");
                  }}
                  run={run}
                />
                <button
                  disabled={visual.versions.length < 2}
                  onClick={() => setComparing(true)}
                >
                  Сравнить версии
                </button>
              </>
            ),
          },
        ]}
      />
      {comparing && (
        <VersionComparison
          key={visual.id}
          project={p}
          visual={visual}
          onClose={() => setComparing(false)}
          onActivate={(id) => {
            update((target) => selectVersion(target, id));
            setComparing(false);
          }}
        />
      )}
    </main>
  );
}
