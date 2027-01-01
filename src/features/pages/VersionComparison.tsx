import { useEffect, useId, useRef, useState } from "react";
import { PromptResourceContext } from "./PromptResourceContext";
import type { Project, Visual } from "../../shared/model";
import {
  focusComparisonRegion,
  type ComparisonRegion,
} from "../../shared/versionComparison";
import { ComparisonViewport, type ComparisonImage } from "./ComparisonViewport";
import { Thumbnail } from "./VisualThumbnail";

const modes = { side: "Рядом", flip: "Переключение", area: "Область" };
export function VersionComparison({
  project,
  visual,
  onClose,
  onActivate,
}: {
  project: Project;
  visual: Visual;
  onClose: () => void;
  onActivate: (id: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const active = visual.activeVersionId ?? visual.versions.at(-1)!.id;
  const activeIndex = visual.versions.findIndex(
    (version) => version.id === active,
  );
  const source = visual.versions.find(
    (version) => version.id === visual.versions[activeIndex].sourceVersionId,
  );
  const [a, setA] = useState(
    source?.id ??
      visual.versions[activeIndex - 1]?.id ??
      visual.versions.find((version) => version.id !== active)!.id,
  );
  const [b, setB] = useState(active);
  const [mode, setMode] = useState<keyof typeof modes>("side");
  const [flipped, setFlipped] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [region, setRegion] = useState<ComparisonRegion>({
    x: 0.2,
    y: 0.15,
    width: 0.5,
    height: 0.25,
  });
  const [selecting, setSelecting] = useState(true);
  const [isolate, setIsolate] = useState(false);
  const [showText, setShowText] = useState(true);
  const [viewport, setViewport] = useState({ width: 800, height: 450 });
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const element = dialog.current!;
    element.showModal();
    return () => {
      element.close();
      previous?.focus();
    };
  }, []);
  const versions = [a, b].map((id) =>
    visual.versions.find((version) => version.id === id)!,
  );
  const images: ComparisonImage[] = versions.map((version, index) => ({
    version,
    asset: project.assets[version.assetId],
    label: index ? "B" : "A",
  }));
  const aspect = Math.max(
    ...images.map((image) => image.asset.height / image.asset.width),
  );
  const focus = (area: ComparisonRegion) => {
    const view = focusComparisonRegion(area, aspect, viewport);
    setZoom(view.zoom);
    setPan(view.pan);
  };
  const toggle = () => setFlipped((value) => !value);
  const reset = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setIsolate(false);
  };
  const viewportProps = {
    aspect,
    zoom,
    pan,
    onPan: setPan,
    onRegion: setRegion,
    selecting: mode === "area" && selecting && !isolate,
    isolate: mode === "area" && isolate,
    showText,
    onSize: setViewport,
    region: mode === "area" ? region : undefined,
  };
  return (
    <dialog
      className="version-comparison"
      ref={dialog}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <header className="comparison-header">
        <h2 id={titleId}>Сравнение версий</h2>
        <button onClick={onClose}>Закрыть сравнение</button>
      </header>
      <div className="comparison-selectors">
        {images.map((image, index) => (
          <section key={image.label}>
            <label>
              Версия {image.label}
              <select
                aria-label={`Версия ${image.label}`}
                value={image.version.id}
                onChange={(event) =>
                  index ? setB(event.target.value) : setA(event.target.value)
                }
              >
                {visual.versions.map((version, number) => (
                  <option key={version.id} value={version.id}>
                    Версия {number + 1}
                    {version.id === visual.activeVersionId ? " · активная" : ""}
                  </option>
                ))}
              </select>
            </label>
            <p className="small muted">
              {image.asset.width}×{image.asset.height} ·{" "}
              {new Date(image.version.createdAt).toLocaleString("ru-RU")} ·{" "}
              {image.version.approved ? "Утверждена" : "На проверке"}
            </p>
            <button
              disabled={image.version.id === visual.activeVersionId}
              onClick={() => onActivate(image.version.id)}
            >
              Сделать {image.label} активной
            </button>
          </section>
        ))}
      </div>
      {a === b && (
        <p role="status" className="notice">
          Выбрана одна и та же версия с обеих сторон.
        </p>
      )}
      <div className="row" aria-label="Режим сравнения">
        {Object.entries(modes).map(([key, title]) => (
          <button
            key={key}
            aria-pressed={mode === key}
            onClick={() => {
              setMode(key as keyof typeof modes);
              setIsolate(false);
            }}
          >
            {title}
          </button>
        ))}
        <label>
          Общий масштаб
          <input
            aria-label="Общий масштаб"
            type="range"
            min={10}
            max={400}
            step={10}
            value={Math.round(zoom * 100)}
            onChange={(event) => setZoom(Number(event.target.value) / 100)}
          />{" "}
          {Math.round(zoom * 100)}%
        </label>
        <button onClick={() => focus({ x: 0, y: 0, width: 1, height: 1 })}>
          Вписать страницу
        </button>
        <button onClick={reset}>Сбросить вид</button>
        <label>
          <input
            type="checkbox"
            checked={showText}
            onChange={(event) => setShowText(event.target.checked)}
          />{" "}
          Показывать текстовые слои
        </label>
      </div>
      <p className="small muted">
        Масштаб и перемещение общие. Тяните изображение мышью или используйте
        стрелки. Разные размеры сопоставляются по ширине с сохранением
        пропорций.
      </p>
      {mode === "flip" && (
        <div className="row">
          <button onClick={toggle}>Переключить A/B</button>
          <strong role="status">Показана версия {flipped ? "B" : "A"}</strong>
          <span className="small muted">На изображении: пробел или B.</span>
        </div>
      )}
      {mode === "area" && (
        <div className="row">
          <button
            aria-pressed={selecting && !isolate}
            onClick={() => {
              setSelecting((value) => !value);
              setIsolate(false);
            }}
          >
            Выделять область мышью
          </button>
          <button
            onClick={() => {
              focus(region);
              setSelecting(false);
              setIsolate(true);
            }}
          >
            Сравнить только область
          </button>
          <button
            onClick={() => {
              setIsolate(false);
              setSelecting(true);
              reset();
            }}
          >
            Показать всю страницу
          </button>
          <RegionFields
            region={region}
            onChange={(value) => {
              setRegion(value);
              setIsolate(false);
            }}
          />
        </div>
      )}
      <div className={`comparison-images ${mode === "flip" ? "single" : ""}`}>
        {mode === "flip" ? (
          <ComparisonViewport
            {...viewportProps}
            images={images}
            visible={flipped ? 1 : 0}
            onToggle={toggle}
            label="Переключение версий A/B"
          />
        ) : (
          images.map((image) => (
            <ComparisonViewport
              key={image.label}
              {...viewportProps}
              images={[image]}
              visible={0}
              label={`Сравнение ${image.label}`}
            />
          ))
        )}
      </div>
      <div className="comparison-selectors">
        {versions.map((version, index) => (
          <VersionContext
            key={index}
            version={version}
            visual={visual}
            project={project}
            label={index ? "B" : "A"}
          />
        ))}
      </div>
    </dialog>
  );
}

