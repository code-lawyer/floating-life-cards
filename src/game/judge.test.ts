import { afterEach, describe, expect, it, vi } from 'vitest';
import { requestJudgeNarration } from './judge';

const REQUEST = {
  chapter: '没有经验的人',
  situation: '面试官要求证明自己。',
  card: { title: '不藏的试卷', memory: '先承担，再解释。', approach: '行动' as const },
  intent: { title: '资历门槛', text: '规章挡住故事。', approach: '洞察' as const },
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('可选叙事裁判', () => {
  it('仅允许 HTTPS 或本机 HTTP，不携带凭据、来源页面地址或跟随重定向', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response('{"text":"一段话"}'));
    vi.stubGlobal('fetch', fetch);
    const invalid = ['file:///judge', 'relative', 'http://example.com', 'https://user:secret@example.com', 'https://example.com/?key=test', 'https://example.com/#fragment'];
    expect(await Promise.all(invalid.map((address) => requestJudgeNarration(address, REQUEST)))).toEqual(invalid.map(() => null));
    expect(fetch).not.toHaveBeenCalled();
    expect(await requestJudgeNarration('http://localhost:8787/judge', REQUEST)).toBe('一段话');
    expect(fetch).toHaveBeenCalledWith('http://localhost:8787/judge', expect.objectContaining({
      credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer',
    }));
  });

  it('空端点直接使用本地裁判', async () => {
    expect(await requestJudgeNarration('', REQUEST)).toBeNull();
  });

  it('清理远程端点返回的 Markdown 控制符', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ text: '**你把试卷放到桌上。**\n世界停了一秒。' }),
    }));
    expect(await requestJudgeNarration('https://judge.example', REQUEST)).toBe('你把试卷放到桌上。   世界停了一秒。');
  });

  it('远程错误会无缝退回本地文案', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    expect(await requestJudgeNarration('https://judge.example', REQUEST)).toBeNull();
  });

  it('已取消的出牌请求不访问端点', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    const controller = new AbortController();
    controller.abort();
    expect(await requestJudgeNarration('https://judge.example', REQUEST, controller.signal)).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });

  it.each(['离开牌局', '五秒超时'])('%s 会中止网络请求并释放计时器', async (reason) => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', vi.fn((_url: string, options: RequestInit) => new Promise((_resolve, reject) => {
      options.signal!.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')), { once: true });
    })));
    const controller = new AbortController();
    const pending = requestJudgeNarration('https://judge.example', REQUEST, controller.signal);
    if (reason === '离开牌局') controller.abort();
    else await vi.advanceTimersByTimeAsync(5000);
    expect(await pending).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });
});
