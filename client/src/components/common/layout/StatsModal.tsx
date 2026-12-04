import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

interface Stats {
  total: number;
  languages: Array<{ name: string; count: number }>;
  categories: Array<{ name: string; count: number }>;
  updated: string | null;
}

async function loadStats(): Promise<Stats> {
  const snippets: any[] = [];
  let offset = 0;
  for (let page = 0; page < 20; page += 1) {
    const response = await fetch(`/api/snippets?limit=100&offset=${offset}`, {
      credentials: 'same-origin',
    });
    if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
    const body = await response.json();
    snippets.push(...(Array.isArray(body.data) ? body.data : []));
    if (!body.pagination?.hasMore) break;
    offset += 100;
  }

  const languageCounts = new Map<string, number>();
  const categoryCounts = new Map<string, number>();
  let updated: string | null = null;
  for (const snippet of snippets) {
    for (const fragment of snippet.fragments || []) {
      const language = fragment.language || 'plaintext';
      languageCounts.set(language, (languageCounts.get(language) || 0) + 1);
    }
    for (const category of snippet.categories || []) {
      categoryCounts.set(category, (categoryCounts.get(category) || 0) + 1);
    }
    if (!updated || String(snippet.updated_at) > updated) updated = String(snippet.updated_at);
  }

  const sorted = (counts: Map<string, number>) =>
    [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 8)
      .map(([name, count]) => ({ name, count }));

  return {
    total: snippets.length,
    languages: sorted(languageCounts),
    categories: sorted(categoryCounts),
    updated,
  };
}

interface StatsModalProps {
  open: boolean;
  onClose: () => void;
}

const StatsModal: React.FC<StatsModalProps> = ({ open, onClose }) => {
  const { t } = useTranslation('components/snippets/list');
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setStats(await loadStats());
    } catch (loadError) {
      setError(String((loadError as Error).message));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) void refresh();
  }, [open, refresh]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="presentation" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="snippet-stats-title"
        className="w-full max-w-lg rounded-xl bg-light-surface dark:bg-dark-surface p-6 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="snippet-stats-title" className="text-xl font-semibold text-light-text dark:text-dark-text">
          {t('stats.title', '片段统计')}
        </h2>

        {loading && (
          <p role="status" className="mt-4 text-sm text-light-text-secondary dark:text-dark-text-secondary">
            {t('stats.loading', '正在统计…')}
          </p>
        )}
        {error && (
          <p role="alert" className="mt-4 text-sm text-light-error dark:text-dark-error">
            {error}
          </p>
        )}

        {stats && !loading && (
          <div className="mt-4 space-y-4 text-sm text-light-text dark:text-dark-text">
            <p>
              {t('stats.total', '片段总数')}：<strong>{stats.total}</strong>
            </p>
            <div>
              <h3 className="font-medium">{t('stats.languages', '按语言')}</h3>
              {stats.languages.length === 0 ? (
                <p className="text-light-text-secondary dark:text-dark-text-secondary">{t('stats.empty', '还没有片段')}</p>
              ) : (
                <ul className="mt-1 space-y-1">
                  {stats.languages.map((row) => (
                    <li key={row.name} className="flex justify-between gap-4">
                      <span>{row.name}</span>
                      <span className="text-light-text-secondary dark:text-dark-text-secondary">{row.count}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div>
              <h3 className="font-medium">{t('stats.categories', '按分类')}</h3>
              {stats.categories.length === 0 ? (
                <p className="text-light-text-secondary dark:text-dark-text-secondary">{t('stats.noCategories', '还没有分类')}</p>
              ) : (
                <ul className="mt-1 space-y-1">
                  {stats.categories.map((row) => (
                    <li key={row.name} className="flex justify-between gap-4">
                      <span>{row.name}</span>
                      <span className="text-light-text-secondary dark:text-dark-text-secondary">{row.count}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {stats.updated && (
              <p className="text-light-text-secondary dark:text-dark-text-secondary">
                {t('stats.updated', '最近更新')}：{stats.updated}
              </p>
            )}
          </div>
        )}

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => void refresh()}
            className="rounded-lg border border-light-border dark:border-dark-border px-3 py-1.5 text-sm text-light-text dark:text-dark-text"
          >
            {t('stats.refresh', '刷新')}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-light-primary dark:bg-dark-primary px-3 py-1.5 text-sm text-white"
          >
            {t('stats.close', '关闭')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default StatsModal;
