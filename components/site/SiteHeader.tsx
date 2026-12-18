'use client';

import HeaderNavigation from './HeaderNavigation';
import { useSiteExperience } from './SiteExperience';
import SiteBrand from './SiteBrand';
import SiteSearch from './SiteSearch';
import Icon from '@/components/ui/Icon';

export default function SiteHeader() {
  const { theme, toggleTheme } = useSiteExperience();
  return (
    <header className="nav inner-header">
      <div className="nav-inner shell">
        <div className="wordmark">
          <SiteBrand href="/#top" theme={theme} />
          <span aria-hidden="true">Youngkx</span>
        </div>
        <HeaderNavigation />
        <div className="nav-actions">
          <SiteSearch />
          <button
            type="button"
            className="theme-toggle"
            onClick={toggleTheme}
            aria-label="切换主题"
          >
            <Icon name="moon" />
            <Icon name="sun" />
            <span className="theme-label sr-only">{theme === 'dark' ? 'Light' : 'Dark'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
