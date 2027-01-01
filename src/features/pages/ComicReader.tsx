import { useEffect, useRef, useState } from "react";
import {
  activeVersion,
  type Asset,
  type Project,
  type Visual,
} from "../../shared/model";
import { LetteringImage } from "./TextLayerOverlay";
import { useAsset } from "../frames/useAsset";
import {
  changeProject,
  flushProject,
  showError,
} from "../projects/projectStore";
import type { Run } from "../setup/Setup";
import { scrollDuration } from "../../shared/videoPlan";
import { publicationVisuals } from "../../shared/publication";
function PageImage({
  asset,
  loaded,
  page,
  label,
}: {
  asset: Asset;
  loaded: () => void;
  page: Visual;
  label: string;
}) {
  const src = useAsset(asset);
  return src ? (
    <div className="reader-page">
      <img src={src} alt={label} onLoad={loaded} />
      <LetteringImage page={activeVersion(page)!} asset={asset} />
    </div>
  ) : (
    <div style={{ aspectRatio: "9 / 16" }}>Загрузка…</div>
  );
}
export function ComicReader({
  p,
  video,
  run,
}: {
  p: Project;
  video: boolean;
  run: Run;
}) {
  const pages = publicationVisuals(p, video ? "video" : "reader");
  const assets = pages.map((v) => {
    const current = activeVersion(v);
    return current ? p.assets[current.assetId] : undefined;
  });
  const unapproved = pages.flatMap((page, index) =>
    activeVersion(page)?.approved ? [] : [index + 1],
  );
  const complete = assets.length > 0 && assets.every(Boolean),
    approved = complete && pages.every((v) => activeVersion(v)?.approved);
  const viewport = useRef<HTMLDivElement>(null),
    [playing, setPlaying] = useState(false),
    [loaded, setLoaded] = useState<Set<string>>(new Set()),
    [exporting, setExporting] = useState(false),
    [result, setResult] = useState("");
  const ready = complete && assets.every((a) => loaded.has(a!.id));
  useEffect(() => {
    if (!playing || !viewport.current || !ready) return;
    const node = viewport.current,
      start = performance.now(),
      initial = node.scrollTop;
    let frame = 0;
    const tick = (now: number) => {
      const distance = Math.max(0, node.scrollHeight - node.clientHeight),
        scale = node.clientWidth / 1080;
      const elapsed = (now - start) / 1000;
      node.scrollTop = Math.min(
        distance,
        initial + elapsed * p.scrollSpeed * scale,
      );
      if (elapsed < (distance - initial) / (p.scrollSpeed * scale) + 2)
        frame = requestAnimationFrame(tick);
      else setPlaying(false);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, ready, p.scrollSpeed]);
  if (!complete)
    return (
      <div className="empty-state">
        <h1>Комикс ещё не собран</h1>
        <p>Импортируйте активное изображение для каждой страницы.</p>
      </div>
    );
  return (
    <main className={video ? "video-workspace" : "reader-workspace"}>
      <section className={video ? "video-preview" : "comic-reader"}>
        <div
          className={video ? "video-viewport" : "reader-viewport"}
          ref={viewport}
          aria-label={
            video ? "Предпросмотр вертикального видео" : "Непрерывный комикс"
          }
        >
          {assets.map((a, i) => (
            <PageImage
              key={pages[i].id}
              asset={a!}
              page={pages[i]}
              label={
                p.cover?.id === pages[i].id
                  ? "Обложка выпуска"
                  : "Страница комикса"
              }
              loaded={() =>
                setLoaded((previous) => {
                  if (previous.has(a!.id)) return previous;
                  return new Set([...previous, a!.id]);
                })
              }
            />
          ))}
        </div>
      </section>
      {video && (
        <aside className="video-controls">
          <h1>Вертикальное видео</h1>
          <p className="muted">MP4 · 1080×1920 · 30 кадров/с</p>
          <label>
            Скорость скролла · пикселей/с
            <input
              type="range"
              min="20"
              max="1000"
              step="10"
              disabled={exporting}
              value={p.scrollSpeed}
              onChange={(e) => {
                setPlaying(false);
                changeProject((q) => {
                  q.scrollSpeed = Number(e.target.value);
                  return q;
                });
              }}
            />
          </label>
          <p>
            {p.scrollSpeed} px/s · примерно{" "}
            {Math.ceil(
              scrollDuration(
                assets.filter((a): a is Asset => !!a),
                p.scrollSpeed,
              ),
            )}{" "}
            с
          </p>
          <div className="row">
            <button
              disabled={!ready || exporting}
              onClick={() => setPlaying(!playing)}
            >
              {playing ? "Пауза" : "Смотреть скролл"}
            </button>
            <button
              onClick={() => {
                setPlaying(false);
                if (viewport.current) viewport.current.scrollTop = 0;
              }}
            >
              В начало
            </button>
          </div>
          {!approved && (
            <p className="notice">
              Не утверждены активные версии страниц: {unapproved.join(", ")}.
              Открой каждую и нажми «Утвердить версию». Утверждение относится к
              выбранной версии изображения.
            </p>
          )}
          <button
            className="primary"
            disabled={!approved || exporting}
            onClick={() => {
              setPlaying(false);
              setResult("");
              void run(async () => {
                setExporting(true);
                try {
                  await flushProject();
                  const path = await window.comics.exportVideo(p.scrollSpeed);
                  if (path) setResult(path);
                } finally {
                  setExporting(false);
                }
              });
            }}
          >
            {exporting ? "Экспорт выполняется…" : "Экспортировать MP4"}
          </button>
          {exporting && (
            <button
              onClick={() => void window.comics.cancelVideo().catch(showError)}
            >
              Отменить экспорт
            </button>
          )}
          {result && <p role="status">Сохранено: {result}</p>}
        </aside>
      )}
    </main>
  );
}
