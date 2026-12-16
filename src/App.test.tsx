import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { createGame, reduceGame } from './game/game';
import { loadGame, saveGame } from './game/persistence';
import { simulateStory } from './game/storySimulation';
import { buildToFirstEncounter } from './test/storyFixture';
import * as visuals from './game/visuals';

describe('《浮生牌局 v3.0》主流程集成测试', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('临时进度遇到清除失败时保留关闭警告、下载和重试本页的入口', () => {
    saveGame(reduceGame(createGame(7), { type: 'BEGIN' }));
    render(<App />);
    fireEvent.click(screen.getByText('继续这一段人生'));
    const set = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('full'); });
    const remove = vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => { throw new Error('locked'); });
    try {
      fireEvent.click(screen.getByRole('button', { name: /开始成长/ }));
      fireEvent.click(screen.getByRole('button', { name: '重开' }));
      fireEvent.click(screen.getByText('确认重开'));
      expect(screen.getByRole('alert')).toHaveTextContent('清除失败');
      expect(screen.getByRole('alert')).toHaveTextContent('仅在本页');
      expect(screen.getByText('下载本页存档')).toBeVisible();
      const event = new Event('beforeunload', { cancelable: true });
      window.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
      expect(loadGame()?.phase).toBe('origin');
    } finally {
      set.mockRestore();
      remove.mockRestore();
    }
    fireEvent.click(screen.getByText('保存本页进度'));
    expect(loadGame()?.phase).toBe('growth');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('继续旧版 v9 时不把资源边界上的名义变化当成实得', () => {
    const birth = reduceGame(createGame(1), { type: 'BEGIN' });
    const first = reduceGame(birth, { type: 'ACCEPT_ORIGIN' });
    const choice = reduceGame(first, { type: 'CHOOSE_GROWTH', choiceId: '7a' });
    const old = JSON.parse(JSON.stringify(choice));
    delete old.growthResult.changesApplied;
    old.resources.energy = 1;
    old.growthResult.changes.energy = -1;
    localStorage.setItem('floating-life-cards.save.v9', JSON.stringify(old));
    render(<App />);
    fireEvent.click(screen.getByText('继续这一段人生'));
    expect(screen.getByText('精力 保底 1')).toBeVisible();
    expect(localStorage.getItem('floating-life-cards.save.v9')).toEqual(JSON.stringify(old));
  });

  it('满精力时不承诺体面止损会多恢复一点，确认页也一致', () => {
    let state = buildToFirstEncounter(3);
    state = reduceGame(state, { type: 'PLAY_CARD', cardId: state.encounter!.hand[0]! });
    saveGame({ ...state, resources: { ...state.resources, energy: 9 } });
    render(<App />);
    fireEvent.click(screen.getByText('继续这一段人生'));
    fireEvent.click(screen.getByRole('button', { name: /体面止损.*已达上限/ }));
    expect(screen.getByRole('alert')).toHaveTextContent('精力已达上限');
    fireEvent.click(screen.getByText('确认止损'));
    expect(loadGame()?.resources.energy).toBe(9);
  });

  it('无法访问存储与锁时仍能玩，权限恢复后可保存，离开前提示未写入', () => {
    const fail = () => { throw new DOMException('not allowed', 'SecurityError'); };
    const storage = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(fail);
    const previous = Object.getOwnPropertyDescriptor(navigator, 'locks');
    Object.defineProperty(navigator, 'locks', { configurable: true, get: fail });
    try {
      render(<App />);
      expect(screen.getByRole('alert')).toHaveTextContent('无法读取');
      fireEvent.click(screen.getByText('登记出生'));
      expect(screen.getByRole('alert')).toHaveTextContent('仅在本页');
      const event = new Event('beforeunload', { cancelable: true });
      window.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
    } finally {
      storage.mockRestore();
      if (previous) Object.defineProperty(navigator, 'locks', previous);
      else Reflect.deleteProperty(navigator, 'locks');
    }
    fireEvent.click(screen.getByText('重试保存'));
    expect(loadGame()?.phase).toBe('origin');
  });

  it('渲染异常也能在本机保留原档并返回可用页面', () => {
    const birth = reduceGame(createGame(1), { type: 'BEGIN' });
    saveGame(birth);
    const progress = reduceGame(birth, { type: 'ACCEPT_ORIGIN' });
    saveGame(progress);
    const art = vi.spyOn(visuals, 'getGrowthSceneVisual').mockImplementation(() => { throw new Error('test art failure'); });
    const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      render(<App />);
      fireEvent.click(screen.getByText('继续这一段人生'));
      expect(screen.getByText('这一页暂时打不开')).toBeVisible();
      expect(loadGame()).toEqual(progress);
      fireEvent.click(screen.getByText('恢复上一份进度'));
      expect(screen.getByRole('heading', { name: /人生起点/ })).toBeVisible();
      expect(loadGame()).toEqual(birth);
    } finally {
      art.mockRestore();
      errors.mockRestore();
    }
  });

  it('标题和结局覆盖前都要确认，取消或写入失败仍能继续原档', () => {
    const ending = simulateStory(3).state;
    saveGame(ending);
    render(<App />);
    fireEvent.click(screen.getByText('重新登记出生'));
    fireEvent.click(screen.getByText('继续当前人生'));
    expect(loadGame()).toEqual(ending);
    fireEvent.click(screen.getByText('继续这一段人生'));
    fireEvent.click(screen.getByText('再活一次'));
    expect(screen.getByRole('dialog')).toBeVisible();
    const denied = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('quota'); });
    try {
      fireEvent.click(screen.getByText('确认重开'));
      expect(screen.getByRole('alert')).toHaveTextContent('保存失败');
      expect(loadGame()).toEqual(ending);
    } finally {
      denied.mockRestore();
    }
    fireEvent.click(screen.getByText('重试保存'));
    expect(loadGame()?.phase).toBe('origin');
  });

  it('显示最近成功的位置，恢复写入时能保存内存中的新进度', () => {
    const birth = reduceGame(createGame(1), { type: 'BEGIN' });
    saveGame(reduceGame(birth, { type: 'ACCEPT_ORIGIN' }));
    render(<App />);
    fireEvent.click(screen.getByText('继续这一段人生'));
    const denied = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('quota'); });
    try {
      fireEvent.click(screen.getByText('先逐行订正错题再签字'));
      expect(screen.getByRole('alert')).toHaveTextContent('7 岁');
      expect(loadGame()?.phase).toBe('growth');
    } finally {
      denied.mockRestore();
    }
    fireEvent.click(screen.getByText('重试保存'));
    expect(loadGame()?.phase).toBe('growth-result');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('损坏时只在明确选择后恢复上一份有效存档，原始文件可先下载', () => {
    const birth = reduceGame(createGame(1), { type: 'BEGIN' });
    saveGame(birth);
    saveGame(reduceGame(birth, { type: 'ACCEPT_ORIGIN' }));
    localStorage.setItem('floating-life-cards.save.v9', '{broken');
    render(<App />);
    expect(screen.queryByText('继续这一段人生')).toBeNull();
    expect(screen.getByText('下载原始存档')).toBeVisible();
    expect(localStorage.getItem('floating-life-cards.save.v9')).toBe('{broken');
    fireEvent.click(screen.getByText('恢复上一份进度'));
    expect(loadGame()).toEqual(birth);
    expect(screen.getByRole('heading', { name: /人生起点/ })).toBeVisible();
  });

  it('从标题登记出生，可切换三种家境并直接进入童年 10 站', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: '登记出生' }));
    expect(screen.getByRole('heading', { name: /人生起点/ })).toBeInTheDocument();

    const tierButtons = screen.getAllByRole('button').filter((btn) => btn.classList.contains('tier-card'));
    fireEvent.click(tierButtons[0]!);
    expect(screen.getByRole('heading', { name: '人生起点：富贵之家' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '收下「富贵之家」，开始成长' }));
    expect(screen.getByRole('heading', { name: '第一张要签字的卷子' })).toBeInTheDocument();
  });

  it('可随时打开规则百科 Wiki 并切换目录标签', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: '规则百科' }));
    expect(screen.getByRole('heading', { name: '《浮生牌局》说明手册' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '牌力克制' }));
    expect(screen.getByText('行动 胜 洞察')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '四项资源' }));
    expect(screen.getByText(/心气（0 归零/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '关闭规则百科' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('18 岁揭晓 3×3 格局后无需繁琐配牌，一步直入成年第 1 章 3 张手牌对局', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: '登记出生' }));
    fireEvent.click(screen.getByRole('button', { name: /收下「.*」，开始成长/ }));

    for (let i = 0; i < 10; i += 1) {
      const choices = screen.getAllByRole('button').filter((btn) => btn.classList.contains('choice'));
      fireEvent.click(choices[0]!);
      fireEvent.click(screen.getByRole('button', { name: /继续成长|十八岁：揭晓成年起手格局/ }));
    }

    expect(screen.getByRole('button', { name: '进入成年牌局' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '进入成年牌局' }));

    expect(screen.getByText('当前生效被动')).toBeInTheDocument();
    const handCards = screen.getAllByRole('button').filter((btn) => btn.classList.contains('life-card'));
    expect(handCards).toHaveLength(3);
  });
});
