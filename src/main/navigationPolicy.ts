/** Vite may reload its own document while finishing dependency optimization. */
export function isAllowedDevReload(
  target: string,
  devServerUrl: string | undefined,
): boolean {
  if (!devServerUrl) return false;
  try {
    const expected = new URL(devServerUrl),
      destination = new URL(target);
    return (
      (expected.protocol === "http:" || expected.protocol === "https:") &&
      destination.href === expected.href
    );
  } catch {
    return false;
  }
}
