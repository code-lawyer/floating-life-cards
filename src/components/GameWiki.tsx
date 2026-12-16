import { useState } from 'react';
import { DialogShell } from './DialogShell';
import { FAMILY_TIERS, MARKS, ORIGIN_CONFIGS, WORLD_CLIMATES } from '../game/content';
import { ARCHETYPES, STARTING_IDENTITIES } from '../game/identities';
import { RESOURCE_KEYS, RESOURCE_META } from '../game/presentation';

type WikiTab = 'overview' | 'counter' | 'resources' | 'origins' | 'passives';

const WIKI_TABS: Array<{ id: WikiTab; label: string }> = [
  { id: 'overview', label: '核心玩法' },
  { id: 'counter', label: '牌力克制' },
  { id: 'resources', label: '四项资源' },
  { id: 'origins', label: '出身与格局' },
  { id: 'passives', label: '气候与状态' },
];

export function GameWiki({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState<WikiTab>('overview');

  return (
    <DialogShell className="wiki-panel" labelledBy="wiki-title" onClose={onClose}>
      <header className="wiki-header">
        <div>
          <p className="eyebrow">规则百科</p>
          <h2 id="wiki-title">《浮生牌局》说明手册</h2>
        </div>
        <button type="button" data-autofocus onClick={onClose} aria-label="关闭规则百科">关闭</button>
      </header>

      <nav className="wiki-tabs" aria-label="百科目录">
        {WIKI_TABS.map((item) => (
          <button
            type="button"
            key={item.id}
            aria-pressed={tab === item.id}
            className={tab === item.id ? 'is-active' : ''}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <div className="wiki-body">
        {tab === 'overview' && (
          <section className="wiki-section">
            <h3>一句话看懂整个游戏</h3>
            <p>你从 0 岁家境出发，走过 10 站童年攒下自己的记忆牌，18 岁定型起手格局，随后进入五场成年牌局与人生事件。对局只有两套核心规则：<strong>牌力克制</strong> 与 <strong>被动效果</strong>。</p>
            <dl className="wiki-list">
              <div>
                <dt>唯一算分公式</dt>
                <dd>最终得分 = 牌面牌力 ± 克制修正（+2 / 0 / −1） ± 当前生效被动合计</dd>
              </div>
              <div>
                <dt>每轮怎么出牌</dt>
                <dd>每轮系统自动从你的记忆牌库发出 3 张手牌，直接点选 1 张回应当前世界牌。</dd>
              </div>
              <div>
                <dt>胜、平、负的结果</dt>
                <dd>胜出：推进局面进度（赢越多推进越快）；平局：推进 +1，精力 −1；失手：心气 −1（落后 ≥ 3 扣 2 点），另按世界牌做法扣 1 点对应资源（行动扣精力、洞察扣余钱、共情扣人情）。</dd>
              </div>
              <div>
                <dt>章节结案与妥协</dt>
                <dd>回合内攒满进度为「正面越过」；回合用尽时进度达 60% 及以上为「带代价妥协」，勉强接住局面但额外消耗 1 点精力（若因此归零则本局失败）；不足 60% 则为「未能越过」。</dd>
              </div>
              <div>
                <dt>换手与止损</dt>
                <dd>每场限 1 次「换一手」（通常精力 −1）。正式故事第 2 轮起可「体面止损」，恢复 1 点精力（最高 9 点）并换轨离场。</dd>
              </div>
            </dl>
          </section>
        )}

        {tab === 'counter' && (
          <section className="wiki-section">
            <h3>三式牌力克制</h3>
            <p>所有记忆牌与世界牌都属于「行动」「洞察」「共情」之一，三者循环克制：</p>
            <div className="wiki-counter-chain">
              <span>行动 胜 洞察</span>
              <span>洞察 胜 共情</span>
              <span>共情 胜 行动</span>
            </div>
            <dl className="wiki-list">
              <div><dt>克制对方</dt><dd>我方最终牌力 +2</dd></div>
              <div><dt>相同做法</dt><dd>正面对拼，无克制加减（+0）</dd></div>
              <div><dt>被对方克制</dt><dd>我方最终牌力 −1</dd></div>
            </dl>
            <p className="wiki-note">无需背诵：每张手牌底部已直接标明「克制 +2 / 同型 / 受制 −1」与最终预计得分。</p>
          </section>
        )}

        {tab === 'resources' && (
          <section className="wiki-section">
            <h3>四项资源与失败条件</h3>
            <p>四项资源上限均为 9。童年每项至少保留 1 点。18 岁结束成长时，心气不足 4 点会补到 4，精力不足 5 点会补到 5。</p>
            <p><strong>进入成年后，任意一项掉到 0，本局立刻失败并提前结卷。</strong></p>
            <dl className="wiki-list">
              {RESOURCE_KEYS.map((key) => (
                <div key={key}>
                  <dt>{RESOURCE_META[key].label}（0 归零 → {RESOURCE_META[key].failTitle}）</dt>
                  <dd>{RESOURCE_META[key].hint}</dd>
                </div>
              ))}
            </dl>
            <p className="wiki-note">每完成一章及其后的生活事件进入下一章前，系统会自动休整（基础恢复：心气 +1、精力 +2，同时计入出身与状态被动）。</p>
          </section>
        )}

        {tab === 'origins' && (
          <section className="wiki-section">
            <h3>三种出身（起步资源 + 永久出身被动）</h3>
            <dl className="wiki-list">
              {FAMILY_TIERS.map((tier) => {
                const cfg = ORIGIN_CONFIGS[tier];
                return (
                  <div key={tier}>
                    <dt>{cfg.tierLabel} · 被动「{cfg.passiveTitle}」</dt>
                    <dd>
                      起步：心气 {cfg.initialResources.heart} / 余钱 {cfg.initialResources.money} / 人情 {cfg.initialResources.bonds} / 精力 {cfg.initialResources.energy}。
                      被动效果：{cfg.passiveText}
                    </dd>
                  </div>
                );
              })}
            </dl>
            <h3>九种成年起手格局（3 种出身 × 3 种身份）</h3>
            <dl className="wiki-list">
              {FAMILY_TIERS.flatMap((tier) => STARTING_IDENTITIES.map((identity) => {
                const archetype = ARCHETYPES[`${tier}__${identity.id}`];
                return (
                  <div key={archetype.id}>
                    <dt>{ORIGIN_CONFIGS[tier].tierLabel} × {identity.title}：{archetype.title}</dt>
                    <dd>格局被动「{archetype.passiveTitle}」：{archetype.passiveText}</dd>
                  </div>
                );
              }))}
            </dl>
          </section>
        )}

        {tab === 'passives' && (
          <section className="wiki-section">
            <h3>时代气候（每章随机 1 条）</h3>
            <dl className="wiki-list">
              {WORLD_CLIMATES.map((climate) => (
                <div key={climate.id}>
                  <dt>{climate.title}</dt>
                  <dd>{climate.description}</dd>
                </div>
              ))}
            </dl>
            <h3>成年人生状态（Buff / Debuff）</h3>
            <dl className="wiki-list">
              {Object.values(MARKS).map((mark) => (
                <div key={mark.id}>
                  <dt>{mark.title}</dt>
                  <dd>{mark.description}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}
      </div>
    </DialogShell>
  );
}
