import { useEffect, useState } from "react";
import {
  defaultStyle,
  activeVersion,
  uid,
  type Idea,
  type Project,
  type Style,
  type ScriptDocument,
} from "../../shared/model";
import type { LibraryStyle, ScriptOwner } from "../../shared/bridge";
import {
  changeProject,
  flushProject,
  setProject,
  showError,
} from "../projects/projectStore";
import { importScript, scenarioPrompt } from "../pages/pageWorkflow";
export type Run = (work: () => Promise<void>) => Promise<void>;
function IdeaStep({ p, run }: { p: Project; run: Run }) {
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [idea, setIdea] = useState<Idea>(
    p.idea ?? {
      id: uid(),
      title: "",
      description: "",
      genre: "",
      setting: "",
      world: "",
    },
  );
  useEffect(() => {
    void window.comics.listIdeas().then(setIdeas).catch(showError);
  }, []);
  const continueTo = (step: "style" | "ready") =>
    void run(async () => {
      const savedIdea = { ...idea, title: idea.title.trim() || p.story.title };
      if (idea.title.trim() && idea.description.trim())
        await window.comics.saveIdea(savedIdea);
      changeProject((q) => {
        q.idea = structuredClone(savedIdea);
        q.story = {
          ...q.story,
          title: savedIdea.title,
          idea: savedIdea.description,
          setting: savedIdea.setting,
          details: savedIdea.world,
        };
        q.setup = step;
        return q;
      });
    });
  return (
    <section className="setup-form">
      <h1>Идея комикса</h1>
      <p className="muted">
        Выберите сохранённую идею или добавьте свою · English
      </p>
      <label>
        Сохранённые идеи
        <select
          value={ideas.some((i) => i.id === idea.id) ? idea.id : ""}
          onChange={(e) => {
            const selected = ideas.find((i) => i.id === e.target.value);
            setIdea(
              selected
                ? structuredClone(selected)
                : {
                    id: uid(),
                    title: "",
                    description: "",
                    genre: "",
                    setting: "",
                    world: "",
                  },
            );
          }}
        >
          <option value="">Новая идея</option>
          {ideas.map((i) => (
            <option key={i.id} value={i.id}>
              {i.title}
            </option>
          ))}
        </select>
      </label>
      {(
        [
          ["title", "Название"],
          ["description", "Концепция"],
          ["genre", "Жанр"],
          ["setting", "Сеттинг"],
          ["world", "Мир и сюжетные положения"],
        ] as const
      ).map(([key, label]) => (
        <label key={key}>
          {label}
          {key === "title" || key === "genre" ? (
            <input
              value={idea[key]}
              onChange={(e) => setIdea({ ...idea, [key]: e.target.value })}
            />
          ) : (
            <textarea
              value={idea[key]}
              onChange={(e) => setIdea({ ...idea, [key]: e.target.value })}
            />
          )}
        </label>
      ))}
      <button
        className="primary"
        disabled={!idea.title.trim() || !idea.description.trim()}
        onClick={() => continueTo("style")}
      >
        Сохранить идею и выбрать стиль
      </button>
      <button onClick={() => continueTo("ready")}>
        Работать со страницами без сценария
      </button>
    </section>
  );
}
function StyleExample({ styleId, id }: { styleId: string; id: string }) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    let active = true;
    void window.comics
      .readStyleExample(styleId, id)
      .then((value) => {
        if (active) setSrc(value);
      })
      .catch(showError);
    return () => {
      active = false;
    };
  }, [styleId, id]);
  return src ? <img src={src} alt="Визуальный референс стиля" /> : null;
}
export function StyleStep({
  run,
  keepWorkspace = false,
}: {
  run: Run;
  keepWorkspace?: boolean;
}) {
  const [styles, setStyles] = useState<LibraryStyle[]>([]),
    [selected, setSelected] = useState<LibraryStyle>();
  useEffect(() => {
    void window.comics
      .listStyles()
      .then((items) => {
        setStyles(items);
        setSelected(items[0]);
      })
      .catch(showError);
  }, []);
  const update = (value: Partial<Style>) => {
    if (selected) setSelected({ ...selected, ...value });
  };
  return (
    <section className="setup-wide">
      <h1>Художественный стиль</h1>
      <p className="muted">
        Сохранённая копия стиля закрепится за этим комиксом
      </p>
      <div className="style-picker">
        <aside>
          <button
            onClick={() =>
              setSelected({ ...defaultStyle(), name: "New style" })
            }
          >
            Создать стиль
          </button>
          {styles.map((s) => (
            <button
              key={s.id}
              aria-pressed={s.id === selected?.id}
              onClick={() => setSelected(structuredClone(s))}
            >
              {s.name}
            </button>
          ))}
        </aside>
        {selected && (
          <div className="style-form">
            <label>
              Название
              <input
                value={selected.name}
                disabled={selected.builtIn}
                onChange={(e) => update({ name: e.target.value })}
              />
            </label>
            <label>
              Описание · English
              <textarea
                value={selected.description}
                disabled={selected.builtIn}
                onChange={(e) => update({ description: e.target.value })}
              />
            </label>
            {selected.profile && (
              <label>
                Спецификация · English
                <textarea
                  className="long-text"
                  value={selected.profile.specification}
                  disabled={selected.builtIn}
                  onChange={(e) =>
                    update({
                      profile: {
                        ...selected.profile!,
                        specification: e.target.value,
                      },
                    })
                  }
                />
              </label>
            )}
            <div className="style-examples">
              {selected.exampleAssetIds.map((id) => (
                <StyleExample key={id} styleId={selected.id} id={id} />
              ))}
            </div>
            <div className="row">
              {selected.builtIn ? (
                <button
                  onClick={() => {
                    const id = uid();
                    setSelected({
                      ...selected,
                      id,
                      builtIn: false,
                      name: `${selected.name} copy`,
                      profile: selected.profile
                        ? { ...selected.profile, id }
                        : undefined,
                    });
                  }}
                >
                  Создать редактируемую копию
                </button>
              ) : (
                <button
                  onClick={() =>
                    void run(async () => {
                      setSelected(
                        await window.comics.addStyleExample(selected),
                      );
                    })
                  }
                >
                  Добавить референс стиля
                </button>
              )}
              <button
                className="primary"
                disabled={!selected.name.trim()}
                onClick={() =>
                  void run(async () => {
                    await flushProject();
                    if (!selected.builtIn)
                      await window.comics.saveStyle(selected);
                    const next = await window.comics.selectLibraryStyle(
                      selected.id,
                    );
                    setProject(next);
                    changeProject((q) => {
                      q.setup = keepWorkspace ? "ready" : "script";
                      return q;
                    });
                  })
                }
              >
                Использовать стиль
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
export function ScriptStep({
  p,
  run,
  onOpen,
}: {
  p: Project;
  run: Run;
  onOpen: (root: string) => void;
}) {
  const [text, setText] = useState(""),
    [preview, setPreview] = useState<{
      document: ScriptDocument;
      projects: ScriptOwner[];
      errors: string[];
    }>();
  return (
    <section className="setup-form">
      <h1>Сценарий</h1>
      <p className="muted">
        Подготовьте сценарий в ChatGPT и импортируйте .comic.json версии 2.
        Стиль хранится отдельно.
      </p>
      <div className="row">
        <button
          onClick={() =>
            void run(() => window.comics.copyText(scenarioPrompt(p)))
          }
        >
          Копировать запрос сценария
        </button>
        {p.pages.some((page) => !page.excluded) && (
          <button
            onClick={() =>
              void run(async () => {
                await flushProject();
                await window.comics.saveBundle(
                  scenarioPrompt(p),
                  p.pages
                    .filter((page) => !page.excluded)
                    .flatMap((page) => {
                      const version = activeVersion(page);
                      return version ? [version.assetId] : [];
                    }),
                );
              })
            }
          >
            Сохранить запрос сценария с готовыми страницами
          </button>
        )}
        <button
          onClick={() =>
            void run(async () => {
              const value = await window.comics.readScriptFile();
              if (value !== null) {
                setText(value);
                setPreview(await window.comics.inspectScript(value));
              }
            })
          }
        >
          Открыть .comic.json
        </button>
      </div>
      <label>
        JSON сценария
        <textarea
          className="long-text mono"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setPreview(undefined);
          }}
        />
      </label>
      <button
        disabled={!text.trim()}
        onClick={() =>
          void run(async () =>
            setPreview(await window.comics.inspectScript(text)),
          )
        }
      >
        Проверить сценарий
      </button>
      {preview && (
        <div className="import-preview">
          <h2>{preview.document.story.title}</h2>
          <p>
            {preview.document.pages.length} стр. ·{" "}
            {preview.document.story.characters.length} персонажей
          </p>
          {preview.errors.map((error) => (
            <p role="alert" key={error}>
              {error}
            </p>
          ))}
          {!!preview.projects.length && (
            <>
              <p>
                Этот сценарий уже используется. Можно создать независимый комикс
                с выбранным стилем или открыть существующий.
              </p>
              {preview.projects.map((owner) => (
                <div className="row" key={owner.root}>
                  <span>{owner.title}</span>
                  <button
                    disabled={owner.status === "trashed"}
                    onClick={() => onOpen(owner.root)}
                  >
                    Открыть существующий
                  </button>
                </div>
              ))}
            </>
          )}
          <button
            className="primary"
            onClick={() =>
              changeProject((q) => importScript(q, preview.document))
            }
          >
            {preview.projects.length
              ? "Использовать для нового комикса"
              : "Импортировать сценарий"}
          </button>
        </div>
      )}
    </section>
  );
}
export function Setup({
  p,
  run,
  onOpen,
}: {
  p: Project;
  run: Run;
  onOpen: (root: string) => void;
}) {
  return (
    <main className="setup">
      {p.setup !== "idea" && (
        <button
          onClick={() =>
            changeProject((q) => {
              q.setup = "ready";
              return q;
            })
          }
        >
          Работать со страницами без сценария
        </button>
      )}
      <nav aria-label="Создание комикса">
        {(
          [
            ["idea", "1. Идея"],
            ["style", "2. Стиль"],
            ["script", "3. Сценарий"],
          ] as const
        ).map(([step, title]) => (
          <span key={step} aria-current={p.setup === step ? "step" : undefined}>
            {title}
          </span>
        ))}
      </nav>
      {p.setup === "idea" ? (
        <IdeaStep p={p} run={run} />
      ) : p.setup === "style" ? (
        <StyleStep run={run} />
      ) : (
        <ScriptStep p={p} run={run} onOpen={onOpen} />
      )}
    </main>
  );
}
