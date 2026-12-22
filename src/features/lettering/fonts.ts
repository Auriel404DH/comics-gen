export async function loadFonts(
  fontIds: string[],
): Promise<{ missing: string[] }> {
  const missing: string[] = [];
  for (const id of [...new Set(fontIds)]) {
    const family = id === "comic-sans" ? "Comic Neue" : id;
    if (!["comic-sans", "Arial", "Georgia"].includes(id)) {
      missing.push(id);
      continue;
    }
    try {
      await document.fonts.load(`30px "${family}"`);
    } catch {
      missing.push(id);
    }
  }
  await document.fonts.ready;
  return { missing };
}
