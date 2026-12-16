import { MAX_RESOURCE } from '../game/constants';
import { RESOURCE_KEYS, RESOURCE_META } from '../game/presentation';
import type { GameState } from '../game/types';

export function ResourceStrip({ state }: { state: GameState }) {
  return (
    <dl className="resource-strip" aria-label="当前四项资源">
      {RESOURCE_KEYS.map((key) => {
        const value = state.resources[key];
        const low = value <= 2;
        const critical = value <= 1;
        return (
          <div
            className={`resource ${critical ? 'resource--danger' : low ? 'resource--warn' : ''}`}
            key={key}
            title={RESOURCE_META[key].hint}
          >
            <dt>{RESOURCE_META[key].label}</dt>
            <dd>
              <strong>{value}</strong>
              <span>/{MAX_RESOURCE}</span>
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
