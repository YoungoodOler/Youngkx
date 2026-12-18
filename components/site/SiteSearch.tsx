'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Icon from '@/components/ui/Icon';

type Entry = [string, string];

function normalized(text: string) {
  return text.toLowerCase().normalize('NFKC').replace(/\s/g, '');
}

export default function SiteSearch() {
  const search = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [entries, setEntries] = useState<Entry[]>();
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(0);
  const keyword = normalized(query);
  const matches = entries?.filter(([, title]) => normalized(title).includes(keyword));

  function close(restoreFocus = false) {
    setOpen(false);
    setHovered(false);
    setFailed(false);
    setQuery('');
    setSelected(0);
    if (restoreFocus) trigger.current?.focus({ preventScroll: true });
  }

  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if (
        event.isComposing ||
        event.altKey ||
        event.defaultPrevented ||
        document.querySelector('dialog[open]')
      )
        return;
      if (
        event.target instanceof HTMLElement &&
        (event.target.isContentEditable || event.target.closest('input,textarea,select'))
      )
        return;
      if (
        (event.key === '/' && !event.ctrlKey && !event.metaKey) ||
        ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k')
      ) {
        event.preventDefault();
        input.current?.focus();
      }
    };
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, []);

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent | FocusEvent) => {
      if (event.target instanceof Node && !search.current?.contains(event.target)) close();
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.isComposing || event.defaultPrevented) return;
      event.preventDefault();
      close(true);
    };
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('focusin', closeOutside);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('focusin', closeOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [open]);

  useEffect(() => {
    if (!open || entries) return;
    const controller = new AbortController();
    fetch('/article-titles.json', { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error();
        const index = (await response.json()) as Record<string, string>;
        setEntries(
          Object.entries(index)
            .filter(([url]) => /^\/\d{4}\//.test(url))
            .sort(([left], [right]) => right.localeCompare(left)),
        );
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [open, entries]);

  useEffect(() => {
    search.current?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' });
  }, [selected, query]);

  return (
    <div
      className="site-search"
      ref={search}
      data-expanded={hovered || open}
      data-open={open}
      onPointerMove={(event) => {
        if (!open && !hovered && event.pointerType === 'mouse') setHovered(true);
      }}
      onPointerLeave={() => setHovered(false)}
    >
      <div className="search-field">
        <button
          ref={trigger}
          className="search-trigger"
          type="button"
          aria-label="搜索文章"
          aria-keyshortcuts="Control+k Meta+k /"
          aria-expanded={open}
          aria-controls={open ? 'search-results' : undefined}
          tabIndex={open ? -1 : 0}
          onClick={() => input.current?.focus()}
        >
          <Icon name="search" />
        </button>
        <label>
          <input
            ref={input}
            role="combobox"
            tabIndex={open ? 0 : -1}
            aria-expanded={open}
            aria-controls={open ? 'search-results' : undefined}
            aria-autocomplete="list"
            aria-activedescendant={open && matches?.length ? `result-${selected}` : undefined}
            aria-label="搜索文章标题"
            placeholder="搜索文章"
            value={query}
            onFocus={() => setOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelected(0);
            }}
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing || !matches?.length) return;
              if (e.key === 'Enter')
                search.current?.querySelector<HTMLAnchorElement>('[aria-selected=true]')?.click();
              if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                e.preventDefault();
                setSelected(
                  (i) => (i + (e.key === 'ArrowUp' ? -1 : 1) + matches.length) % matches.length,
                );
              }
            }}
          />
          {!open && <kbd>/</kbd>}
        </label>
        {open && (
          <button type="button" aria-label="关闭搜索" onClick={() => close(true)}>
            <Icon name="close" />
          </button>
        )}
      </div>
      {open && (
        <div className="search-panel">
          <div className="search-list" id="search-results" role="listbox" aria-label="匹配文章">
            {matches?.map(([url, title], i) => (
              <Link
                key={url}
                id={`result-${i}`}
                role="option"
                aria-selected={selected === i}
                tabIndex={-1}
                prefetch={false}
                href={url}
                onClick={() => close()}
              >
                <span>{title}</span>
                <small>{url.slice(1, 11).replaceAll('/', '.')}</small>
              </Link>
            ))}
          </div>
          {!matches?.length && (
            <p role="status">
              {failed
                ? '暂时无法加载，关闭后再试一次。'
                : entries
                  ? '没有匹配的文章，试试其他关键词。'
                  : '正在加载文章…'}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
