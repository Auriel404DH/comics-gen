import { StyleTextDefaults } from "./StyleTextDefaults";
import { ArtisticProfileFields } from "./ArtisticProfileFields";
import { createStyleCopy } from "./styleService";
import type { LibraryStyle } from "../../shared/bridge";
import { useEffect, useState } from "react";
import type { Style } from "../../shared/model";
import { defaultStyle } from "../../shared/model";
import { buildStyleTestPrompt } from "../prompts/buildPrompt";
import {
  changeProject,
  flushProject,
  setProject,
  showError,
} from "../projects/projectStore";
function StylePreview({ style: s, id }: { style: Style; id?: string }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    let active = true;
    setUrl("");
    if (id)
      window.comics
        .readStyleExample(s.id, id)
        .then((url) => {
          if (active) setUrl(url);
        })
        .catch(() => {});
    return () => {
      active = false;
    };
  }, [s.id, id, s.name]);
  return url ? (
    <img
      src={url}
      alt="Референс стиля"
      style={{
        width: "100%",
        height: 140,
        objectFit: "cover",
        borderRadius: 6,
        marginBottom: 12,
      }}
    />
  ) : (
    <div className="info-card">
      {s.profile ? "Оригинальный референс ещё не добавлен" : "Нет референса"}
    </div>
  );
}
export function StyleLibrary({
  locked,
  onSelect,
  selectionOnly = false,
}: {
  locked: boolean;
  onSelect: () => void;
  selectionOnly?: boolean;
}) {
  const [styles, setStyles] = useState<LibraryStyle[]>([]),
    [editing, setEditing] = useState<Style | null>(null);
  const refresh = () =>
    window.comics.listStyles().then(setStyles).catch(showError);
  useEffect(() => {
    void refresh();
  }, []);
  async function choose(s: Style) {
    try {
      await flushProject();
      const p = await window.comics.selectLibraryStyle(s.id);
      setProject(p);
      onSelect();
    } catch (e) {
      showError(e);
    }
  }
  return (
    <div className="form-area">
      <span className="eyebrow">ВИЗУАЛЬНЫЙ ЯЗЫК</span>
      <h1>Библиотека стилей</h1>
      <p className="muted">
        Выберите характер вашей истории или создайте собственный стиль.
      </p>
      {!selectionOnly && (
        <button className="primary" onClick={() => setEditing(defaultStyle())}>
          ＋ Новый стиль
        </button>
      )}
      {editing && (
        <div className="card" style={{ margin: "20px 0" }}>
          <label>Название</label>
          <input
            value={editing.name}
            onChange={(e) => setEditing({ ...editing, name: e.target.value })}
          />
          <label>Описание визуального стиля · English</label>
          <textarea
            value={editing.description}
            onChange={(e) =>
              setEditing({ ...editing, description: e.target.value })
            }
          />
          <StyleTextDefaults style={editing} onChange={setEditing} />
          {editing.profile && (
            <ArtisticProfileFields
              key={editing.id}
              profile={editing.profile}
              onChange={(profile) => setEditing({ ...editing, profile })}
            />
          )}
          <div className="style-grid">
            {editing.exampleAssetIds.map((id) => (
              <div key={id}>
                <StylePreview style={editing} id={id} />
                <button
                  onClick={() =>
                    setEditing({
                      ...editing,
                      exampleAssetIds: editing.exampleAssetIds.filter(
                        (a) => a !== id,
                      ),
                    })
                  }
                >
                  Убрать пример
                </button>
              </div>
            ))}
          </div>
          <div className="row" style={{ margin: "16px 0" }}>
            <button
              onClick={() =>
                window.comics
                  .copyText(buildStyleTestPrompt(editing))
                  .catch(showError)
              }
            >
              Копировать тестовый запрос
            </button>
            <button
              onClick={async () => {
                try {
                  setEditing(await window.comics.addStyleExample(editing));
                  await refresh();
                } catch (e) {
                  showError(e);
                }
              }}
            >
              Добавить реальный референс
            </button>
          </div>
          <div className="row">
            <button
              onClick={async () => {
                try {
                  await window.comics.saveStyle(editing);
                  setEditing(null);
                  await refresh();
                } catch (e) {
                  showError(e);
                }
              }}
            >
              Сохранить в библиотеку
            </button>
            <button onClick={() => setEditing(null)}>Отмена</button>
          </div>
        </div>
      )}
      <div className="style-grid" style={{ marginTop: 20 }}>
        {styles.map((s, i) => (
          <div className="card" key={s.id}>
            <StylePreview style={s} id={s.exampleAssetIds[0]} />
            <div
              style={{
                height: 0,
                borderRadius: 6,
                background: [
                  "linear-gradient(130deg,#d9bc79,#272e38)",
                  "linear-gradient(130deg,#ce715c,#699d96)",
                  "linear-gradient(130deg,#d0bcca,#80b9ae)",
                ][i % 3],
                marginBottom: 15,
                display: "grid",
                placeItems: "center",
                color: "#ffffff99",
                fontSize: 0,
              }}
            >
              ◈
            </div>
            <h3>{s.name}</h3>
            <p className="muted">{s.description}</p>
            {s.profile && (
              <>
                <p className="small">
                  Версия {s.profile.version}
                  {s.builtIn
                    ? " · Встроенный профиль"
                    : " · Пользовательский профиль"}
                </p>
                {!s.exampleAssetIds.length && (
                  <p className="warning">
                    Текстовая спецификация. Визуальная проверка ожидает
                    оригинальный референс.
                  </p>
                )}
                <details>
                  <summary>Спецификация и Visual Code</summary>
                  <p style={{ whiteSpace: "pre-wrap" }}>
                    {s.profile.visualCode}
                  </p>
                  <pre style={{ whiteSpace: "pre-wrap" }}>
                    {s.profile.specification}
                  </pre>
                  <ul>
                    {s.profile.referenceRequirements.map((reference) => (
                      <li key={reference.filename}>
                        {reference.filename} — {reference.preparation}
                      </li>
                    ))}
                  </ul>
                </details>
              </>
            )}
            <div className="row">
              <button disabled={locked} onClick={() => choose(s)}>
                Выбрать
              </button>
              {!selectionOnly && (
                <button
                  onClick={() =>
                    setEditing(
                      s.builtIn ? createStyleCopy(s) : structuredClone(s),
                    )
                  }
                >
                  {s.builtIn ? "Создать копию" : "Изменить"}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
      {locked && (
        <p className="warning">
          Стиль текущего комикса зафиксирован. Библиотеку можно редактировать
          для следующих историй.
        </p>
      )}
    </div>
  );
}
