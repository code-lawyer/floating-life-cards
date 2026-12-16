import type { AdultMark } from '../game/types';

export function LifeMarkTag({ mark, verbose = false }: { mark: AdultMark; verbose?: boolean }) {
  return (
    <span className={`life-mark life-mark--${mark.tone}`}>
      <b>{mark.title}</b>
      {verbose && <span>{mark.description}</span>}
    </span>
  );
}
