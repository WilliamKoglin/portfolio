import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/carlito/latin-400.css';
import '@fontsource/carlito/latin-700.css';
import '@fontsource/tinos/latin-400.css';
import '@fontsource/caveat/latin-600.css';
import rawContent from '../content.json';
import links from '../links.json';
import { makeLayout, Network } from './network';
import './style.css';

// Project references contribute skills to the experience that references them.
const rawNodesById = new Map(rawContent.nodes.map(node => [node.id, node]));
const content = {
  ...rawContent,
  nodes: rawContent.nodes.map(node => {
    const projectSkills = (node.projects || []).flatMap(id => rawNodesById.get(id)?.skills || []);
    return { ...node, skills: [...new Set([...(node.skills || []), ...projectSkills])] };
  })
};
const byId = new Map(content.nodes.map(node => [node.id, node]));
const media = query => window.matchMedia(query).matches;
const readHash = () => {
  try {
    const id = decodeURIComponent(window.location.hash.slice(1));
    return byId.has(id) ? id : null;
  } catch { return null; }
};

function useMedia(query) {
  const [matches, setMatches] = useState(() => media(query));
  useEffect(() => {
    const list = window.matchMedia(query);
    const update = () => setMatches(list.matches);
    update();
    list.addEventListener('change', update);
    return () => list.removeEventListener('change', update);
  }, [query]);
  return matches;
}

function BrandMark() {
  return <svg viewBox="0 0 38 32" aria-hidden="true" className="brand-mark">
    <path d="M6 16L19 6M6 16l13 10M19 6l13 10M19 26l13-10M19 6v20" />
    {[[6,16],[19,6],[19,26],[32,16]].map(([x,y]) => <circle key={x+','+y} cx={x} cy={y} r="3" />)}
  </svg>;
}

function NavIcon({ name }) {
  const file = { github: 'githubicon.png', linkedin: 'linkedinicon.png', contact: 'emailicon.png' }[name.toLowerCase()];
  return file ? <img className="nav-icon" src={import.meta.env.BASE_URL + 'images/' + file} alt="" /> : null;
}

const allSkills = [...new Set(content.nodes.flatMap(node => node.skills || []).filter(s => s !== '*'))].sort((a, b) => a.localeCompare(b));

function SkillPicker({ skill, onSkill, clearSkill }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const input = useRef(null);
  const results = allSkills.filter(s => s.toLowerCase().includes(query.toLowerCase()));
  function choose(value) {
    onSkill(value);
    setOpen(false);
    setQuery('');
    input.current?.blur();
  }
  function keys(e) {
    e.stopPropagation();
    if (e.key === 'Escape') { setOpen(false); input.current?.blur(); }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      setOpen(true);
      setIndex(i => Math.max(0, Math.min(results.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1))));
    }
    if (e.key === 'Enter' && open && results[index]) { e.preventDefault(); choose(results[index]); }
  }
  return <div className="skill-picker" onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}
    onKeyDown={e => { if (e.target === input.current) keys(e); }}>
    <div className="skill-input-row">
      <input ref={input} role="combobox" aria-label="Search skills" aria-expanded={open} aria-controls="skill-options"
        aria-autocomplete="list" aria-activedescendant={open && results[index] ? 'skill-option-' + index : undefined}
        placeholder={skill ? 'Skill: ' + skill : 'Search skills'} value={query}
        onFocus={() => { setOpen(true); setIndex(0); }}
        onChange={e => { setQuery(e.target.value); setIndex(0); setOpen(true); }} />
      {skill && <button className="clear-skill" onClick={() => { clearSkill(); setQuery(''); setOpen(false); }} aria-label="Clear skill filter">×</button>}
    </div>
    {open && <div className="skill-options" id="skill-options" role="listbox" aria-label="Skills">
      {results.map((s, i) => <div key={s} id={'skill-option-' + i} role="option" aria-selected={i === index}
        className={i === index ? 'chosen' : ''} onMouseDown={e => e.preventDefault()} onClick={() => choose(s)}>{s}</div>)}
      {!results.length && <p>No matching skills</p>}
    </div>}
  </div>;
}

