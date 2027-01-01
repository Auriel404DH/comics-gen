import { useRef } from "react";
import type { Asset } from "../../shared/model";
import {
  letteringSvg,
  visibleTextLayers,
  type PageLettering,
  type TextLayer,
} from "../../shared/pageLettering";

export function LetteringImage({
  page,
  asset,
}: {
  page: PageLettering;
  asset: Asset;
}) {
  if (!visibleTextLayers(page).length) return null;
  return (
    <img
      className="lettering-art"
      alt="Текстовый слой страницы"
      draggable={false}
      src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(letteringSvg(page, asset.width, asset.height))}`}
    />
  );
}
export function TextLayerOverlay({
  page,
  asset,
  selectedId,
  onSelect,
  onChange,
  editing,
}: {
  page: PageLettering;
  asset: Asset;
  selectedId?: string;
  onSelect: (id: string) => void;
  onChange: (layer: TextLayer) => void;
  editing: boolean;
}) {
  const start = useRef<
    { x: number; y: number; region: TextLayer["region"] } | undefined
  >(undefined);
  const layers = visibleTextLayers(page);
  const updatePosition = (layer: TextLayer, x: number, y: number) =>
    onChange({
      ...layer,
      region: {
        ...layer.region,
        x: Math.max(0, Math.min(1 - layer.region.width, x)),
        y: Math.max(0, Math.min(1 - layer.region.height, y)),
      },
    });
  return (
    <>
      <LetteringImage page={page} asset={asset} />
      {!editing && (
        <div className="lettering-handles">
          {layers.map((layer, index) => (
            <button
              key={layer.id}
              className={`lettering-handle${layer.id === (selectedId ?? layers[0]?.id) ? " selected" : ""}`}
              aria-label={`Переместить надпись ${index + 1}`}
              aria-pressed={layer.id === (selectedId ?? layers[0]?.id)}
              style={{
                left: `${layer.region.x * 100}%`,
                top: `${layer.region.y * 100}%`,
                width: `${layer.region.width * 100}%`,
                height: `${layer.region.height * 100}%`,
              }}
              onPointerDown={(event) => {
                if (event.button !== 0) return;
                event.stopPropagation();
                onSelect(layer.id);
                start.current = {
                  x: event.clientX,
                  y: event.clientY,
                  region: layer.region,
                };
                event.currentTarget.setPointerCapture(event.pointerId);
              }}
              onPointerMove={(event) => {
                if (!start.current) return;
                const bounds =
                  event.currentTarget.parentElement!.getBoundingClientRect();
                updatePosition(
                  layer,
                  start.current.region.x +
                    (event.clientX - start.current.x) / bounds.width,
                  start.current.region.y +
                    (event.clientY - start.current.y) / bounds.height,
                );
              }}
              onPointerUp={() => {
                start.current = undefined;
              }}
              onPointerCancel={() => {
                start.current = undefined;
              }}
              onKeyDown={(event) => {
                const moves: Record<string, [number, number]> = {
                  ArrowLeft: [-1, 0],
                  ArrowRight: [1, 0],
                  ArrowUp: [0, -1],
                  ArrowDown: [0, 1],
                };
                const delta = moves[event.key];
                if (!delta) return;
                event.preventDefault();
                onSelect(layer.id);
                const step = event.shiftKey ? 0.05 : 0.01;
                updatePosition(
                  layer,
                  layer.region.x + delta[0] * step,
                  layer.region.y + delta[1] * step,
                );
              }}
            />
          ))}
        </div>
      )}
    </>
  );
}
