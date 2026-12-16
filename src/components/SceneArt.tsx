import { useId } from 'react';
import { artSource } from './artSource';
import { ART_HEIGHT, ART_WIDTH, getSceneVisual, type SceneVisual, type StaticSceneVisualId } from '../game/visuals';

// Mask only the joins inside painted triptychs. All three panels scale as one.
function PanelMask({ id, cuts }: { id: string; cuts: readonly [number, number] }) {
  const [left, right] = cuts;
  const inset = 16;
  return (
    <svg width="0" height="0" className="scene-art__mask" focusable="false">
      <defs>
        <clipPath id={id} clipPathUnits="objectBoundingBox">
          {[[0, left - inset], [left + inset, right - inset], [right + inset, ART_WIDTH]].map(([start, end]) => (
            <rect key={start} x={start / ART_WIDTH} y="0" width={(end - start) / ART_WIDTH} height="1"
              rx={32 / ART_WIDTH} ry={32 / ART_HEIGHT} />
          ))}
        </clipPath>
      </defs>
    </svg>
  );
}

export function SceneArt({ id, visual: suppliedVisual, className = '' }: { id?: StaticSceneVisualId; visual?: SceneVisual; className?: string }) {
  const maskId = useId();
  const visual = suppliedVisual ?? (id ? getSceneVisual(id) : null);
  if (!visual) throw new Error('SceneArt 需要 id 或 visual');

  return (
    <figure className={`scene-art scene-art--${visual.tone} ${className}`} data-visual-id={visual.id} aria-hidden="true">
      {visual.panelCuts && <PanelMask id={maskId} cuts={visual.panelCuts} />}
      <img
        src={artSource(visual.src)}
        alt=""
        width={ART_WIDTH}
        height={ART_HEIGHT}
        decoding="async"
        style={visual.panelCuts ? { clipPath: `url(#${maskId})` } : undefined}
      />
      <figcaption className="visually-hidden">{visual.caption}</figcaption>
    </figure>
  );
}