function Header({ mode, setMode, goHome, skill, onSkill, clearSkill }) {
  return <header className="topbar">
    <div className="identity">
      <button className="brand" onClick={goHome} aria-label="Go to home">
        <BrandMark /><span>{byId.get(content.homeId).title}</span>
      </button>
      <nav className="social-nav" aria-label="Social links">
        {links.profile.socials.filter(l => l.url).map(l => <a key={l.label} href={l.url} target="_blank" rel="noreferrer"><NavIcon name={l.label} />{l.label}</a>)}
      </nav>
    </div>
    <div className="header-actions">
      <SkillPicker skill={skill} onSkill={onSkill} clearSkill={clearSkill} />
      <nav className="view-switch" aria-label="View mode">
        <button onClick={() => setMode(mode === 'overview' ? 'focus' : 'overview')} aria-pressed={mode === 'overview'}>
          {mode === 'overview' ? 'Zoom in' : 'Zoom out'}
        </button>
      </nav>
      <div className="persistent-links">
        {links.profile.contact ? <a href={links.profile.contact}><NavIcon name="contact" />Contact</a> : <span>Contact · add link</span>}
        {links.profile.resume ? <a href={links.profile.resume}>Resume ↗</a> : <span className="missing-link" title="Add a resume URL in links.json">Resume · pending</span>}
      </div>
    </div>
  </header>;
}

function Survey() {
  const [choice, setChoice] = useState(content.homeId);
  const [comment, setComment] = useState('');
  const [notice, setNotice] = useState('');
  function openForm(event) {
    event.preventDefault();
    if (!links.survey.formUrl) return;
    try {
      const url = new URL(links.survey.formUrl);
      if (links.survey.nodeEntryId) url.searchParams.set('entry.' + links.survey.nodeEntryId, byId.get(choice)?.title || choice);
      if (links.survey.commentEntryId && comment) url.searchParams.set('entry.' + links.survey.commentEntryId, comment);
      window.open(url.toString(), '_blank', 'noopener,noreferrer');
    } catch { setNotice('The Google Form URL needs to be updated.'); }
  }
  return <form className="survey-form" onSubmit={openForm}>
    <label htmlFor="survey-choice">Which node caught your eye?</label>
    <select id="survey-choice" value={choice} onChange={e => setChoice(e.target.value)}>
      {content.nodes.filter(n => n.id !== content.survey.nodeId).map(n => <option value={n.id} key={n.id}>{n.title}</option>)}
    </select>
    <label htmlFor="survey-comment">Comment <span className="muted">(optional)</span></label>
    <textarea id="survey-comment" rows="3" value={comment} onChange={e => setComment(e.target.value)} />
    <button className="primary-button" type="submit" disabled={!links.survey.formUrl}>Open Google Form ↗</button>
    {!links.survey.formUrl && <p className="muted">Add your Google Form URL in <code>links.json</code> to enable this link.</p>}
    {notice && <p role="status">{notice}</p>}
  </form>;
}

