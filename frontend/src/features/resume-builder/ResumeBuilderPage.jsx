import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import DashSidebar from '@/layouts/sidebar/DashSidebar';
import DashTopbar from '@/layouts/topbar/DashTopbar';
import { Download, RotateCcw } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { resumeAPI, resumeVersionAPI } from '@/services/api';
import useLoader from '@/hooks/useLoader';
import useUnsavedChanges from '@/hooks/useUnsavedChanges';
import LoadError from '@/components/feedback/LoadError';
import { setUnsaved } from '@/utils/unsaved';
import { saveErrorText } from '@/utils/apiError';
import { DEFAULT_RESUME } from './config/defaultResume';
import { normalizeResume, isLegacyResume } from './config/normalizeResume';
import { SaveIcon, PrintIcon } from './components/ResumeIcons';
import VersionBar from './components/VersionBar';
import ResumeEditorPanel from './components/ResumeEditorPanel';
import ResumePreview, { RESUME_CSS } from './components/ResumePreview';

export { DEFAULT_RESUME };

const SHEET_W = 794; // A4 @ 96dpi
const SHEET_H = 1123;

const PRINT_CSS = `
@page { size: A4; margin: 12mm; }
html, body { margin: 0; padding: 0; background: #fff; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.rs-sheet { width: auto !important; min-height: 0 !important; padding: 0 !important; box-shadow: none !important; }
`;

