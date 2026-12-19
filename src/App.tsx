import React, { useEffect, useState } from 'react';
import { MockDataTab } from './components/MockDataTab';
import { MockFileTab } from './components/MockFileTab';
import { MockImageTab } from './components/MockImageTab';
import {
  LANG_STORAGE_KEY,
  readStoredLang,
  readStoredTheme,
  THEME_STORAGE_KEY,
  TRANSLATIONS,
} from './i18n/translations';
import { TabKey, ThemeMode, UiLang } from './types';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabKey>('data');
  const [uiLang, setUiLang] = useState<UiLang>(() => readStoredLang());
  const [theme, setTheme] = useState<ThemeMode>(() => readStoredTheme());

  useEffect(() => {
    document.documentElement.lang = uiLang;
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, uiLang);
    } catch {
      // ignore storage errors
    }
  }, [uiLang]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const t = TRANSLATIONS[uiLang];

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="header-inner">
          <div className="brand">
            <div className="brand-logo" aria-hidden="true">QM</div>
            <div>
              <h1>QA Mock Studio</h1>
              <p className="subtitle">{t.header.subtitle}</p>
            </div>
          </div>

          <div className="header-right">
            <nav className="tabs" role="tablist" aria-label="Mock Studio Modules">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'data'}
                className={`tab-btn ${activeTab === 'data' ? 'active' : ''}`}
                data-testid="tab-mock-data"
                onClick={() => setActiveTab('data')}
              >
                <span className="tab-num">1</span>
                <span>{t.header.tabData}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'image'}
                className={`tab-btn ${activeTab === 'image' ? 'active' : ''}`}
                data-testid="tab-mock-image"
                onClick={() => setActiveTab('image')}
              >
                <span className="tab-num">2</span>
                <span>{t.header.tabImage}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'file'}
                className={`tab-btn ${activeTab === 'file' ? 'active' : ''}`}
                data-testid="tab-mock-file"
                onClick={() => setActiveTab('file')}
              >
                <span className="tab-num">3</span>
                <span>{t.header.tabFile}</span>
              </button>
            </nav>

            <div className="header-controls">
              <div className="lang-switch" role="group" aria-label={t.header.langAria}>
                <button
                  type="button"
                  data-testid="ui-lang-en"
                  aria-pressed={uiLang === 'en'}
                  className={`lang-btn ${uiLang === 'en' ? 'active' : ''}`}
                  onClick={() => setUiLang('en')}
                >
                  EN
                </button>
                <button
                  type="button"
                  data-testid="ui-lang-th"
                  aria-pressed={uiLang === 'th'}
                  className={`lang-btn ${uiLang === 'th' ? 'active' : ''}`}
                  onClick={() => setUiLang('th')}
                >
                  ไทย
                </button>
              </div>

              <button
                type="button"
                data-testid="theme-toggle"
                aria-pressed={theme === 'dark'}
                className="theme-btn"
                onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
              >
                <span aria-hidden="true">{theme === 'dark' ? '☀️' : '🌙'}</span>
                <span>{theme === 'dark' ? t.header.themeToLight : t.header.themeToDark}</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="app-main">
        <section role="tabpanel" hidden={activeTab !== 'data'}>
          <MockDataTab uiLang={uiLang} />
        </section>
        <section role="tabpanel" hidden={activeTab !== 'image'}>
          <MockImageTab uiLang={uiLang} />
        </section>
        <section role="tabpanel" hidden={activeTab !== 'file'}>
          <MockFileTab uiLang={uiLang} />
        </section>
      </main>

      <footer className="app-footer">
        <span>{t.footer}</span>
      </footer>
    </div>
  );
};

export default App;
