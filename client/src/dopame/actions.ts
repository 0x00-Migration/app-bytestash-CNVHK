// Dopame: the system agent calls these declared actions instead of clicking through the UI.
// They are listed in acde.config.jsonc under "actions" and registered here with acde:actions.
//
// The module is imported from main.tsx and is a no-op in a plain browser (no acde:actions there),
// which keeps the same bundle usable for both `vite build` and the Dopame runtime.
import type { ActionCall } from 'acde:actions';

type Json = Record<string, unknown>;
type ActionResult = { ok: true; output?: unknown } | { error: { code: string; message: string } };

async function callApi(path: string, init: RequestInit = {}): Promise<Json> {
  const response = await fetch(path, {
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json', ...(init.headers || {}) },
    ...init,
  });
  const text = await response.text();
  let body: Json | null = null;
  try {
    body = text ? (JSON.parse(text) as Json) : null;
  } catch {
    body = { raw: text };
  }
  if (!response.ok) {
    const message = (body && (body.error as string)) || response.statusText;
    throw new Error(`${response.status} ${message}`);
  }
  return body || {};
}

function fileNameFor(language: string): string {
  const extensions: Record<string, string> = {
    python: 'py',
    javascript: 'js',
    typescript: 'ts',
    sql: 'sql',
    bash: 'sh',
    shell: 'sh',
    json: 'json',
    yaml: 'yaml',
    html: 'html',
    css: 'css',
    go: 'go',
    rust: 'rs',
    java: 'java',
    csharp: 'cs',
    cpp: 'cpp',
    c: 'c',
    php: 'php',
    ruby: 'rb',
    markdown: 'md',
    plaintext: 'txt',
  };
  return `snippet.${extensions[language] || 'txt'}`;
}

export async function registerDopameActions(): Promise<void> {
  let actions;
  try {
    actions = (await import(/* @vite-ignore */ 'acde:actions')).actions;
  } catch {
    return; // not running inside Dopame
  }
  if (!actions) return;

  actions.handle('create_snippet', async (args: Json, call: ActionCall): Promise<ActionResult> => {
    const title = String(args.title ?? '').trim();
    const code = String(args.code ?? '');
    if (!title) return { error: { code: 'bad_args', message: '缺少片段标题（title）。' } };
    if (!code.trim()) return { error: { code: 'bad_args', message: '缺少代码内容（code）。' } };

    const language = String(args.language ?? 'plaintext');
    const fileName = String(args.file_name ?? fileNameFor(language));
    const description = String(args.description ?? '');
    const categories = Array.isArray(args.categories)
      ? args.categories.map((category) => String(category).trim().toLowerCase()).filter(Boolean)
      : [];

    call.progress(0.2, '正在创建片段');
    try {
      const snippet = await callApi('/api/snippets', {
        method: 'POST',
        body: JSON.stringify({
          title: title.slice(0, 255),
          description,
          categories,
          fragments: [{ file_name: fileName, code, language, position: 0 }],
          is_public: 0,
          is_pinned: 0,
          is_favorite: 0,
        }),
        signal: call.signal,
      });
      call.progress(1, '片段已创建');
      return {
        ok: true,
        output: {
          id: String(snippet.id ?? ''),
          title,
          file_name: fileName,
          language,
          message: `已创建片段“${title}”。`,
        },
      };
    } catch (error) {
      return { error: { code: 'create_failed', message: String((error as Error).message) } };
    }
  });

  actions.handle('search_snippets', async (args: Json, call: ActionCall): Promise<ActionResult> => {
    const query = String(args.query ?? '').trim();
    const limit = Math.min(Math.max(Number(args.limit ?? 10) || 10, 1), 50);
    const params = new URLSearchParams({ limit: String(limit), offset: '0' });
    if (query) params.set('search', query);
    try {
      const body = await callApi(`/api/snippets?${params.toString()}`, { signal: call.signal });
      const rows = Array.isArray(body.data) ? (body.data as Json[]) : [];
      const snippets = rows.map((row) => ({
        id: String(row.id ?? ''),
        title: String(row.title ?? ''),
        description: String(row.description ?? ''),
        language: Array.isArray(row.fragments) && row.fragments[0]
          ? String((row.fragments[0] as Json).language ?? '')
          : '',
        categories: Array.isArray(row.categories) ? row.categories : [],
      }));
      return {
        ok: true,
        output: {
          count: snippets.length,
          snippets,
          message: query
            ? `按“${query}”找到 ${snippets.length} 个片段。`
            : `最近 ${snippets.length} 个片段。`,
        },
      };
    } catch (error) {
      return { error: { code: 'search_failed', message: String((error as Error).message) } };
    }
  });

  actions.handle('share_snippet', async (args: Json, call: ActionCall): Promise<ActionResult> => {
    const snippetId = String(args.snippet_id ?? '').trim();
    if (!snippetId) return { error: { code: 'bad_args', message: '缺少片段编号（snippet_id）。' } };
    try {
      const share = await callApi('/api/share', {
        method: 'POST',
        body: JSON.stringify({ snippetId: Number(snippetId) }),
        signal: call.signal,
      });
      const shareId = String(share.id ?? '');
      return {
        ok: true,
        output: {
          share_id: shareId,
          link: `/s/${shareId}`,
          message: `已生成只读分享链接 /s/${shareId}，可以用“打开分享链接”打开。`,
        },
      };
    } catch (error) {
      return { error: { code: 'share_failed', message: String((error as Error).message) } };
    }
  });
}
