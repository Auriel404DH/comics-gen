import { bindSceneSelection } from "./sceneSelection";
import { animateScene } from "../animation/animateScene";
import { bindContentDragging } from "./contentDragging";
import { bindPanelTransform } from "./panelTransform";
import { bindLetteringTransform } from "./letteringTransform";
import { useEffect, useRef, useState } from "react";
import Konva from "konva";
import type { Project } from "../../shared/model";
import { buildScene } from "./buildScene";
import { drawScene, resolveImages } from "./drawScene";
import { makeCustom } from "../pages/panelLayout";
import { changeProject, showError } from "../projects/projectStore";
export function SceneCanvas({
  project: p,
  pageId,
  frameId,
  textId,
  onSelect,
  mode = "all",
}: {
  project: Project;
  pageId: string;
  frameId?: string;
  textId?: string;
  onSelect: (frame: string, text?: string) => void;
  mode?: "all" | "layout" | "art" | "lettering" | "animation";
}) {
  const host = useRef<HTMLDivElement>(null);
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const liveStage = useRef<Konva.Stage | null>(null);
  const clock = useRef({ time: 0, last: 0 });
  const [play, setPlay] = useState(false);
  const [preview, setPreview] = useState(false);
  const [restart, setRestart] = useState(0);
  const [compose, setCompose] = useState(mode === "layout");
  const [snap, setSnap] = useState(true);
  const [safeArea, setSafeArea] = useState(false);
  useEffect(() => {
    const wrap = host.current?.closest(".stage-wrap");
    if (!wrap) return;
    const observer = new ResizeObserver(() =>
      setViewport((previous) => {
        const next = { width: wrap.clientWidth, height: wrap.clientHeight };
        return next.width === previous.width && next.height === previous.height
          ? previous
          : next;
      }),
    );
    observer.observe(wrap);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    let stage: Konva.Stage | undefined,
      cancel = false;
    const scene = buildScene(p, pageId, {
      includeText: true,
      showSafeArea: safeArea,
    });
    resolveImages(scene, "editor")
      .then((images) => {
        if (cancel || !host.current) return;
        const width = Math.max(
            mode === "all" ? 220 : 140,
            Math.min(
              620,
              (host.current.closest(".stage-wrap") as HTMLElement).clientWidth -
                65,
              (((host.current.closest(".stage-wrap") as HTMLElement)
                .clientHeight -
                130) *
                1080) /
                1920,
            ),
          ),
          scale = width / 1080;
        stage = drawScene(host.current, scene, images, scale, true);
        liveStage.current = stage;
        if (preview) animateScene(stage, scene, clock.current.time);
        bindSceneSelection(stage, onSelect);
        bindContentDragging(stage, scene, compose || preview, frameId, textId);
        if (compose && !preview && frameId)
          bindPanelTransform(stage, scene, pageId, frameId, snap, scale);
        if (!compose && !preview && frameId)
          bindLetteringTransform(stage, scene, frameId, textId);
      })
      .catch(showError);
    return () => {
      cancel = true;
      stage?.destroy();
      liveStage.current = null;
    };
  }, [
    p,
    pageId,
    frameId,
    textId,
    compose,
    snap,
    safeArea,
    preview,
    restart,
    viewport,
    mode,
  ]);
  useEffect(() => {
    if (!play) return;
    const scene = buildScene(p, pageId, { includeText: true });
    let request = 0;
    clock.current.last = performance.now();
    const tick = (now: number) => {
      clock.current.time += (now - clock.current.last) / 1000;
      clock.current.last = now;
      if (liveStage.current)
        animateScene(liveStage.current, scene, clock.current.time);
      request = requestAnimationFrame(tick);
    };
    request = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(request);
  }, [play, p, pageId]);
  return (
    <div className="composition-canvas">
      <div className="composition-tools">
        {(mode === "all" || mode === "animation") && (
          <>
            <button
              onClick={() => {
                setPreview(true);
                setPlay(!play);
              }}
            >
              {play ? "Пауза оживления" : "Предпросмотр оживления"}
            </button>
            <button
              onClick={() => {
                clock.current.time = 0;
                setPreview(true);
                setRestart((n) => n + 1);
              }}
            >
              Перезапустить цикл
            </button>
            <button
              onClick={() => {
                setPlay(false);
                setPreview(false);
                clock.current.time = 0;
              }}
            >
              Статичный кадр
            </button>
          </>
        )}
        <label>
          <input
            type="checkbox"
            checked={safeArea}
            onChange={(e) => setSafeArea(e.target.checked)}
          />
          Safe Area
        </label>
        {(mode === "all" || mode === "layout") && (
          <button
            disabled={preview}
            className={compose ? "primary" : ""}
            onClick={() => {
              if (!compose)
                changeProject((q) => {
                  makeCustom(q.pages.find((s) => s.id === pageId)!);
                  return q;
                });
              setCompose(!compose);
            }}
          >
            {compose ? "Готово: кадры" : "Чуть поправить"}
          </button>
        )}
        {compose && (
          <label>
            <input
              type="checkbox"
              checked={snap}
              onChange={(e) => setSnap(e.target.checked)}
            />{" "}
            Шаг 12 px
          </label>
        )}
      </div>
      {compose && (
        <p className="composition-hint">
          {compose
            ? "Выберите кадр, перетащите его или потяните за маркеры. Наложения разрешены."
            : "Перемещайте изображение внутри кадра и редактируйте надписи."}
        </p>
      )}
      <div ref={host} aria-label="Страница комикса" />
    </div>
  );
}
