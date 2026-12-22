const failed = new Set<string>();
const loads = new Map<string, Promise<boolean>>();
export function fontFamilyFor(id: string): string {
  return failed.has(id) || !["comic-sans", "Arial", "Georgia"].includes(id)
    ? "Arial"
    : id === "comic-sans"
      ? "Comic Neue"
      : id;
}
export async function loadFonts(
  fontIds: string[],
): Promise<{ missing: string[] }> {
  const missing: string[] = [];
  for (const id of [...new Set(fontIds)]) {
    if (!loads.has(id))
      loads.set(
        id,
        (async () => {
          if (!["comic-sans", "Arial", "Georgia"].includes(id)) return false;
          try {
            const faces = await document.fonts.load(
              `30px "${id === "comic-sans" ? "Comic Neue" : id}"`,
            );
            return id !== "comic-sans" || faces.length > 0;
          } catch {
            return false;
          }
        })(),
      );
    if (!(await loads.get(id))) {
      failed.add(id);
      missing.push(id);
    }
  }
  await document.fonts.ready;
  return { missing };
}
