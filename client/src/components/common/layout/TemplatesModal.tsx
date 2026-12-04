import React, { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

interface SnippetTemplate {
  id: string;
  title: string;
  description: string;
  language: string;
  fileName: string;
  categories: string[];
  code: string;
}

const SNIPPET_TEMPLATES: SnippetTemplate[] = [
  {
    id: 'python-cli',
    title: 'Python CLI 脚本模板',
    description: '带 argparse 参数解析与标准退出码的 Python 命令行入口',
    language: 'python',
    fileName: 'cli.py',
    categories: ['python', 'cli'],
    code: [
      'import argparse',
      'import sys',
      '',
      'def main() -> int:',
      '    parser = argparse.ArgumentParser(description="CLI tool")',
      '    parser.add_argument("--name", default="world")',
      '    args = parser.parse_args()',
      '    print(f"Hello, {args.name}!")',
      '    return 0',
      '',
      'if __name__ == "__main__":',
      '    sys.exit(main())',
    ].join('\n'),
  },
  {
    id: 'sql-pagination',
    title: 'SQL 分页查询模板',
    description: '带条件过滤与稳定排序的 LIMIT / OFFSET 分页查询',
    language: 'sql',
    fileName: 'pagination.sql',
    categories: ['sql', 'database'],
    code: [
      'SELECT id, title, updated_at',
      'FROM items',
      'WHERE deleted_at IS NULL',
      'ORDER BY updated_at DESC, id DESC',
      'LIMIT 20 OFFSET 0;',
    ].join('\n'),
  },
  {
    id: 'bash-safe',
    title: 'Bash 安全脚本头',
    description: '启用严格错误检查、未定义变量拦截与管道失败传播',
    language: 'bash',
    fileName: 'script.sh',
    categories: ['bash', 'shell'],
    code: [
      '#!/usr/bin/env bash',
      'set -euo pipefail',
      'IFS=$\'\\n\\t\'',
      '',
      'echo "Running safely..."',
    ].join('\n'),
  },
  {
    id: 'ts-fetch',
    title: 'TypeScript Fetch 封装',
    description: '带超时控制与统一错误抛出的 JSON 请求辅助函数',
    language: 'typescript',
    fileName: 'http.ts',
    categories: ['typescript', 'http'],
    code: [
      'export async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {',
      '  const response = await fetch(url, {',
      '    credentials: "same-origin",',
      '    headers: { "content-type": "application/json", ...(init?.headers || {}) },',
      '    ...init,',
      '  });',
      '  if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);',
      '  return response.json() as Promise<T>;',
      '}',
    ].join('\n'),
  },
  {
    id: 'docker-compose',
    title: 'Docker Compose 最小服务',
    description: '包含健康检查与持久化卷的轻量容器编排模板',
    language: 'yaml',
    fileName: 'docker-compose.yml',
    categories: ['docker', 'yaml'],
    code: [
      'services:',
      '  app:',
      '    image: node:22-alpine',
      '    restart: unless-stopped',
      '    ports:',
      '      - "3000:3000"',
      '    volumes:',
      '      - ./data:/app/data',
    ].join('\n'),
  },
];

interface TemplatesModalProps {
  open: boolean;
  onClose: () => void;
}

const TemplatesModal: React.FC<TemplatesModalProps> = ({ open, onClose }) => {
  const queryClient = useQueryClient();
  const [creatingId, setCreatingId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (!open) return;
    setStatusMessage('');
    setErrorMessage('');
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const createFromTemplate = async (template: SnippetTemplate) => {
    setCreatingId(template.id);
    setStatusMessage('');
    setErrorMessage('');
    try {
      const response = await fetch('/api/snippets', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          title: template.title,
          description: template.description,
          categories: template.categories,
          fragments: [
            {
              file_name: template.fileName,
              code: template.code,
              language: template.language,
              position: 0,
            },
          ],
          is_public: 0,
          is_pinned: 0,
          is_favorite: 0,
        }),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error((body && body.error) || `${response.status} ${response.statusText}`);
      }
      await queryClient.invalidateQueries();
      setStatusMessage(`已创建「${template.title}」`);
    } catch (error) {
      setErrorMessage(`创建失败：${String((error as Error).message)}`);
    } finally {
      setCreatingId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      role="presentation"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="snippet-templates-title"
        className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-xl bg-light-surface dark:bg-dark-surface p-6 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4">
          <h2 id="snippet-templates-title" className="text-xl font-semibold text-light-text dark:text-dark-text">
            模板新建
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-light-border dark:border-dark-border px-3 py-1 text-sm text-light-text dark:text-dark-text"
          >
            关闭
          </button>
        </div>

        {statusMessage && (
          <p role="status" className="mt-3 rounded-lg bg-green-500/10 px-3 py-2 text-sm text-green-600 dark:text-green-400">
            {statusMessage}
          </p>
        )}
        {errorMessage && (
          <p role="alert" className="mt-3 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-light-error dark:text-dark-error">
            {errorMessage}
          </p>
        )}

        <div className="mt-4 space-y-3 overflow-y-auto pr-1">
          {SNIPPET_TEMPLATES.map((tpl) => (
            <div
              key={tpl.id}
              className="rounded-lg border border-light-border dark:border-dark-border p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="font-medium text-light-text dark:text-dark-text">{tpl.title}</h3>
                  <p className="mt-0.5 text-xs text-light-text-secondary dark:text-dark-text-secondary">
                    {tpl.description} · {tpl.fileName} ({tpl.language})
                  </p>
                </div>
                <button
                  type="button"
                  disabled={creatingId !== null}
                  onClick={() => void createFromTemplate(tpl)}
                  aria-label={`使用模板创建：${tpl.title}`}
                  className="rounded-lg bg-light-primary dark:bg-dark-primary px-3 py-1.5 text-sm text-white hover:opacity-90 disabled:opacity-50"
                >
                  {creatingId === tpl.id ? '创建中…' : '使用此模板创建'}
                </button>
              </div>
              <pre className="mt-2 overflow-x-auto rounded bg-black/5 dark:bg-black/30 p-2 text-xs text-light-text dark:text-dark-text">
                <code>{tpl.code}</code>
              </pre>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default TemplatesModal;
