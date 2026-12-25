import React, { useMemo, useState } from 'react';
import DashSidebar from '@/layouts/sidebar/DashSidebar';
import DashTopbar from '@/layouts/topbar/DashTopbar';
import { portfolioAPI } from '@/services/api';
import useLoader from '@/hooks/useLoader';
import useUnsavedChanges from '@/hooks/useUnsavedChanges';
import LoadError from '@/components/feedback/LoadError';
import { saveErrorText } from '@/utils/apiError';
import { DEFAULT_CONFIG } from '@/features/portfolio/config/defaultPortfolio';
import { withLatestContent } from '@/features/portfolio/config/contentUpdate';
import { TABS } from './editorTabs';
import { SaveIcon, EyeIcon } from './components/EditorIcons';

// Tabs
import HeroTab from './tabs/HeroTab';
import AboutTab from './tabs/AboutTab';
import SkillsTab from './tabs/SkillsTab';
import ExperienceTab from './tabs/ExperienceTab';
import ProjectsTab from './tabs/ProjectsTab';
import ContactTab from './tabs/ContactTab';
import AppearanceTab from './tabs/AppearanceTab';

export default function PortfolioEditorPage() {
  const [tab, setTab] = useState(0);
  const [config, setConfig] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [savedJson, setSavedJson] = useState('');
  const [updated, setUpdated] = useState(false); // newer built-in content was added to the saved one

  // If the saved portfolio can't be loaded, the editor stays closed: opening it with the
  // built-in defaults would let "Save All" replace the real portfolio.
  const { loading, error: loadError, reload } = useLoader(() => portfolioAPI.get(), (res) => {
        if (!('config' in res.data)) throw new Error('Unexpected answer');
        const content = withLatestContent(res.data.config);
        setUpdated(content !== res.data.config);
        const merged = content
          ? {
              ...DEFAULT_CONFIG,
              ...content,
              hero: { ...DEFAULT_CONFIG.hero, ...content.hero },
              about: { ...DEFAULT_CONFIG.about, ...content.about },
              theme: { ...DEFAULT_CONFIG.theme, ...content.theme },
              contact: { ...DEFAULT_CONFIG.contact, ...content.contact },
            }
          : JSON.parse(JSON.stringify(DEFAULT_CONFIG));
        setConfig(merged);
        setSavedJson(JSON.stringify(merged));
  });

  const dirty = useMemo(() => Boolean(config) && JSON.stringify(config) !== savedJson, [config, savedJson]);
  useUnsavedChanges(dirty);

  const handleSave = async () => {
    if (!config) return;
    setSaving(true);
    setError('');
    setSaved(false);
    try {
      await portfolioAPI.save(config);
      setSavedJson(JSON.stringify(config));
      setSaved(true);
      setUpdated(false);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      setError(saveErrorText(err, 'save the portfolio'));
    } finally {
      setSaving(false);
    }
  };

  const update = (section) => (val) => setConfig((c) => ({ ...c, [section]: val }));

  if (loadError) return (
    <div className="dash-layout">
      <DashSidebar active="portfolio-editor" />
      <div className="dash-main">
        <DashTopbar title="Portfolio Editor" />
        <div className="load-error-page"><LoadError error={loadError} onRetry={reload} what="your saved portfolio" /></div>
      </div>
    </div>
  );

  if (loading || !config) return (
    <div className="dash-layout">
      <DashSidebar active="portfolio-editor" />
      <div className="dash-main">
        <DashTopbar title="Portfolio Editor" />
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 1, color: 'var(--text-muted)' }}>
          Loading portfolio data…
        </div>
      </div>
    </div>
  );

  return (
    <div className="dash-layout">
      <DashSidebar active="portfolio-editor" />
      <div className="dash-main">
        <DashTopbar wide title="Portfolio Editor" subtitle={dirty ? <span style={{ color: 'var(--warn)' }}>● Unsaved changes</span> : 'Changes go live when you save'}>
          <a href="/" target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm"><EyeIcon /> Preview</a>
          <button className="btn btn-primary btn-sm" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving…' : saved ? '✓ Saved!' : <><SaveIcon /> Save All</>}
          </button>
        </DashTopbar>

        <div className="dash-content">
          {error && <div className="alert alert-error" style={{ marginBottom: '1rem' }}>{error}</div>}
          {saved && <div className="alert alert-success" style={{ marginBottom: '1rem' }}>✓ Portfolio saved and live at your domain!</div>}

          {updated && !saved && (
            <div className="alert alert-info" role="status" style={{ marginBottom: '1rem' }}>
              Your CHRP projects, job dates and intro text were updated. Check them here, then press Save All so the chatbot uses them too.
            </div>
          )}

          <div className="ws-tabs">
            {TABS.map((t, i) => (
              <button key={t} onClick={() => setTab(i)}
                style={{
                  padding: '.75rem 1.125rem', border: 'none', background: 'none',
                  fontWeight: 600, fontSize: '.875rem', cursor: 'pointer', whiteSpace: 'nowrap',
                  color: tab === i ? 'var(--primary)' : 'var(--text-muted)',
                  borderBottom: tab === i ? '2.5px solid var(--primary)' : '2.5px solid transparent',
                  fontFamily: 'inherit', flexShrink: 0,
                }}>
                {t}
              </button>
            ))}
          </div>

          {tab === 0 && <HeroTab data={config.hero} onChange={update('hero')} />}
          {tab === 1 && <AboutTab data={config.about} onChange={update('about')} />}
          {tab === 2 && <SkillsTab data={config.skills || []} onChange={update('skills')} />}
          {tab === 3 && <ExperienceTab data={config.experience || []} onChange={update('experience')} />}
          {tab === 4 && <ProjectsTab data={config.projects || []} onChange={update('projects')} />}
          {tab === 5 && <ContactTab data={config.contact} onChange={update('contact')} />}
          {tab === 6 && <AppearanceTab data={config.theme} onChange={update('theme')} />}
        </div>
      </div>
    </div>
  );
}
