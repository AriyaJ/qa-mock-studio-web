import React, { useState } from 'react';
import { MockDataTab } from './components/MockDataTab';
import { MockFileTab } from './components/MockFileTab';
import { MockImageTab } from './components/MockImageTab';
import { TabKey } from './types';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabKey>('data');

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="header-inner">
          <div className="brand">
            <div className="brand-logo" aria-hidden="true">QM</div>
            <div>
              <h1>QA Mock Studio</h1>
              <p className="subtitle">Bilingual Test Data, Image &amp; Document Generator (Client-Side • Max 150 MB)</p>
            </div>
          </div>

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
              <span>Mock Data</span>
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
              <span>Mock Image</span>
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
              <span>Mock File</span>
            </button>
          </nav>
        </div>
      </header>

      <main className="app-main">
        <section role="tabpanel" hidden={activeTab !== 'data'}>
          <MockDataTab />
        </section>
        <section role="tabpanel" hidden={activeTab !== 'image'}>
          <MockImageTab />
        </section>
        <section role="tabpanel" hidden={activeTab !== 'file'}>
          <MockFileTab />
        </section>
      </main>

      <footer className="app-footer">
        <span>QA Mock Studio • 100% client-side synthetic data generator for Software Testing &amp; QA portfolios.</span>
      </footer>
    </div>
  );
};

export default App;
