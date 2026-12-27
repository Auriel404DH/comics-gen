import type {
  Lettering,
  ScriptDocument,
  ScriptFrame,
} from "../../shared/model";

export function variantTextChange(
  frame: ScriptFrame,
  variantId: string,
  text: Lettering,
  incoming: ScriptDocument,
  base: ScriptDocument | null | undefined,
): { text: string | null; before?: string } | undefined {
  const matches = (entry: ScriptDocument["variantTextOverrides"][number]) =>
    entry.frameId === frame.id &&
    entry.variantId === variantId &&
    entry.textId === (text.sourceTextId ?? text.id);
  const previous = base?.variantTextOverrides.find(matches);
  const returned = incoming.variantTextOverrides.find(matches);
  const before = base?.pages
    .flatMap((page) => page.frames)
    .find((f) => f.id === frame.id)
    ?.texts.find((t) => t.id === text.sourceTextId);
  if (returned && returned.text !== (previous?.text ?? before?.text))
    return { text: returned.text, before: previous?.text ?? before?.text };
  if (!text.sourceTextId) return;
  const next = frame.texts.find((t) => t.id === text.sourceTextId);
  if (!next) return { text: null, before: before?.text };
  if (next.text !== before?.text)
    return { text: next.text, before: before?.text };
}
