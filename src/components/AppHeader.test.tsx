import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { AppHeader } from './AppHeader';
import { buildToFirstEncounter } from '../test/storyFixture';

function HeaderHarness({ onWiki = vi.fn(), onReset = vi.fn() }: { onWiki?: () => void; onReset?: () => void }) {
  const [endpoint, setEndpoint] = useState('');
  const state = buildToFirstEncounter(1, 'moderate');
  return <AppHeader state={state} endpoint={endpoint} setEndpoint={setEndpoint} onWiki={onWiki} onReset={onReset} onHelp={vi.fn()} />;
}

describe('AppHeader 顶部栏', () => {
  it('地址草稿在关闭时丢弃，测试只发示例，启用与停用都必须明确选择', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response('{"text":"模拟连接"}'));
    vi.stubGlobal('fetch', fetch);
    const address = 'http://127.0.0.1:8787/judge';
    try {
      render(<HeaderHarness />);
      const settings = () => {
        fireEvent.click(screen.getByRole('button', { name: '设置' }));
        fireEvent.click(screen.getByText(/开发者接入/));
        return screen.getByLabelText('中转端点 URL');
      };
      fireEvent.change(settings(), { target: { value: address } });
      fireEvent.keyDown(document, { key: 'Escape' });
      expect(settings()).toHaveValue('');
      expect(fetch).not.toHaveBeenCalled();
      fireEvent.change(screen.getByLabelText('中转端点 URL'), { target: { value: address } });
      fireEvent.click(screen.getByText('测试端点'));
      expect(await screen.findByText('连接成功。')).toBeVisible();
      expect(JSON.parse(fetch.mock.calls[0][1].body).chapter).toBe('连接测试');
      expect(screen.getByText('默认 · 离线叙事')).toBeVisible();
      fireEvent.click(screen.getByText('本次启用自定义叙事'));
      expect(settings()).toHaveValue(address);
      expect(screen.getByText('自定义叙事已启用')).toBeVisible();
      fireEvent.click(screen.getByText('停用并清除地址'));
      expect(settings()).toHaveValue('');
      expect(fetch).toHaveBeenCalledOnce();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('展示四项正向资源（心气/余钱/人情/精力）及规则百科入口', () => {
    const onWiki = vi.fn();
    render(<HeaderHarness onWiki={onWiki} />);

    expect(screen.getByText('心气')).toBeInTheDocument();
    expect(screen.getByText('余钱')).toBeInTheDocument();
    expect(screen.getByText('人情')).toBeInTheDocument();
    expect(screen.getByText('精力')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '规则百科' }));
    expect(onWiki).toHaveBeenCalledTimes(1);
  });

  it('可打开设置弹窗并支持关闭', () => {
    render(<HeaderHarness />);

    fireEvent.click(screen.getByRole('button', { name: '设置' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '关闭设置' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
