import type Konva from "konva";
export function bindSceneSelection(
  stage: Konva.Stage,
  onSelect: (frame: string, text?: string) => void,
) {
  stage.on("click tap", (e) => {
    let node: Konva.Node = e.target;
    while (node && !node.getAttr("frameId") && node !== stage)
      node = node.parent!;
    const id = node?.getAttr("frameId");
    if (id) onSelect(id, node?.getAttr("textId"));
  });
}
