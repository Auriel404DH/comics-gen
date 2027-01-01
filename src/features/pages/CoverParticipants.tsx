import { useState } from "react";
import type { Project } from "../../shared/model";
import type { CoverSettings } from "../../shared/publicationSchema";
import {
  coverOptions,
  coverParticipants,
  publicationInfo,
} from "../../shared/publication";
import { changeProject } from "../projects/projectStore";
import type { Run } from "../setup/Setup";
import { Thumbnail } from "./VisualThumbnail";

export function CoverParticipants({
  project,
  run,
}: {
  project: Project;
  run: Run;
}) {
  const [choice, setChoice] = useState("");
  const settings = coverOptions(project);
  const series = publicationInfo(project).series;
  const resolved = coverParticipants(project);
  const update = (slots: CoverSettings["participants"]) =>
    changeProject((project) => {
      project.coverSettings = { ...coverOptions(project), participants: slots };
      return project;
    });
  return (
    <section aria-label="Участники обложки">
      <h3>Участники обложки · ячеек {resolved.length}</h3>
      <label>
        Добавить участника
        <select
          aria-label="Добавить участника"
          value={choice}
          onChange={(event) => setChoice(event.target.value)}
        >
          <option value="">Указать вручную</option>
          {project.story.characters.map((character) => (
            <option key={character.id} value={`project:${character.id}`}>
              Из комикса: {character.name}
            </option>
          ))}
          {series?.characters.map((character) => (
            <option key={character.id} value={`series:${character.id}`}>
              Из серии: {character.name}
            </option>
          ))}
        </select>
      </label>
      <button
        disabled={settings.participants.length >= 30}
        onClick={() => {
          const character = project.story.characters.find(
            (character) => choice === `project:${character.id}`,
          );
          const identity = series?.characters.find(
            (character) => choice === `series:${character.id}`,
          );
          update([
            ...settings.participants,
            {
              id: crypto.randomUUID(),
              name: character?.name ?? identity?.name ?? "Участник",
              characterId: character?.id,
              seriesCharacterId: identity?.id,
              color: character?.accentColor ?? "#c98949",
              recognition: "auto",
              visible: true,
            },
          ]);
        }}
      >
        Добавить ячейку
      </button>
      <p className="small muted">
        Количество произвольное. Автоматический выбор лица основан на истории
        этой серии и номере выпуска. Исключайте участников или выбирайте
        вопросик, чтобы не раскрыть появление раньше времени.
      </p>
      {settings.participants.map((slot, index) => {
        const display = resolved.find((item) => item.id === slot.id);
        const patch = (value: Partial<typeof slot>) =>
          update(
            settings.participants.map((item) =>
              item.id === slot.id ? { ...item, ...value } : item,
            ),
          );
        return (
          <fieldset className="continuity-fact" key={slot.id}>
            <legend>Участник обложки {index + 1}</legend>
            <div
              className="cover-cell"
              aria-label={`Ячейка ${index + 1}`}
              style={{ color: slot.color }}
            >
              {!display ? (
                "Скрыт"
              ) : display.known ? (
                display.portraitAssetId ? (
                  <Thumbnail asset={project.assets[display.portraitAssetId]} />
                ) : (
                  "Лицо"
                )
              ) : (
                "?"
              )}
            </div>
            <p role="status">
              {!display
                ? "Не показывается"
                : display.known
                  ? "Знаком читателю: лицо"
                  : "Новый для читателя: вопросик"}
            </p>
            <label>
              Имя участника
              <input
                value={slot.name}
                maxLength={300}
                onChange={(event) => patch({ name: event.target.value })}
              />
            </label>
            <label>
              <input
                type="checkbox"
                checked={slot.visible}
                onChange={(event) => patch({ visible: event.target.checked })}
              />{" "}
              Показывать на обложке
            </label>
            <label>
              Связь с героем серии
              <select
                aria-label="Связь с героем серии"
                value={slot.seriesCharacterId ?? ""}
                onChange={(event) =>
                  patch({ seriesCharacterId: event.target.value || undefined })
                }
              >
                <option value="">Не связан — автоматически новый</option>
                {slot.seriesCharacterId &&
                  !series?.characters.some(
                    (character) => character.id === slot.seriesCharacterId,
                  ) && (
                    <option value={slot.seriesCharacterId}>
                      Нет в текущем снимке серии
                    </option>
                  )}
                {series?.characters.map((character) => (
                  <option key={character.id} value={character.id}>
                    {character.name} · дебют №{character.firstIssue}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Узнаваемость
              <select
                aria-label="Узнаваемость"
                value={slot.recognition}
                onChange={(event) =>
                  patch({
                    recognition: event.target.value as typeof slot.recognition,
                  })
                }
              >
                <option value="auto">По истории серии</option>
                <option value="known">Вручную: знаком, показать лицо</option>
                <option value="new">Вручную: новый, показать вопросик</option>
              </select>
            </label>
            <label>
              Цвет ячейки
              <input
                type="color"
                value={slot.color}
                onChange={(event) => patch({ color: event.target.value })}
              />
            </label>
            <label>
              Референс лица
              <select
                aria-label="Референс лица"
                value={slot.portraitAssetId ?? ""}
                onChange={(event) =>
                  patch({ portraitAssetId: event.target.value || undefined })
                }
              >
                <option value="">
                  Утверждённый референс персонажа, если есть
                </option>
                {Object.values(project.assets).map((asset) => (
                  <option key={asset.id} value={asset.id}>
                    {asset.path}
                  </option>
                ))}
              </select>
            </label>
            <button
              onClick={() =>
                void run(async () => {
                  const asset = await window.comics.importImage();
                  if (!asset) return;
                  changeProject((project) => {
                    project.assets[asset.id] = asset;
                    const settings = coverOptions(project);
                    project.coverSettings = {
                      ...settings,
                      participants: settings.participants.map((item) =>
                        item.id === slot.id
                          ? { ...item, portraitAssetId: asset.id }
                          : item,
                      ),
                    };
                    return project;
                  });
                })
              }
            >
              Загрузить референс лица
            </button>
            <button
              onClick={() =>
                update(
                  settings.participants.filter((item) => item.id !== slot.id),
                )
              }
            >
              Удалить ячейку
            </button>
          </fieldset>
        );
      })}
    </section>
  );
}
