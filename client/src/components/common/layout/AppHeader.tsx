import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { APP_VERSION } from '../../../constants/settings';
import { ROUTES } from '../../../constants/routes';
import StatsModal from './StatsModal';
import TemplatesModal from './TemplatesModal';

interface AppHeaderProps {
  subtitle?: string;
  children?: React.ReactNode;
}

// Dopame: application windows have no address bar, so a share link cannot be pasted anywhere.
// This turns a pasted link (full URL, /s/<id>, or the bare id) into the read-only share route.
export function shareIdFromInput(value: string): string | null {
  const text = value.trim();
  if (!text) return null;
  const prefix = ROUTES.SHARED_SNIPPET.replace(':shareId', '');
  try {
    const url = new URL(text);
    if (url.pathname.startsWith(prefix)) {
      return url.pathname.slice(prefix.length).split('/')[0] || null;
    }
  } catch {
    // not an absolute URL; fall through to the relative forms
  }
  if (text.startsWith(prefix)) {
    return text.slice(prefix.length).split(/[?#]/)[0] || null;
  }
  return /^[A-Za-z0-9_-]{8,}$/.test(text) ? text : null;
}

// Also used by the login page: a share link must be openable when nobody is signed in.
export const SharedLinkForm: React.FC<{ className?: string }> = ({ className }) => {
  const { t } = useTranslation('components/common/layout');
  const navigate = useNavigate();
  const [link, setLink] = useState('');
  const [error, setError] = useState('');

  const openSharedLink = (event: React.FormEvent) => {
    event.preventDefault();
    const shareId = shareIdFromInput(link);
    if (!shareId) {
      setError(t('openLink.invalid', '这不像一个分享链接：链接的样子是 /s/<编号> 或完整的地址'));
      return;
    }
    setError('');
    setLink('');
    navigate(ROUTES.SHARED_SNIPPET.replace(':shareId', shareId));
  };

  return (
    <form onSubmit={openSharedLink} className={className ?? 'flex flex-wrap items-center gap-2'} noValidate>
      <label htmlFor="open-share-link" className="text-sm text-light-text-secondary dark:text-dark-text-secondary">
        {t('openLink.label', '打开分享链接')}
      </label>
      <input
        id="open-share-link"
        name="share-link"
        type="text"
        value={link}
        onChange={(event) => {
          setLink(event.target.value);
          if (error) setError('');
        }}
        placeholder={t('openLink.placeholder', '粘贴分享链接，例如 /s/8f14e45fceea167a')}
        className="w-80 rounded-lg border border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface px-3 py-1.5 text-sm text-light-text dark:text-dark-text"
      />
      <button
        type="submit"
        className="rounded-lg bg-light-primary dark:bg-dark-primary px-3 py-1.5 text-sm text-white hover:opacity-90"
      >
        {t('openLink.button', '打开')}
      </button>
      {error && (
        <span role="alert" className="text-sm text-light-error dark:text-dark-error">
          {error}
        </span>
      )}
    </form>
  );
};

export const AppHeader: React.FC<AppHeaderProps> = ({ subtitle, children }) => {
  const { t } = useTranslation('components/common/layout');
  const [statsOpen, setStatsOpen] = useState(false);
  const [templatesOpen, setTemplatesOpen] = useState(false);

  return (
    <div className="flex flex-col gap-2">
      <h1 className="text-4xl font-bold text-light-text dark:text-dark-text flex items-baseline gap-2">
        <Link to="/" className="hover:opacity-80 transition-opacity cursor-pointer">
          ByteStash
        </Link>
        <span className="text-sm text-light-text-secondary dark:text-dark-text-secondary">v{APP_VERSION}</span>
      </h1>

      {subtitle && (
        <p className="text-sm text-light-text-secondary dark:text-dark-text-secondary">
          {subtitle}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <SharedLinkForm />
        <button
          type="button"
          onClick={() => setStatsOpen(true)}
          className="rounded-lg border border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface px-3 py-1.5 text-sm text-light-text dark:text-dark-text hover:opacity-90"
        >
          {t('stats.button', '片段统计')}
        </button>
        <button
          type="button"
          onClick={() => setTemplatesOpen(true)}
          className="rounded-lg border border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface px-3 py-1.5 text-sm text-light-text dark:text-dark-text hover:opacity-90"
        >
          {t('templates.button', '模板新建')}
        </button>
      </div>

      <StatsModal open={statsOpen} onClose={() => setStatsOpen(false)} />
      <TemplatesModal open={templatesOpen} onClose={() => setTemplatesOpen(false)} />

      {children}
    </div>
  );
};