function useIsNarrow(px = 1180) {
  const [narrow, setNarrow] = useState(() => typeof window !== 'undefined' && window.innerWidth <= px);
  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${px}px)`);
    const on = () => setNarrow(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [px]);
  return narrow;
}

/** Every version gets its own editor (key), so what is on screen can never be saved into another version. */
export default function ResumeBuilderPage() {
  const [params, setParams] = useSearchParams();
  const id = params.get('version');
  const [versions, setVersions] = useState(null); // null: the server does not know versions yet, or they could not be loaded
  useEffect(() => { resumeVersionAPI.getAll().then((res) => setVersions(res.data.versions || []), () => {}); }, []);

  const open = (next) => setParams(next ? { version: next } : {});
  const changed = (version, removed) => setVersions((old) => [...(old || []).filter((v) => v.id !== (version?.id || removed)), ...(version ? [version] : [])].sort((a, b) => a.name.localeCompare(b.name)));
  return <ResumeEditor key={id || 'main'} versionId={id} versions={versions} onOpen={open} onVersions={changed} />;
}

function ResumeEditor({ versionId, versions, onOpen, onVersions }) {
  const [versionName, setVersionName] = useState('');
  const [resume, setResume] = useState(() => normalizeResume(null));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [legacy, setLegacy] = useState(null); // old saved resume, kept so the owner can recover it
  const [confirmReset, setConfirmReset] = useState(false);
  const [tab, setTab] = useState('edit');
  const [scale, setScale] = useState(1);
  const [sheetH, setSheetH] = useState(SHEET_H);
  const [savedJson, setSavedJson] = useState(() => JSON.stringify(normalizeResume(null)));
  const previewRef = useRef(null);
  const stageRef = useRef(null);
  const narrow = useIsNarrow();

  /* load saved resume; old-layout data is NOT silently used or overwritten */
  const { loading, error: loadError, reload } = useLoader(() => (versionId ? resumeVersionAPI.get(versionId) : resumeAPI.get()), (res) => {
        const saved = versionId ? res.data.version : res.data;
        if (!saved || !('data' in saved)) throw new Error('Unexpected answer');
        if (versionId) setVersionName(saved.name);
        const raw = saved.data;
        if (raw && isLegacyResume(raw)) {
          setLegacy(raw);
          const d = normalizeResume(null);
          setResume(d);
          setSavedJson(''); // default differs from what is stored → counts as unsaved
        } else if (raw) {
          const n = normalizeResume(raw);
          setResume(n);
          setSavedJson(JSON.stringify(n));
        }
  });
  const ready = !loading && !loadError; // until the saved resume is loaded, saving would replace it with the default

  const dirty = useMemo(() => JSON.stringify(resume) !== savedJson, [resume, savedJson]);

  const handleSave = useCallback(async () => {
    if (!ready) return;
    setSaving(true);
    setError('');
    setSaved(false);
    try {
      if (versionId) await resumeVersionAPI.update(versionId, { name: versionName, data: resume });
      else await resumeAPI.save(resume);
      setSavedJson(JSON.stringify(resume));
      setLegacy(null);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (e) {
      setError(e?.response?.status === 413 ? 'Resume is too large to save.' : saveErrorText(e, 'save the resume'));
    } finally {
      setSaving(false);
    }
  }, [resume, ready, versionId, versionName]);

  /* Ctrl/Cmd+S */
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSave();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleSave]);

  /* warn before leaving with unsaved edits */
  useUnsavedChanges(ready && dirty);

  /* fit A4 sheet to the available width + measure its height */
  useEffect(() => {
    if (!ready) return undefined;
    const stage = stageRef.current;
    const sheet = previewRef.current;
    if (!stage || !sheet) return undefined;
    const fit = () => setScale(Math.min(1, (stage.clientWidth - (narrow ? 16 : 48)) / SHEET_W));
    const measure = () => setSheetH(sheet.offsetHeight);
    const ro = new ResizeObserver(() => { fit(); measure(); });
    ro.observe(stage);
    ro.observe(sheet);
    fit();
    measure();
    return () => ro.disconnect();
  }, [ready, narrow, tab]);

  const pages = Math.max(1, Math.ceil((sheetH - 4) / SHEET_H));

  /* print through a hidden iframe (no popup blockers); PDF filename comes from <title> */
  const handlePrint = () => {
    const el = previewRef.current;
    if (!el) {
      // preview tab not mounted (mobile Edit tab): switch, then print
      setTab('preview');
      setTimeout(() => printRef.current && printRef.current(), 250);
      return;
    }
    const fileName = `${(resume.header.name || 'Resume').trim().replace(/\s+/g, '_')}_Resume`;
    const iframe = document.createElement('iframe');
    iframe.setAttribute('aria-hidden', 'true');
    iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
    document.body.appendChild(iframe);
    const doc = iframe.contentWindow.document;
    doc.open();
    doc.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${fileName.replace(/[<>&"]/g, '')}</title><style>${RESUME_CSS}${PRINT_CSS}</style></head><body>${el.outerHTML}</body></html>`);
    doc.close();
    const run = () => {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
      setTimeout(() => iframe.remove(), 60000);
    };
    if (doc.readyState === 'complete') setTimeout(run, 150);
    else iframe.onload = () => setTimeout(run, 150);
  };

  const printRef = useRef(null);
  printRef.current = handlePrint;

  const [pdfBusy, setPdfBusy] = useState(false);
  const handleDownload = async () => {
    setPdfBusy(true);
    try {
      const { downloadResumePdf } = await import('./utils/resumePdf');
      await downloadResumePdf(resume);
    } catch {
      setError('Could not create the PDF.');
    } finally {
      setPdfBusy(false);
    }
  };

  const doReset = () => {
    setResume(normalizeResume(null));
    setConfirmReset(false);
  };

  if (loadError) return (
    <div className="dash-layout">
      <DashSidebar active="resume" />
      <div className="dash-main">
        <DashTopbar title="Resume Builder" />
        <div className="load-error-page">
          <LoadError error={loadError} onRetry={reload} what="your saved resume" />
          {versionId && <button type="button" className="btn btn-secondary btn-sm" style={{ margin: '1rem auto', display: 'block' }} onClick={() => onOpen(null)}>Open the main resume</button>}
        </div>
      </div>
    </div>
  );

  if (loading) return (
    <div className="dash-layout">
      <DashSidebar active="resume" />
      <div className="dash-main">
        <DashTopbar title="Resume Builder" />
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 1, color: 'var(--text-muted)' }}>
          Loading resume…
        </div>
      </div>
    </div>
  );

  const editor = (
    <div style={{ overflowY: 'auto', background: 'var(--bg-alt)', height: '100%' }}>
      <ResumeEditorPanel resume={resume} setResume={setResume} />
    </div>
  );

  const preview = (
    <div ref={stageRef} style={{ overflow: 'auto', height: '100%', padding: narrow ? '.75rem .5rem 3rem' : '1.25rem 1.5rem 3rem', background: 'linear-gradient(180deg, var(--bg-alt), var(--surface-alt))' }}>
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '.6rem', flexWrap: 'wrap', fontSize: '.74rem', color: 'var(--text-muted)', fontWeight: 600, marginBottom: '.8rem' }}>
        <span>Live preview</span>
        <span style={{ opacity: .4 }}>·</span>
        <span>A4 · ≈ {pages} page{pages > 1 ? 's' : ''}</span>
        <span style={{ opacity: .4 }}>·</span>
        <span>{Math.round(scale * 100)}%</span>
      </div>
      <div style={{ width: SHEET_W * scale, height: sheetH * scale, margin: '0 auto', boxShadow: '0 10px 50px rgba(2,6,23,.25)', borderRadius: 3, background: '#fff' }}>
        <div style={{ width: SHEET_W, transform: `scale(${scale})`, transformOrigin: '0 0' }}>
          <style>{RESUME_CSS}</style>
          <ResumePreview resume={resume} previewRef={previewRef} />
        </div>
      </div>
      {pages > 1 && (
        <div style={{ textAlign: 'center', fontSize: '.72rem', color: 'var(--text-muted)', marginTop: '.8rem' }}>
          Page breaks are applied automatically when printing — headings and bullets won't be split.
        </div>
      )}
    </div>
  );

  return (
    <div className="dash-layout">
      <DashSidebar active="resume" />
      <div className="dash-main" style={{ display: 'flex', flexDirection: 'column', height: '100dvh', minWidth: 0 }}>
        <DashTopbar wide title="Resume Builder" subtitle={error ? <span role="alert" style={{ color: 'var(--error)' }}>{error}</span>
          : saved ? <span style={{ color: 'var(--success)' }}>✓ Saved</span>
          : dirty ? <span style={{ color: 'var(--warn)' }}>● Unsaved changes</span> : 'Edit and preview your resume'}>
          {confirmReset ? (
            <span className="ws-inline-ask">
              Replace with default?
              <button className="btn btn-secondary btn-sm" onClick={doReset}>Yes, reset</button>
              <button className="btn btn-secondary btn-sm" onClick={() => setConfirmReset(false)}>Cancel</button>
            </span>
          ) : (
            <>
              <button className="btn btn-secondary btn-sm" onClick={() => setConfirmReset(true)} title="Load the default resume text"><RotateCcw size={14} /> Reset</button>
              <button className="btn btn-secondary btn-sm" onClick={handleDownload} disabled={pdfBusy} title="Download a text-based PDF (same file visitors get from the portfolio, once saved)">
                <Download size={14} /> {pdfBusy ? 'Creating…' : 'PDF'}
              </button>
              <button className="btn btn-secondary btn-sm" onClick={handlePrint}><PrintIcon /> Print</button>
            </>
          )}
          <button className="btn btn-primary btn-sm" onClick={handleSave} disabled={saving}>{saving ? 'Saving…' : <><SaveIcon /> Save</>}</button>
        </DashTopbar>

        {versions && (
          <VersionBar versions={versions} current={versionId ? { id: versionId, name: versionName } : null} resume={resume} saved={savedJson ? JSON.parse(savedJson) : resume}
            onOpen={onOpen} onCopied={() => { setSavedJson(JSON.stringify(resume)); setUnsaved(false); }}
            onChanged={(version, removed) => { onVersions(version, removed); if (version?.id === versionId) setVersionName(version.name); }} />
        )}

        {legacy && (
          <div role="status" style={{ display: 'flex', flexWrap: 'wrap', gap: '.6rem', alignItems: 'center', padding: '.6rem 1rem', background: 'var(--primary-lt)', borderBottom: '1px solid var(--border)', fontSize: '.8rem' }}>
            <span>
              <b>Updated resume loaded.</b> Your saved resume used the old layout, so the new default is shown. Nothing is replaced until you press <b>Save</b>.
            </span>
            <button
              className="btn btn-outline btn-sm"
              onClick={() => { setResume(normalizeResume(legacy)); setLegacy(null); }}
            >
              Keep my old saved version instead
            </button>
          </div>
        )}

        {narrow && (
          <div role="tablist" style={{ display: 'flex', borderBottom: '1px solid var(--border)', background: 'var(--surface)' }}>
            {[['edit', '✏️ Edit'], ['preview', '👁️ Preview']].map(([k, l]) => (
              <button
                key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
                style={{ flex: 1, padding: '.7rem', border: 'none', background: 'none', cursor: 'pointer', fontWeight: 800, fontSize: '.85rem', fontFamily: 'inherit',
                  color: tab === k ? 'var(--primary)' : 'var(--text-muted)', borderBottom: `2px solid ${tab === k ? 'var(--primary)' : 'transparent'}` }}
              >
                {l}
              </button>
            ))}
          </div>
        )}

        <div style={{ flex: 1, minHeight: 0, display: 'grid', gridTemplateColumns: narrow ? 'minmax(0, 1fr)' : 'minmax(340px, 420px) minmax(0, 1fr)' }}>
          {(!narrow || tab === 'edit') && (
            <div style={{ borderRight: narrow ? 'none' : '1px solid var(--border)', minHeight: 0, minWidth: 0 }}>{editor}</div>
          )}
          {(!narrow || tab === 'preview') && <div style={{ minHeight: 0, minWidth: 0, overflow: 'hidden' }}>{preview}</div>}
        </div>
      </div>
    </div>
  );
}
