import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from './App';

describe('《浮生牌局 v3.0》主流程集成测试', () => {
  beforeEach(() => {
    localStorage.clear();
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