function Detail({ node, onNavigate, skill, onSkill }) {
  const isHome = node.id === content.homeId;
  const isSurvey = node.id === content.survey.nodeId;
  const nodeLinks = links.nodes[node.id] || [];
  const layer = content.layers.find(l => l.id === node.layer);
  return <article className={`detail-card ${isHome ? 'home-detail' : ''}`} key={node.id}>
    <div className="detail-scroll" tabIndex="0" aria-label={`Details for ${node.title}`}>
      <div className="eyebrow"><span className="status-dot" />{layer?.label} layer {node.placeholder && '· Placeholder'}</div>
      <h1 className={isHome ? 'handwritten' : ''}>{node.title}</h1>
      {node.subtitle && <p className="subtitle">{node.subtitle}</p>}
      <p className="summary">{node.summary}</p>
      {isHome && <>
        <div className="socials">{links.profile.socials.filter(l => l.url).map(l => <a key={l.label} href={l.url} target="_blank" rel="noreferrer">{l.label} ↗</a>)}</div>
        <section className="guide">
          <p>Select a node to explore. Use arrow keys, scroll over the network, or choose a point on the minimap. Select a skill to trace it across the network.</p>
        </section>
      </>}
      {node.image && <img className="project-image" src={import.meta.env.BASE_URL + node.image.replace(/^\//, '')} alt={`${node.title} project`} loading="lazy" />}
      {(node.sections || []).map((s, i) => <section className="detail-section" key={i}>
        <h2>{s.title}</h2><p>{s.text}</p>
      </section>)}
      {!!node.skills?.some(s => s !== '*') && <section className="skills-section">
        <h2>Skills</h2>
        <div className="skill-list">{node.skills.filter(s => s !== '*').map(s =>
          <button key={s} className="skill-chip" aria-pressed={skill === s} onClick={() => onSkill(s)}>{s}</button>
        )}</div>
      </section>}
      {!!node.projects?.length && <section className="detail-section">
        <h2>Projects</h2>
        <div className="resource-links">{node.projects.map(id => {
          const project = byId.get(id);
          return project ? <a key={id} href={'#' + encodeURIComponent(id)} onClick={e => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            e.preventDefault();
            onNavigate(id);
          }}>{project.title} →</a> : null;
        })}</div>
      </section>}
      {!!nodeLinks.length && <div className="resource-links">{nodeLinks.filter(l => l.url).map(l => <a key={l.label} href={l.url} target="_blank" rel="noreferrer">{l.label} ↗</a>)}</div>}
      {isSurvey && <Survey />}
    </div>
  </article>;
}

function App() {
  const vertical = useMedia('(max-width: 760px)');
  const reduced = useMedia('(prefers-reduced-motion: reduce)');
  const [selected, setSelected] = useState(() => readHash() || content.homeId);
  const [intro, setIntro] = useState(() => !readHash() && !media('(prefers-reduced-motion: reduce)'));
  const [mode, setMode] = useState(() => !readHash() && !media('(prefers-reduced-motion: reduce)') ? 'overview' : 'focus');
  const [skill, setSkill] = useState(null);
  const stage = useRef(null);
  const [viewport, setViewport] = useState({ width: 1200, height: 650 });
  const touch = useRef(null);
  const lastWheel = useRef(0);
  const layout = useMemo(() => makeLayout(content.layers, content.nodes, vertical), [vertical]);
  const point = layout.points.get(selected);
  const node = byId.get(selected);
  useEffect(() => {
    document.title = selected === content.homeId
      ? node.title + ' · Portfolio'
      : node.title + ' · ' + byId.get(content.homeId).title;
  }, [selected, node]);
  const finishIntro = useCallback(() => { setIntro(false); setMode('focus'); }, []);
  const navigate = useCallback(id => {
    if (!byId.has(id)) return;
    setIntro(false);
    setSelected(id);
    setMode('focus');
    if (media('(max-width: 760px)')) window.scrollTo({ top: 0, behavior: 'auto' });
    if (window.location.hash !== '#' + encodeURIComponent(id)) window.location.hash = encodeURIComponent(id);
  }, []);
  const home = useCallback(() => navigate(content.homeId), [navigate]);
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const measure = () => {
      const { width, height } = el.getBoundingClientRect();
      if (width && height) setViewport({ width, height });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [mode]);
  useEffect(() => {
    const onHash = () => {
      const id = readHash();
      if (id) { setSelected(id); setMode('focus'); setIntro(false); }
      else if (!window.location.hash) { setSelected(content.homeId); setMode('focus'); setIntro(false); }
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  useEffect(() => {
    if (!intro) return;
    if (reduced) { finishIntro(); return; }
    const timer = window.setTimeout(finishIntro, 2600);
    return () => window.clearTimeout(timer);
  }, [intro, reduced, finishIntro]);

  function traverseTo(id) {
    if (mode === 'overview') { setIntro(false); setSelected(id); }
    else navigate(id);
  }
  function moveLayer(delta) {
    const group = layout.groups[point.layerIndex + delta];
    if (!group?.length) return false;
    const index = Math.min(point.index, group.length - 1);
    traverseTo(group[index].id);
    return true;
  }
  function moveSibling(delta) {
    const target = layout.groups[point.layerIndex][point.index + delta];
    if (!target) return false;
    traverseTo(target.id);
    return true;
  }
  useEffect(() => {
    function keydown(e) {
      if (e.key === 'Escape' && intro) { finishIntro(); return; }
      if (e.key === 'Enter' && !e.repeat && !e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey &&
          !e.target.closest('input, textarea, select, button, [contenteditable="true"], .detail-scroll')) {
        e.preventDefault();
        if (mode === 'focus') setMode('overview');
        else if (mode === 'overview') navigate(e.target.closest('[data-node-id]')?.dataset.nodeId || selected);
        setIntro(false);
        return;
      }
      if (!['focus', 'overview'].includes(mode) || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (e.target.closest('input, textarea, select, [contenteditable="true"]')) return;
      if (e.target.closest('.detail-scroll') && !e.target.closest('button')) return;
      const layerKeys = vertical ? { ArrowUp: -1, ArrowDown: 1 } : { ArrowLeft: -1, ArrowRight: 1 };
      const siblingKeys = vertical ? { ArrowLeft: -1, ArrowRight: 1 } : { ArrowUp: -1, ArrowDown: 1 };
      let moved = false;
      if (e.key in layerKeys) moved = moveLayer(layerKeys[e.key]);
      else if (e.key in siblingKeys) moved = moveSibling(siblingKeys[e.key]);
      if (moved) {
        e.preventDefault();
        stage.current?.focus({ preventScroll: true });
      }
    }
    window.addEventListener('keydown', keydown);
    return () => window.removeEventListener('keydown', keydown);
  });
  useEffect(() => {
    const el = stage.current;
    if (!el || vertical || mode !== 'focus') return;
    function wheel(e) {
      if (e.ctrlKey || Math.abs(e.deltaY) < 12 || Date.now() - lastWheel.current < 650) return;
      if (moveLayer(Math.sign(e.deltaY))) {
        e.preventDefault();
        lastWheel.current = Date.now();
      }
    }
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  });
  function onSkill(s) { setSkill(previous => previous === s ? null : s); }
  function touchStart(e) { touch.current = [e.touches[0].clientX, e.touches[0].clientY]; }
  function touchEnd(e) {
    if (!vertical || !touch.current || mode !== 'focus') return;
    const dx = e.changedTouches[0].clientX - touch.current[0];
    const dy = e.changedTouches[0].clientY - touch.current[1];
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) moveSibling(dx < 0 ? 1 : -1);
    touch.current = null;
  }

  const reversed = point.layerIndex >= 2;
  return <>
    <Header skill={skill} onSkill={onSkill} clearSkill={() => setSkill(null)} mode={mode} setMode={m => { setIntro(false); if (m === 'focus') navigate(selected); else setMode(m); }} goHome={home} />
    <main className="shell">
      <p className="sr-only" role="status" aria-live="polite">{mode === 'focus' ? `Selected ${node.title}` : mode + ' view'}</p>

      {<div className={`workspace ${mode === 'overview' ? 'overview-mode' : ''} ${reversed ? 'reversed' : ''}`}>
        <div className="network-canvas" ref={stage} tabIndex={-1} role="region" aria-label="Portfolio network navigation" onTouchStart={touchStart} onTouchEnd={touchEnd}>
          <Network layout={layout} selected={selected} skill={skill} mode={mode} onNavigate={navigate}
            layers={content.layers} intro={intro} viewport={viewport} />
        </div>
        {mode === 'overview' ? <div className="overview-caption">
          <span className="overline">{intro ? 'Network initializing' : 'Network overview'}</span>
          {intro && <button className="text-button" onClick={finishIntro}>Skip animation →</button>}
        </div> : <>
          <Detail key={selected} node={node} onNavigate={navigate} skill={skill} onSkill={onSkill} />
          <aside className="minimap" aria-label="Network minimap">
            <div className="map-heading"><span className="overline">Minimap</span><button className="text-button" onClick={() => setMode('overview')}>Expand ↗</button></div>
            <div className="mini-network"><Network layout={layout} selected={selected} skill={skill} mode="mini" onNavigate={navigate} layers={content.layers} /></div>
          </aside>
          <nav className="node-navigation" aria-label="Node navigation">
            <span className="overline">{content.layers[point.layerIndex].label} · {point.layerIndex + 1}/{content.layers.length}</span>
            <div className="navigation-buttons">
              <button onClick={() => moveLayer(-1)} disabled={!layout.groups[point.layerIndex - 1]?.length}>← Layer</button>
              <button onClick={() => moveLayer(1)} disabled={!layout.groups[point.layerIndex + 1]?.length}>Layer →</button>
              <button onClick={() => moveSibling(-1)} disabled={point.index === 0} aria-label="Previous node in layer">↑</button>
              <button onClick={() => moveSibling(1)} disabled={point.index === layout.groups[point.layerIndex].length - 1} aria-label="Next node in layer">↓</button>
            </div>
          </nav>
        </>}
      </div>}
    </main>
  </>;
}

createRoot(document.getElementById('root')).render(<App />);