function RegionFields({
  region,
  onChange,
}: {
  region: ComparisonRegion;
  onChange: (region: ComparisonRegion) => void;
}) {
  const labels = {
    x: "Область слева, %",
    y: "Область сверху, %",
    width: "Область ширина, %",
    height: "Область высота, %",
  };
  return (
    <details>
      <summary>Точные границы области</summary>
      <div className="row">
        {Object.entries(labels).map(([key, label]) => (
          <label key={key}>
            {label}
            <input
              type="number"
              min={0}
              max={100}
              value={Math.round(region[key as keyof ComparisonRegion] * 100)}
              onChange={(event) => {
                const limits = {
                  x: 1 - region.width,
                  y: 1 - region.height,
                  width: 1 - region.x,
                  height: 1 - region.y,
                };
                const field = key as keyof ComparisonRegion;
                onChange({
                  ...region,
                  [field]: Math.max(
                    key === "width" || key === "height" ? 0.01 : 0,
                    Math.min(limits[field], Number(event.target.value) / 100),
                  ),
                });
              }}
            />
          </label>
        ))}
      </div>
    </details>
  );
}
function VersionContext({
  version,
  visual,
  project,
  label,
}: {
  version: Visual["versions"][number];
  visual: Visual;
  project: Project;
  label: string;
}) {
  const prompt = visual.prompts.find(
    (prompt) => prompt.id === version.promptId,
  );
  return (
    <section aria-label={`Контекст ${label}`}>
      <p>
        <strong>Заметка {label}:</strong> {version.note || "Нет заметки"}
      </p>
      {version.finalState && <p>Финал: {version.finalState}</p>}
      <details>
        <summary>
          Запрос и референсы {label} · {prompt?.assetIds.length ?? 0}
        </summary>
        {prompt ? (
          <>
            <pre className="mono">{prompt.text}</pre>
            <PromptResourceContext prompt={prompt} />
            <div className="comparison-references">
              {prompt.assetIds.map((id) => (
                <figure key={id}>
                  <Thumbnail asset={project.assets[id]} />
                  <figcaption>
                    {prompt.references?.find(
                      (reference) => reference.assetId === id,
                    )?.role ?? id}
                  </figcaption>
                </figure>
              ))}
            </div>
          </>
        ) : (
          <p>Эта версия импортирована без связанного запроса.</p>
        )}
      </details>
    </section>
  );
}
