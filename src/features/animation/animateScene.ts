import Konva from "konva";
import type { SceneDescription, ScenePanel } from "../editor/buildScene";
import type { LoopEffect } from "../../shared/loopSchema";
import { motionAt, particleAt } from "./loopState";
function moveLayer(
  stage: Konva.Stage,
  p: ScenePanel,
  e: LoopEffect,
  time: number,
  duration: number,
) {
  const node = stage
    .find(".panel-element")
    .find(
      (n) =>
        n.getAttr("frameId") === p.frameId &&
        n.getAttr("elementId") === e.elementId,
    );
  const item = p.elements?.find((item) => item.id === e.elementId);
  if (!node || !item) return;
  const state = motionAt(time, duration, e.cycles, e.phase);
  const w = item.rect.width * p.rect.width,
    h = item.rect.height * p.rect.height;
  node.offset({ x: w / 2, y: h });
  node.position({
    x: item.rect.x * p.rect.width + w / 2,
    y: item.rect.y * p.rect.height + h,
  });
  if (e.kind === "sway") node.rotation(state.wave * e.intensity * 3);
  else node.scaleY(1 + state.pulse * e.intensity * 0.015);
}
function particles(
  group: Konva.Group,
  p: ScenePanel,
  e: LoopEffect,
  time: number,
  duration: number,
) {
  const r = e.region,
    w = r.width * p.rect.width,
    h = r.height * p.rect.height;
  const count = e.kind === "smoke" ? 8 : 24;
  const radius =
    ({ smoke: 10, snow: 2.5, dust: 1.5 } as Record<string, number>)[e.kind] ??
    1.5;
  for (let i = 0; i < count; i++) {
    const s = particleAt(
      time + e.phase * duration,
      duration,
      e.seed,
      i,
      e.cycles,
    );
    const x = r.x * p.rect.width + s.x * w,
      y = r.y * p.rect.height + (e.kind === "smoke" ? 1 - s.y : s.y) * h;
    const opacity =
      s.opacity * e.intensity * (e.kind === "smoke" ? 0.06 : 0.35);
    if (e.kind === "rain")
      group.add(
        new Konva.Line({
          points: [x, y, x - 3, y + 15],
          stroke: "#d2dbe1",
          strokeWidth: 1.5,
          opacity,
        }),
      );
    else
      group.add(
        new Konva.Circle({
          x,
          y,
          radius: radius + (e.kind === "smoke" ? s.y * 15 : 0),
          fill: "#dedbd0",
          opacity,
        }),
      );
  }
}
function atmosphere(
  group: Konva.Group,
  p: ScenePanel,
  e: LoopEffect,
  time: number,
  duration: number,
) {
  let effect = group.findOne(`#loop-${e.id}`) as Konva.Group | undefined;
  if (!effect) {
    effect = new Konva.Group({
      id: `loop-${e.id}`,
      name: "loop-effect",
      listening: false,
      clip: {
        x: e.region.x * p.rect.width,
        y: e.region.y * p.rect.height,
        width: e.region.width * p.rect.width,
        height: e.region.height * p.rect.height,
      },
    });
    const art = group.findOne(".panel-image");
    group.add(effect);
    if (art) effect.zIndex(art.zIndex() + 1);
  }
  effect.destroyChildren();
  if (e.kind !== "light") {
    particles(effect, p, e, time, duration);
    return;
  }
  const r = e.region,
    state = motionAt(time, duration, e.cycles, e.phase);
  effect.add(
    new Konva.Rect({
      x: r.x * p.rect.width,
      y: r.y * p.rect.height,
      width: r.width * p.rect.width,
      height: r.height * p.rect.height,
      fill: "#f6d893",
      opacity: state.pulse * e.intensity * 0.1,
    }),
  );
}
export function animateScene(
  stage: Konva.Stage,
  scene: SceneDescription,
  time: number,
) {
  for (const p of scene.panels) {
    const loop = p.loop;
    if (!loop?.enabled) continue;
    const group = stage
      .find(".panel")
      .find((n) => n.getAttr("frameId") === p.frameId) as
      Konva.Group | undefined;
    if (!group) continue;
    for (const e of loop.effects.filter(
      (e) => e.enabled && (!e.variantId || e.variantId === p.variantId),
    )) {
      if (e.kind === "sway" || e.kind === "breathe")
        moveLayer(stage, p, e, time, loop.duration);
      else atmosphere(group, p, e, time, loop.duration);
    }
  }
  stage.getLayers()[0].batchDraw();
}
