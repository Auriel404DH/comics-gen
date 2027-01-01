import { useEffect, useState } from "react";
import { PromptResourceContext } from "./PromptResourceContext";
import { activeVersion, type Project, type Visual } from "../../shared/model";
import {
  coverLettering,
  coverOptions,
  coverPlan,
  ensureCover,
  publicationInfo,
} from "../../shared/publication";
import type { PageLettering } from "../../shared/pageLettering";
import type { CoverSettings } from "../../shared/publicationSchema";
import { pageLettering } from "../../shared/scriptLettering";
import { changeProject, flushProject } from "../projects/projectStore";
import { useAsset } from "../frames/useAsset";
import type { Run } from "../setup/Setup";
import { addImage, preparePrompt, selectVersion } from "./pageWorkflow";
import { PageTextControls } from "./PageTextControls";
import { TextLayerOverlay } from "./TextLayerOverlay";
import { CoverParticipants } from "./CoverParticipants";
import { VersionComparison } from "./VersionComparison";

export function CoverWorkspace({ p, run }: { p: Project; run: Run }) {
  const cover = p.cover;
  const current = cover && activeVersion(cover);
  const asset = current && p.assets[current.assetId];
  const src = useAsset(asset);
  const [selected, setSelected] = useState<string>();
  const [comparing, setComparing] = useState(false);
  useEffect(() => setSelected(undefined), [current?.id]);
  const publication = publicationInfo(p),
    settings = coverOptions(p);
  const change = (work: (cover: Visual, project: Project) => void) =>
    changeProject((project) => {
      work(ensureCover(project), project);
      return project;
    });
  const updateSettings = (patch: Partial<CoverSettings>) =>
    change((_cover, project) => {
      project.coverSettings = { ...coverOptions(project), ...patch };
    });
  const updateLettering = (lettering: PageLettering) =>
    change((cover) => {
      const current = activeVersion(cover);
      if (current) {
        current.textMode = lettering.textMode;
        current.textLayers = lettering.textLayers;
        current.approved = false;
      } else cover.letteringPlan = lettering;
    });
  if (!cover)
    return (
      <main className="setup-form">
        <h1>Обложка выпуска</h1>
        <p>
          Обложка хранится отдельно от истории. Она не станет первой сюжетной
          страницей и не изменит переходы между страницами.
        </p>
        <button className="primary" onClick={() => change(() => {})}>
          Создать обложку
        </button>
      </main>
    );
  const prompt =
    cover.prompts.find((prompt) => prompt.id === cover.pendingPromptId) ??
    cover.prompts.at(-1);
  const sourcePrompt = cover.prompts.find(
    (prompt) => prompt.id === current?.promptId,
  );
  return (
    <main className="cover-workspace">
      <section className="page-view" aria-label="Просмотр обложки">
        {src && asset ? (
          <div className="image-scroll">
            <div className="image-sheet">
              <img src={src} alt="Обложка выпуска" />
              <TextLayerOverlay
                page={current!}
                asset={asset}
                selectedId={selected}
                onSelect={setSelected}
                editing={false}
                onChange={(layer) =>
                  updateLettering({
                    ...current,
                    textLayers: current?.textLayers?.map((item) =>
                      item.id === layer.id ? layer : item,
                    ),
                  })
                }
              />
            </div>
          </div>
        ) : (
          <div className="empty-state">
            <h1>{publication.series?.name ?? p.story.title}</h1>
            <p>
              Выпуск №{publication.issueNumber}. Подготовьте запрос или
              импортируйте готовую обложку.
            </p>
          </div>
        )}
      </section>
      <aside className="page-properties">
        <h2>Обложка · №{publication.issueNumber}</h2>
        <p>
          {publication.series?.name ?? p.story.title}
          {publication.issueTitle ? ` · ${publication.issueTitle}` : ""}
        </p>
        <p className="small muted">
          Серия, номер, название и подпись редактируются в разделе «Комикс».
          Изменения описания не перерисовывают готовую обложку автоматически.
        </p>
        {sourcePrompt?.coverPlan && sourcePrompt.coverPlan !== coverPlan(p) && (
          <p className="notice" role="status">
            Сведения выпуска или оформление изменились после этой версии
            обложки. Проверьте рисунок и надписи либо подготовьте новый запрос.
          </p>
        )}
        <fieldset>
          <legend>Включение обложки</legend>
          {(
            [
              ["includeReader", "Включать обложку в чтение"],
              ["includeImages", "Включать обложку в PNG выпуска"],
              ["includeVideo", "Включать обложку в видео"],
            ] as const
          ).map(([field, title]) => (
            <label key={field}>
              <input
                type="checkbox"
                checked={settings[field]}
                onChange={(event) =>
                  updateSettings({ [field]: event.target.checked })
                }
              />{" "}
              {title}
            </label>
          ))}
        </fieldset>
        <label>
          Рисунок / бытовая деталь обложки
          <textarea
            aria-label="Рисунок / бытовая деталь обложки"
            maxLength={8000}
            value={settings.illustration}
            onChange={(event) =>
              updateSettings({ illustration: event.target.value })
            }
            placeholder="Например: бокал с оливками на стойке; белая бумага и живой карандаш"
          />
        </label>
        <CoverParticipants project={p} run={run} />
        <button onClick={() => updateLettering(coverLettering(p))}>
          Добавить надписи серии и выпуска
        </button>
        <p className="small muted">
          Ранее созданные надписи сохраняются; при изменении сведений выпуска
          проверьте их вручную.
        </p>
        <PageTextControls
          page={pageLettering(cover)}
          asset={asset}
          selectedId={selected}
          onSelect={setSelected}
          onChange={updateLettering}
          pageId={cover.id}
          run={run}
          project={p}
          visual={cover}
          onAccent={(id, color) =>
            change((_cover, project) => {
              project.story.characters.find(
                (character) => character.id === id,
              )!.accentColor = color;
            })
          }
        />
        <button
          className="primary"
          disabled={!settings.illustration.trim()}
          onClick={() =>
            change((cover, project) => {
              preparePrompt(project, cover, false, "generate");
            })
          }
        >
          Подготовить запрос обложки
        </button>

        {prompt && (
          <>
            <button
              onClick={() =>
                void run(() => window.comics.copyText(prompt.text))
              }
            >
              Скопировать запрос обложки
            </button>
            <PromptResourceContext prompt={prompt} />
            <details>
              <summary>Запрос обложки</summary>
              <textarea
                aria-label="Подготовленный запрос обложки"
                className="prompt-text mono"
                readOnly
                value={prompt.text}
              />
            </details>
            <button
              onClick={() =>
                void run(async () => {
                  await flushProject();
                  await window.comics.saveBundle(prompt.text, prompt.assetIds);
                })
              }
            >
              Сохранить запрос и референсы обложки
            </button>
          </>
        )}
        <button
          onClick={() =>
            void run(async () => {
              const asset = await window.comics.importImage();
              if (asset)
                change((cover, project) =>
                  addImage(project, cover, asset, true),
                );
            })
          }
        >
          Импортировать обложку
        </button>
        {current && (
          <button
            onClick={() =>
              change((cover) => {
                activeVersion(cover)!.approved = !current.approved;
              })
            }
          >
            {current.approved
              ? "Снять утверждение обложки"
              : "Утвердить обложку"}
          </button>
        )}
        <details>
          <summary>Версии обложки · {cover.versions.length}</summary>
          {cover.versions.map((version, index) => (
            <button
              key={version.id}
              aria-pressed={version.id === cover.activeVersionId}
              onClick={() =>
                change((cover) => selectVersion(cover, version.id))
              }
            >
              Обложка, версия {index + 1}
              {version.approved ? " · утверждена" : ""}
            </button>
          ))}
        </details>
        <button
          disabled={cover.versions.length < 2}
          onClick={() => setComparing(true)}
        >
          Сравнить версии обложки
        </button>
        <button
          onClick={() =>
            void run(async () => {
              await flushProject();
              await window.comics.exportPublicationImages();
            })
          }
        >
          Экспортировать PNG выпуска
        </button>
      </aside>
      {comparing && (
        <VersionComparison
          project={p}
          visual={cover}
          onClose={() => setComparing(false)}
          onActivate={(id) => {
            change((cover) => selectVersion(cover, id));
            setComparing(false);
          }}
        />
      )}
    </main>
  );
}
