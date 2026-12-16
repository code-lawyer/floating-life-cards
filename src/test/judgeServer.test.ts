import { EventEmitter } from 'node:events';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { afterEach, describe, expect, it, vi } from 'vitest';

// 运行真实中转入口，替换HTTP监听和上游网络，避免测试访问模型服务或真实密钥。
const source = readFileSync(path.resolve('scripts/judge-server.mjs'), 'utf8').replace("import http from 'node:http';", '');

function requestJudge(fetch: typeof globalThis.fetch, options: { origin?: string; address?: string; host?: string; env?: Record<string, string> } = {}) {
  const request = Object.assign(new EventEmitter(), {
    method: 'POST', url: '/judge', headers: { origin: options.origin ?? 'http://localhost:5173', host: options.host ?? 'localhost:8787' },
    socket: { remoteAddress: options.address ?? '127.0.0.1' },
  });
  const response = { writeHead: vi.fn(), end: vi.fn() };
  let handleRequest!: (request: EventEmitter, res: typeof response) => Promise<void>;
  vm.runInNewContext(source, {
    http: { createServer: (handler: typeof handleRequest) => { handleRequest = handler; return { listen() {} }; } },
    process: { env: { LLM_API_KEY: 'test-placeholder', LLM_MODEL: 'test-model', ...options.env } },
    Buffer, AbortController, Error, setTimeout, clearTimeout, fetch,
    console: { log() {} },
  });
  const pending = handleRequest(request, response);
  request.emit('data', Buffer.from('{}'));
  request.emit('end');
  return { pending, response };
}

afterEach(() => vi.useRealTimers());

describe('叙事中转的来源', () => {
  const allowed = [
    ['开发服', 'http://127.0.0.1:5173'],
    ['试玩预览', 'http://localhost:4173'],
    ['游戏桌面窗口', 'app://floating-life-cards'],
    ['Android WebView', 'https://localhost'],
    ['iOS WebView', 'capacitor://localhost'],
  ] as const;

  it.each(allowed)('%s 可以连接回环上的默认中转', async (_name, origin) => {
    const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(new Response('{"choices":[{"message":{"content":"落笔。"}}]}', { status: 200 }));
    const { pending, response } = requestJudge(fetch, { origin });
    await pending;
    expect(fetch).toHaveBeenCalledOnce();
    expect(response.writeHead).toHaveBeenCalledWith(200, expect.objectContaining({ 'Access-Control-Allow-Origin': origin }));
  });

  it.each([
    { origin: '' }, { origin: 'null' },
    { origin: 'app://floating-life-cards', host: 'remote.example:8787' },
    { origin: 'app://floating-life-cards', address: '192.0.2.1' },
    { origin: 'app://floating-life-cards', env: { JUDGE_HOST: '0.0.0.0', JUDGE_ALLOWED_ORIGINS: 'app://floating-life-cards' } },
  ])('缺少可信的本机上下文时禁止桌面来源 %j', async (options) => {
    const fetch = vi.fn<typeof globalThis.fetch>();
    const { pending, response } = requestJudge(fetch, options);
    await pending;
    expect(fetch).not.toHaveBeenCalled();
    expect(response.writeHead).toHaveBeenCalledWith(403, expect.any(Object));
  });

  it('拒绝名单之外的网页来源', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>();
    const { pending, response } = requestJudge(fetch, { origin: 'https://evil.example' });
    await pending;
    expect(fetch).not.toHaveBeenCalled();
    expect(response.end).toHaveBeenCalledWith(JSON.stringify({ error: 'Origin is not allowed. Set JUDGE_ALLOWED_ORIGINS if needed.' }));
  });

  it('公开监听时不再默认放行不透明来源', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>();
    const { pending, response } = requestJudge(fetch, { origin: 'null', env: { JUDGE_HOST: '0.0.0.0' } });
    await pending;
    expect(fetch).not.toHaveBeenCalled();
    expect(response.writeHead).toHaveBeenCalledWith(403, expect.any(Object));
  });

  it('显式名单替换默认名单', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>();
    const { pending, response } = requestJudge(fetch, {
      origin: 'null',
      env: { JUDGE_ALLOWED_ORIGINS: 'http://localhost:5173' },
    });
    await pending;
    expect(fetch).not.toHaveBeenCalled();
    expect(response.writeHead).toHaveBeenCalledWith(403, expect.any(Object));
  });
});

describe('叙事中转的上游生命周期', () => {
  it.each(['响应头', '响应正文'])('等待%s时，8秒截止仍中止请求并释放计时器', async (stage) => {
    vi.useFakeTimers();
    let signal!: AbortSignal;
    let rejectPending!: (error: Error) => void;
    const waitForAbort = () => new Promise<never>((_resolve, reject) => {
      rejectPending = reject;
      signal.addEventListener('abort', () => {
        const err = new Error('upstream timeout');
        err.name = 'AbortError';
        reject(err);
      }, { once: true });
    });
    const fetch = vi.fn<typeof globalThis.fetch>(async (_url, options) => {
      signal = options!.signal!;
      if (stage === '响应头') return waitForAbort();
      const response = new Response();
      response.json = waitForAbort;
      return response;
    });
    const { pending, response } = requestJudge(fetch);
    try {
      await vi.advanceTimersByTimeAsync(7_999);
      expect(response.end).not.toHaveBeenCalled();
      expect(signal.aborted).toBe(false);
      await vi.advanceTimersByTimeAsync(1);
      expect(signal.aborted).toBe(true);
      await pending;
      expect(response.writeHead).toHaveBeenCalledWith(504, expect.any(Object));
      expect(response.end).toHaveBeenCalledWith(JSON.stringify({ error: 'LLM upstream timed out.' }));
      expect(vi.getTimerCount()).toBe(0);
    } finally {
      rejectPending(new Error('test cleanup'));
      await pending;
    }
  });

  it.each([
    { name: '正常返回', status: 200, body: '{"choices":[{"message":{"content":"**完成。**"}}]}', expectedStatus: 200, expectedBody: { text: '完成。' } },
    { name: 'HTTP失败', status: 503, body: '{}', expectedStatus: 502, expectedBody: { error: 'LLM upstream returned 503.' } },
    { name: '正文JSON错误', status: 200, body: '{broken', expectedStatus: 502, expectedBody: { error: 'Judge request failed.' } },
  ])('$name 后释放超时计时器', async ({ status, body, expectedStatus, expectedBody }) => {
    vi.useFakeTimers();
    const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(new Response(body, { status }));
    const { pending, response } = requestJudge(fetch);
    await pending;
    expect(response.writeHead).toHaveBeenCalledWith(expectedStatus, expect.any(Object));
    expect(response.end).toHaveBeenCalledWith(JSON.stringify(expectedBody));
    expect(vi.getTimerCount()).toBe(0);
  });
});
