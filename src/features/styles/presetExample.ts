/** Original schematic artwork shipped as a style cue, not an AI-generated sample. */
export async function presetExample(
  name: string,
): Promise<{ name: string; bytes: Uint8Array }> {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 420;
  const c = canvas.getContext("2d")!;
  const watercolor = name === "Watercolor",
    flat = name === "Flat Color";
  const sky = watercolor ? "#d8e1de" : flat ? "#c9b8cb" : "#dfcc9c";
  c.fillStyle = sky;
  c.fillRect(0, 0, 640, 420);
  c.fillStyle = watercolor ? "#9cb6b1" : flat ? "#d98062" : "#6d7773";
  for (let i = 0; i < 7; i++) {
    const x = i * 102 - 35,
      y = 100 + (i % 3) * 30;
    c.globalAlpha = watercolor ? 0.6 : 1;
    c.fillRect(x, y, 82, 290);
    c.strokeStyle = "#333e3b";
    c.lineWidth = flat ? 0 : 3;
    if (!flat) c.strokeRect(x, y, 82, 290);
    for (let r = 0; r < 4; r++)
      for (let col = 0; col < 2; col++) {
        c.fillStyle = "#e7d59b";
        c.fillRect(x + 15 + col * 28, y + 20 + r * 45, 12, 23);
      }
    c.fillStyle = watercolor ? "#9cb6b1" : flat ? "#d98062" : "#6d7773";
  }
  c.globalAlpha = 1;
  c.fillStyle = "#46534d";
  c.fillRect(0, 340, 640, 80);
  c.fillStyle = "#d9e8a5";
  c.fillRect(237, 218, 165, 125);
  c.strokeStyle = "#354b3c";
  c.lineWidth = 5;
  c.strokeRect(237, 218, 165, 125);
  c.beginPath();
  c.moveTo(222, 220);
  c.lineTo(320, 155);
  c.lineTo(417, 220);
  c.closePath();
  c.fill();
  c.stroke();
  c.strokeStyle = "#577f48";
  c.lineWidth = 8;
  c.beginPath();
  c.moveTo(320, 327);
  c.lineTo(320, 260);
  c.stroke();
  c.fillStyle = "#719951";
  c.beginPath();
  c.ellipse(302, 280, 25, 11, 0.4, 0, Math.PI * 2);
  c.ellipse(337, 264, 25, 11, -0.4, 0, Math.PI * 2);
  c.fill();
  const blob = await new Promise<Blob>((resolve) =>
    canvas.toBlob((b) => resolve(b!), "image/png"),
  );
  return {
    name: `${name}-example.png`,
    bytes: new Uint8Array(await blob.arrayBuffer()),
  };
}
