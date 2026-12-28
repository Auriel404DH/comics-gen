const phaseAt = (time: number, duration: number) =>
  Number(((((time % duration) + duration) % duration) / duration).toFixed(12));
export function motionAt(
  time: number,
  duration: number,
  cycles: number,
  phase: number,
) {
  const angle = Math.PI * 2 * (phaseAt(time, duration) * cycles + phase);
  return {
    wave: Number(Math.sin(angle).toFixed(10)),
    pulse: Number(((1 - Math.cos(angle)) / 2).toFixed(10)),
  };
}
function random(seed: number, index: number) {
  let state = (seed ^ Math.imul(index + 1, 2654435761)) >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
export function particleAt(
  time: number,
  duration: number,
  seed: number,
  index: number,
  cycles: number,
) {
  const rng = random(seed, index),
    x = rng(),
    offset = rng(),
    drift = rng() - 0.5;
  const p = (phaseAt(time, duration) * cycles + offset) % 1;
  return {
    x: x + Math.sin(p * Math.PI * 2) * drift * 0.1,
    y: p,
    opacity: Math.sin(Math.PI * p) ** 2,
  };
}
