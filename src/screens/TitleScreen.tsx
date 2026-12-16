import { STARTING_IDENTITIES } from '../game/identities';
import type { StartingIdentityId } from '../game/types';

export function TitleScreen({
  hasSave,
  showPlaytestEntry,
  onStart,
  onContinue,
  onWiki,
  onStartPrototype,
}: {
  hasSave: boolean;
  showPlaytestEntry: boolean;
  onStart: () => void;
  onContinue: () => void;
  onWiki: () => void;
  onStartPrototype: (identityId: StartingIdentityId) => void;
}) {
  return (
    <main className={`title-screen ${showPlaytestEntry ? 'title-screen--playtest' : ''}`}>
      <img className="title-key-art" src="./art/title-key-art-v1.webp" alt="" decoding="async" />
      <div className="title-stage">
        <p className="eyebrow">人生选择与克制卡牌</p>
        <h1>浮生<br />牌局</h1>
        <p className="title-screen__thesis">
          从零岁家境出发，走过童年十站与五场成年风浪。用牌力克制与一路攒下的被动，守住心气、余钱、人情与精力。
        </p>

        <div className="title-actions">
          {hasSave && (
            <button type="button" className="primary-button" onClick={onContinue}>继续这一段人生</button>
          )}
          <button type="button" className={hasSave ? 'secondary-button' : 'primary-button'} onClick={onStart}>
            {hasSave ? '重新登记出生' : '登记出生'}
          </button>
          <button type="button" className="text-button" onClick={onWiki}>规则百科</button>
        </div>

        {showPlaytestEntry && (
          <section className="prototype-entry" aria-label="成年单章试玩入口">
            <p className="eyebrow">试玩直达</p>
            <div>
              {STARTING_IDENTITIES.map((identity) => (
                <button type="button" key={identity.id} onClick={() => onStartPrototype(identity.id)}>
                  <b>{identity.title}</b>
                  <span>{identity.passiveText}</span>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
