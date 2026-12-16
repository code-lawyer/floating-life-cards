import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { AppHeader } from './AppHeader';
import { buildToFirstEncounter } from '../test/storyFixture';

function HeaderHarness({ onWiki = vi.fn(), onReset = vi.fn() }: { onWiki?: () => void; onReset?: () => void }) {
  const [endpoint, setEndpoint] = useState('');
  const state = buildToFirstEncounter(1, 'moderate');
  return <AppHeader state={state} endpoint={endpoint} setEndpoint={setEndpoint} onWiki={onWiki} onReset={onReset} />;
}

describe('AppHeader 顶部栏', () => {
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
