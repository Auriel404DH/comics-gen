import { ImageRegion } from "./ImageRegion";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Asset, Visual } from "../../shared/model";
import {
  comparisonPan,
  comparisonPoint,
  comparisonRegion,
  type ComparisonPoint,
  type ComparisonRegion,
  type ComparisonSize,
} from "../../shared/versionComparison";
import { useAsset } from "../frames/useAsset";
import { LetteringImage } from "./TextLayerOverlay";

export type ComparisonImage = {
  asset: Asset;
  version: Visual["versions"][number];
  label: string;
};
function ComparisonSheet({
  image,
  showText,
  errorTarget,
}: {
  image: ComparisonImage;
  showText: boolean;
  errorTarget: HTMLElement | null;
}) {
  const [error, setError] = useState<unknown>();
  const src = useAsset(image.asset, setError);
  useEffect(() => setError(undefined), [image.asset.id, image.asset.path]);
  if (error)
    return errorTarget
      ? createPortal(
          <p className="error comparison-error" role="alert">
            Не удалось прочитать {image.label}: {String(error)}
          </p>,
          errorTarget,
        )
      : null;
  return (
    <div
      className="comparison-sheet"
      style={{ aspectRatio: `${image.asset.width}/${image.asset.height}` }}
    >
      {src ? (
        <img src={src} alt={`Изображение ${image.label}`} draggable={false} />
      ) : (
        <p role="status">Загрузка {image.label}…</p>
      )}
      {src && showText && (
        <LetteringImage page={image.version} asset={image.asset} />
      )}
    </div>
  );
}

export function ComparisonViewport({
  images,
  visible,
  aspect,
  zoom,
  pan,
  onPan,
  region,
  onRegion,
  selecting,
  isolate,
  showText,
  onSize,
  onToggle,
  label,
}: {
  images: ComparisonImage[];
  visible: number;
  aspect: number;
  zoom: number;
  pan: ComparisonPoint;
  onPan: (pan: ComparisonPoint) => void;
  region?: ComparisonRegion;
  onRegion: (region: ComparisonRegion) => void;
  selecting: boolean;
  isolate: boolean;
  showText: boolean;
  onSize: (size: ComparisonSize) => void;
  onToggle?: () => void;
  label: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const errors = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 800, height: 450 });
  const start = useRef<
    | { pointer: ComparisonPoint; pan: ComparisonPoint; image: ComparisonPoint }
    | undefined
  >(undefined);
  const position = comparisonPan(pan, zoom, aspect, size);
  useEffect(() => {
    const element = ref.current!;
    const update = () => {
      const bounds = element.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      const next = { width: bounds.width, height: bounds.height };
      setSize(next);
      onSize(next);
    };
    const observer = new ResizeObserver(update);
    observer.observe(element);
    update();
    return () => observer.disconnect();
  }, [onSize]);
  const localPoint = (event: React.PointerEvent<HTMLDivElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
  };
  return (
    <div
      className="comparison-viewport"
      ref={ref}
      role="group"
      tabIndex={0}
      aria-label={label}
      style={{ cursor: selecting ? "crosshair" : "grab" }}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.currentTarget.focus();
        const pointer = localPoint(event);
        start.current = {
          pointer,
          pan: position,
          image: comparisonPoint(pointer, position, zoom, aspect, size),
        };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        if (!start.current) return;
        const point = localPoint(event);
        if (selecting) {
          const area = comparisonRegion(
            start.current.image,
            comparisonPoint(point, position, zoom, aspect, size),
          );
          if (area.width >= 0.01 && area.height >= 0.01) onRegion(area);
        } else
          onPan(
            comparisonPan(
              {
                x:
                  start.current.pan.x +
                  (point.x - start.current.pointer.x) / size.width,
                y:
                  start.current.pan.y +
                  (point.y - start.current.pointer.y) / (size.width * aspect),
              },
              zoom,
              aspect,
              size,
            ),
          );
      }}
      onPointerUp={() => {
        start.current = undefined;
      }}
      onPointerCancel={() => {
        start.current = undefined;
      }}
      onKeyDown={(event) => {
        if (
          (event.key === " " || event.key.toLowerCase() === "b") &&
          onToggle
        ) {
          event.preventDefault();
          onToggle();
          return;
        }
        const directions: Record<string, ComparisonPoint> = {
          ArrowLeft: { x: 0.05, y: 0 },
          ArrowRight: { x: -0.05, y: 0 },
          ArrowUp: { x: 0, y: 0.05 },
          ArrowDown: { x: 0, y: -0.05 },
        };
        const delta = directions[event.key];
        if (!delta) return;
        event.preventDefault();
        onPan(
          comparisonPan(
            { x: position.x + delta.x, y: position.y + delta.y },
            zoom,
            aspect,
            size,
          ),
        );
      }}
    >
      <div
        className="comparison-world"
        data-pan={`${position.x},${position.y}`}
        data-zoom={zoom}
        style={{
          aspectRatio: `1/${aspect}`,
          transform: `translate(${position.x * 100}%,${position.y * 100}%) scale(${zoom})`,
          clipPath:
            isolate && region
              ? `inset(${region.y * 100}% ${(1 - region.x - region.width) * 100}% ${(1 - region.y - region.height) * 100}% ${region.x * 100}%)`
              : undefined,
        }}
      >
        {images.map((image, index) => (
          <div
            key={image.label}
            className="comparison-image"
            aria-hidden={index !== visible}
            style={{ visibility: index === visible ? "visible" : "hidden" }}
          >
            <ComparisonSheet
              image={image}
              showText={showText}
              errorTarget={errors.current}
            />
          </div>
        ))}
        {region && (
          <ImageRegion className="comparison-region" region={region} />
        )}
      </div>
      <div className="comparison-errors" ref={errors} />
    </div>
  );
}
