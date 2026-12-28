import { useEffect, useMemo, useRef, useState } from "react";
import type { Project } from "../../shared/model";
import {
  planLoopExport,
  type LoopExportOptions,
} from "../../shared/loopExport";
import { buildScene, type SceneDescription } from "../editor/buildScene";
import { createLoopRenderer } from "./renderLoop";

export function LoopExportDialog({
  project,
  frameId,
  pageId,
  onClose,
}: {
  project: Project;
  frameId: string;
  pageId: string;
  onClose: () => void;
}) {
  const frame = project.frames[frameId];
  const [height, setHeight] = useState(360),
    [fps, setFps] = useState<LoopExportOptions["fps"]>(25);
  const [duration, setDuration] = useState(frame.loop?.duration ?? 4);
  const [includeText, setIncludeText] = useState(true),
    [transparent, setTransparent] = useState(false);
  const [status, setStatus] = useState(""),
    [busy, setBusy] = useState(false),
    [play, setPlay] = useState(false),
    [index, setIndex] = useState(0);
  const [prepared, setPrepared] = useState<{
    renderer: Awaited<ReturnType<typeof createLoopRenderer>>;
    plan: ReturnType<typeof planLoopExport>;
    scene: SceneDescription;
    transparent: boolean;
  } | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null),
    canceled = useRef(false),
    session = useRef<string | null>(null);
  const scene = useMemo(
    () => buildScene(project, pageId, { frameId, includeText }),
    [project, pageId, frameId, includeText],
  );
  const panel = scene.panels[0];
  const calculation = useMemo(() => {
    try {
      return {
        plan: planLoopExport({
          width: Math.round((panel.rect.width * height) / panel.rect.height),
          height,
          duration,
          fps,
        }),
        error: "",
      };
    } catch (error) {
      return { plan: null, error: String(error) };
    }
  }, [panel, height, duration, fps]);
  const plan = calculation.plan;
  const renderer =
    prepared?.plan === plan &&
    prepared?.scene === scene &&
    prepared?.transparent === transparent
      ? prepared.renderer
      : null;
  const usable =
    panel.asset &&
    panel.loop?.enabled &&
    panel.loop.effects.some(
      (effect) =>
        effect.enabled &&
        (!effect.variantId || effect.variantId === panel.variantId) &&
        ((effect.kind !== "sway" && effect.kind !== "breathe") ||
          panel.elements?.some((element) => element.id === effect.elementId)),
    );
  useEffect(() => {
    let active = true;
    let current: Awaited<ReturnType<typeof createLoopRenderer>> | undefined;
    setPrepared(null);
    setIndex(0);
    if (plan && usable) {
      const adjusted = structuredClone(scene);
      adjusted.panels[0].loop!.duration = plan.duration;
      createLoopRenderer(adjusted, plan.width, plan.height, transparent)
        .then((next) => {
          current = next;
          if (active) setPrepared({ renderer: next, plan, scene, transparent });
          else next.dispose();
        })
        .catch((error) => {
          if (active) setStatus(String(error));
        });
    }
    return () => {
      active = false;
      current?.dispose();
    };
  }, [scene, plan, transparent, usable]);
  useEffect(() => {
    if (!renderer || !canvas.current || !plan) return;
    const bytes = renderer.render(index / plan.fps);
    canvas.current
      .getContext("2d")!
      .putImageData(
        new ImageData(new Uint8ClampedArray(bytes), plan.width, plan.height),
        0,
        0,
      );
  }, [renderer, index, plan]);
  useEffect(() => {
    if (!play || !plan) return;
    const start = performance.now();
    let request = 0;
    const tick = (now: number) => {
      setIndex(Math.floor(((now - start) * plan.fps) / 1000) % plan.frames);
      request = requestAnimationFrame(tick);
    };
    request = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(request);
  }, [play, plan]);
  useEffect(
    () => () => {
      if (session.current) void window.comics.cancelLoopExport(session.current);
    },
    [],
  );
  async function run() {
    if (!renderer || !plan) return;
    setBusy(true);
    setPlay(false);
    canceled.current = false;
    setStatus("Выбор файла…");
    try {
      session.current = await window.comics.beginLoopExport(plan);
      if (!session.current) {
        setStatus("Сохранение отменено");
        return;
      }
      for (let i = 0; i < plan.frames; i++) {
        if (canceled.current) break;
        setStatus(`Рендер: ${i + 1} / ${plan.frames}`);
        const pixels = renderer.render(i / plan.fps);
        await window.comics.appendLoopFrame(session.current, i, pixels);
      }
      if (canceled.current) {
        setStatus("Экспорт отменён");
        return;
      }
      setStatus("Кодирование WebP…");
      const result = await window.comics.finishLoopExport(session.current);
      setStatus(
        result
          ? `Сохранено: ${result.path} · ${(result.bytes / 1024).toFixed(1)} КиБ`
          : "Экспорт отменён",
      );
    } catch (error) {
      setStatus(
        canceled.current
          ? "Экспорт отменён"
          : `Ошибка экспорта: ${String(error)}`,
      );
    } finally {
      if (session.current)
        await window.comics.cancelLoopExport(session.current);
      session.current = null;
      setBusy(false);
    }
  }
  async function cancel() {
    canceled.current = true;
    setStatus("Отмена экспорта…");
    if (session.current) await window.comics.cancelLoopExport(session.current);
  }
  return (
    <div className="modal-backdrop">
      <section
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label="Экспорт цикла WebP"
      >
        <h2>Экспорт цикла WebP</h2>
        <p>
          Один выбранный кадр. WebP без потерь, бесконечный повтор, без звука.
        </p>
        {!usable && (
          <p role="alert">
            Включите оживление кадра и проверьте привязки эффектов.
          </p>
        )}
        <fieldset disabled={busy}>
          <label>
            Высота, px
            <input
              aria-label="Высота цикла"
              type="number"
              min={1}
              max={4096}
              value={height}
              onChange={(event) => setHeight(event.target.valueAsNumber || 0)}
            />
          </label>
          <label>
            FPS
            <select
              aria-label="FPS цикла"
              value={fps}
              onChange={(event) =>
                setFps(Number(event.target.value) as LoopExportOptions["fps"])
              }
            >
              {[10, 20, 25, 40, 50].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <label>
            Длительность, сек
            <input
              aria-label="Длительность экспорта"
              type="number"
              min={0.1}
              max={60}
              step="any"
              value={duration}
              onChange={(event) => setDuration(event.target.valueAsNumber || 0)}
            />
          </label>
          <label>
            <input
              type="checkbox"
              checked={includeText}
              onChange={(event) => setIncludeText(event.target.checked)}
            />
            С текстом
          </label>
          <label>
            Границы
            <select
              aria-label="Границы цикла"
              value={transparent ? "transparent" : "panel"}
              onChange={(event) =>
                setTransparent(event.target.value === "transparent")
              }
            >
              <option value="panel">Панель с рамкой на фоне страницы</option>
              <option value="transparent">
                Прозрачность вне маски, с рамкой
              </option>
            </select>
          </label>
          <p className="muted small">
            При прозрачном фоне элементы обрезаются маской. В другом режиме
            сохраняются элементы внутри прямоугольника кадра.
          </p>
        </fieldset>
        {calculation.error && <p role="alert">{calculation.error}</p>}
        {plan && (
          <p>
            {plan.width} × {plan.height} · {plan.frames} кадров · цикл{" "}
            {plan.duration.toFixed(3)} сек. Оценка объёма без сжатия:{" "}
            {(plan.rawBytes / 1024 / 1024).toFixed(1)} МиБ. Размер WebP зависит
            от сжатия.
          </p>
        )}
        {plan && (
          <canvas
            ref={canvas}
            width={plan.width}
            height={plan.height}
            aria-label="Предпросмотр экспортного цикла"
            style={{
              maxWidth: "100%",
              maxHeight: 300,
              objectFit: "contain",
              background: "#777",
            }}
          />
        )}
        <div className="toolbar-group">
          <button disabled={busy || !renderer} onClick={() => setPlay(!play)}>
            {play ? "Остановить предпросмотр" : "Предпросмотр экспорта"}
          </button>
          <label>
            Кадр цикла
            <input
              aria-label="Кадр цикла"
              type="range"
              min={0}
              max={plan ? plan.frames - 1 : 0}
              value={index}
              disabled={busy || play || !renderer}
              onChange={(event) => setIndex(Number(event.target.value))}
            />
          </label>
          <button
            disabled={busy || !renderer || !usable}
            onClick={() => void run()}
          >
            Сохранить WebP
          </button>
          {busy && (
            <button onClick={() => void cancel()}>Отменить экспорт</button>
          )}
          <button disabled={busy} onClick={onClose}>
            Закрыть
          </button>
        </div>
        <p role="status" aria-live="polite">
          {status}
        </p>
      </section>
    </div>
  );
}
