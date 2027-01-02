import React from 'react';
import { C, COMP_COLORS } from '../theme.js';
import { Shell } from '../components/ui.jsx';
import { ZODIAC, cap } from '../lib/zodiac.js';
import { trialDaysLeft, COMPANION_PRICE } from '../lib/entitlements.js';
import { bondInfo } from '../lib/evolution.js';
import { companionMood } from '../lib/mood.js';
import { relationshipsFor } from '../lib/relationships.js';
import { naturalVoiceEnabled } from '../config.js';
import { speakAs, listBrowserVoices, NATURAL_VOICE_PRESETS, VOICE_TONES, browserToneFor, isNaturalVoice, DEFAULT_MELODIC } from '../lib/voice.js';
import { localVoiceEnabled, supportsLocalTts, LOCAL_VOICE_PRESETS } from '../lib/localtts.js';
import { splitMemories } from '../lib/memory.js';
import SquishyBlob from '../components/SquishyBlob.jsx';
import { NEW_VISUALS } from '../lib/visuals.js';
import { KINDS, LIMITS, TALK, TUNES, INTERESTS, PASTIMES, boundsOf, bornAs, identityOf, isTuned, humanPast } from '../lib/identity.js';
import { dropGrown, grownOf, hasGrown, learnsFrom, setGrowing, tookUp } from '../lib/develop.js';
import { Toggle } from '../settings/ui.jsx';
import { FORMS, MATERIALS, appearanceOf, wearsNew, switchLook } from '../lib/space/look.js';
import { closenessStage, knownDuration, layersOf, vitality } from '../lib/innerlife.js';

// Changing who a companion is, on purpose. Kept beside what they were made as, so
// it can always be undone (lib/identity.js, comp.tune).
function Adjust({ c, card, label, col, onCustomize }) {
  const [open, setOpen] = React.useState(false), t = c.tune || {}, born = bornAs(c), now = identityOf(c);
  const set = (patch) => onCustomize({ tune: { ...t, ...patch } });
  const chip = (on) => ({ background: on ? `${col}22` : 'transparent', border: `1px solid ${on ? col : C.border}`, borderRadius: 50, color: on ? C.text : C.textSoft, fontSize: 13, padding: '8px 13px', minHeight: 40, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" });
  const many = (k, all, was, title) => { const cur = now[k]; return (
    <div style={{ marginTop: 14 }}><div style={{ fontSize: 13, color: C.textSoft, marginBottom: 7 }}>{title} (up to 3)</div>
      <div role="group" aria-label={title} style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>{all.map((x) => { const on = cur.includes(x); return <button key={x} aria-pressed={on} disabled={(on && cur.length === 1) || (!on && cur.length >= 3)} onClick={() => { const next = on ? cur.filter((y) => y !== x) : [...cur, x]; set({ [k]: next.length === was.length && next.every((y) => was.includes(y)) ? [] : next }); }} style={{ ...chip(on), opacity: !on && cur.length >= 3 ? 0.65 : 1 }}>{x}</button>; })}</div></div>); };
  return (
    <section aria-label={`Adjust ${c.name}`} style={card}>
      <button aria-expanded={open} onClick={() => setOpen(!open)} style={{ width: '100%', minHeight: 40, background: 'none', border: 'none', padding: 0, color: C.text, textAlign: 'left', cursor: 'pointer', fontFamily: "'DM Sans',sans-serif", display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><span><span style={{ ...label, display: 'block', marginBottom: 3 }}>Adjust {c.name}</span><span style={{ fontSize: 13, color: C.textSoft }}>{isTuned(c) ? 'You’ve changed a few things' : 'As they were made'}</span></span><span aria-hidden>{open ? '−' : '+'}</span></button>
      {open && <>
        {TUNES.map(([k, title, options]) => <div key={k} style={{ marginTop: 14 }}><div style={{ fontSize: 13, color: C.textSoft, marginBottom: 7 }}>{title}</div><div role="group" aria-label={title} style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}><button aria-pressed={!t[k]} onClick={() => set({ [k]: '' })} style={chip(!t[k])}>As they are</button>{options.map(([v, text]) => <button key={v} aria-pressed={t[k] === v} onClick={() => set({ [k]: v })} style={chip(t[k] === v)}>{text}</button>)}</div></div>)}
        {many('interests', INTERESTS, born.interests, 'Drawn to')}{many('activities', PASTIMES, born.activities, 'Likes to do')}
        <p style={{ fontSize: 12, color: C.textDim, lineHeight: 1.5, margin: '12px 0 0' }}>This changes how {c.name} talks and what they lean toward. Memories, values and looks stay the same.</p>
        {isTuned(c) && <button onClick={() => onCustomize({ tune: {} })} style={{ ...chip(false), marginTop: 10 }}>Undo all changes</button>}
      </>}
    </section>
  );
}

// What has slowly developed between this companion and the person (lib/develop.js), with
// the reason for each thing, a way to take one back, and a way to start over.
function Growing({ c, card, label, remembers, hides, onCustomize, onReset }) {
  const [sure, setSure] = React.useState(false), on = learnsFrom(c), g = grownOf(c), taste = tookUp(c);
  const btn = { background: 'transparent', border: `1px solid ${C.border}`, borderRadius: 50, color: C.text, fontSize: 13, padding: '8px 13px', minHeight: 40, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" };
  const rows = remembers ? [
    ...g.picked.filter((x) => !hides(x.what, true)).map((x) => ({ key: x.key, title: `Has come to like ${x.what}`, why: `Came up on ${x.days.length}${x.days.length >= 8 ? ' or more' : ''} different days` })),
    ...g.shared.filter((x) => !hides(x.what, true)).map((x) => ({ key: x.key, title: `You keep coming back to ${x.what}`, why: `On ${x.days.length}${x.days.length >= 8 ? ' or more' : ''} different days` })),
    ...g.wishes.map((x) => ({ key: x.key, title: x.label, why: `You asked for this on ${x.days.length} different days` })),
  ] : [];
  return (
    <section aria-label={`How ${c.name} is developing`} style={card}>
      <div style={label}>How {c.name} is developing</div>
      {!remembers ? <div style={{ fontSize: 13, color: C.textSoft, lineHeight: 1.5 }}>Remembering is off, so nothing here is used or added.</div> : on && !rows.length && <div style={{ fontSize: 13, color: C.textSoft, lineHeight: 1.5 }}>Nothing yet. It takes a few different days together, never a single chat.</div>}
      {on && rows.map((r) => <div key={r.key} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '7px 0' }}><div style={{ flex: 1, minWidth: 0 }}><div style={{ fontSize: 14, overflowWrap: 'anywhere' }}>{r.title}</div><div style={{ fontSize: 12, color: C.textSoft }}>{r.why}</div></div><button aria-label={`Take back: ${r.title}`} onClick={() => onCustomize(dropGrown(c, r.key))} style={btn}>Take back</button></div>)}
      {on && remembers && taste && !hides(taste) && <div style={{ fontSize: 13, color: C.textSoft, lineHeight: 1.5, padding: '4px 0' }}>Likes {taste}, which they know from you.</div>}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '7px 0', fontSize: 14 }}><span>Let {c.name} develop</span><Toggle label={`Let ${c.name} develop`} on={on} onClick={() => onCustomize(setGrowing(c, !on))} /></div>
      <div style={{ fontSize: 12, color: C.textDim, lineHeight: 1.5 }}>This only adds to who {c.name} is. What came up in your private chat stays out of the group.</div>
      {(hasGrown(c) || sure) && (sure
        ? <div role="group" aria-label={`Reset how ${c.name} developed`} style={{ marginTop: 10 }}><div style={{ fontSize: 13, lineHeight: 1.5, marginBottom: 8 }}>{c.name} goes back to how they were at the start. Your chats, memories, closeness and everything you set by hand stay.</div><div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}><button onClick={() => { onReset(); setSure(false); }} style={btn}>Reset development</button><button onClick={() => setSure(false)} style={btn}>Cancel</button></div></div>
        : <button onClick={() => setSure(true)} style={{ ...btn, marginTop: 10 }}>Start over…</button>)}
    </section>
  );
}

// What the person decides about this companion. It limits how they act with you;
// it doesn't change who they are (lib/identity.js).
function Between({ c, under18, group, card, label, col, onCustomize }) {
  const b = boundsOf(c, under18), set = (patch) => onCustomize({ bounds: { ...(c.bounds || {}), ...patch } });
  const [note, setNote] = React.useState(b.note || '');
  const chip = (on) => ({ background: on ? `${col}22` : 'transparent', border: `1px solid ${on ? col : C.border}`, borderRadius: 50, color: on ? C.text : C.textSoft, fontSize: 13, padding: '8px 13px', minHeight: 40, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" });
  const row = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '7px 0', fontSize: 14 };
  return (
    <section aria-label={`Between you and ${c.name}`} style={card}>
      <div style={label}>Between you and {c.name}</div>
      <div style={{ fontSize: 13, color: C.textSoft, marginBottom: 8 }}>To me, {c.name} is</div>
      <div role="group" aria-label={`What ${c.name} is to you`} style={{ display: 'flex', flexWrap: 'wrap', gap: 7, marginBottom: 12 }}>{KINDS.map(([k, t]) => <button key={k} aria-pressed={b.kind === k} onClick={() => set({ kind: b.kind === k ? '' : k })} style={chip(b.kind === k)}>{t}</button>)}</div>
      {LIMITS.filter(([k]) => !(under18 && k === 'noRomance')).map(([k, t]) => <div key={k} style={row}><span>{t}</span><Toggle label={t} on={!!b[k]} onClick={() => set({ [k]: !b[k] })} /></div>)}
      {b.noFirst && <div style={{ fontSize: 12.5, color: C.textSoft, lineHeight: 1.5 }}>Reminders you set still arrive.</div>}
      {group && <><div style={{ fontSize: 13, color: C.textSoft, margin: '12px 0 8px' }}>In the group, {c.name} speaks</div>
        <div role="group" aria-label={`How much ${c.name} speaks in the group`} style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>{TALK.map(([k, t]) => <button key={k} aria-pressed={(c.talk || '') === k} onClick={() => onCustomize({ talk: k })} style={chip((c.talk || '') === k)}>{t}</button>)}</div></>}
      <label htmlFor="between" style={{ display: 'block', fontSize: 13, color: C.textSoft, margin: '14px 0 6px' }}>Anything else to respect</label>
      <input id="between" value={note} maxLength={160} onChange={(e) => setNote(e.target.value)} onBlur={() => { if (note.trim() !== (b.note || '')) set({ note: note.trim() }); }} placeholder="Keep it light in the mornings" style={{ width: '100%', boxSizing: 'border-box', background: C.bg, border: `1px solid ${C.border}`, borderRadius: 10, padding: '10px 12px', color: C.text, fontSize: 16, fontFamily: "'DM Sans',sans-serif" }} />
      <div style={{ fontSize: 12, color: C.textDim, lineHeight: 1.5, marginTop: 6 }}>{c.name} gets this with every message. For something nobody should remember, use Memories instead.</div>
    </section>
  );
}

export default function CompanionProfile({ companion: c, under18, trialStart, history, comps, bonds, memories, onForgetMemory, onShareMemory, onMemories, onCustomize, onResetGrown, remembers = true, hides = () => false, onPrivate, onSleepToggle, onDelete, onUnlock, onBack }) {
  const col = c.color.primary;
  const z = ZODIAC[c.zodiac];
  const sleeping = c.status === 'sleeping';
  const [editingName, setEditingName] = React.useState(false);
  const [draftName, setDraftName] = React.useState(c.name);
  const canEdit = onCustomize && c.status !== 'deleted';
  const layers = layersOf(c, history || []);
  const saveName = () => {
    const n = draftName.trim().slice(0, 24);
    if (n && n !== c.name) onCustomize({ name: n });
    setEditingName(false);
  };

  const ownership = () => {
    if (c.purchased) return 'Yours · free companion';
    if (!trialStart) return 'Trial companion';
    const left = trialDaysLeft(trialStart);
    if (left > 0) return `Trial · ${left} ${left === 1 ? 'day' : 'days'} left`;
    return 'Trial ended · memory limited';
  };

  const card = { width: '100%', background: C.surface, border: `1px solid ${C.border}`, borderRadius: 14, padding: 16, marginBottom: 10, textAlign: 'left' };
  const label = { fontSize: 11.5, color: C.textDim, letterSpacing: 2, textTransform: 'uppercase', marginBottom: 8 };
  const traits = c.builderTraits ? Object.values(c.builderTraits).flat().filter(Boolean) : [];
  const bond = bondInfo(history || []);
  const rels = relationshipsFor(c, comps || [], bonds || {});

  const action = (text, bg, onClick, { danger, outlined } = {}) => (
    <button onClick={onClick} style={{ width: '100%', padding: '13px', borderRadius: 12, marginBottom: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600, fontFamily: "'DM Sans',sans-serif", background: outlined ? 'transparent' : (danger ? `${bg}1f` : bg), color: danger ? bg : (outlined ? C.text : '#fff'), border: `1px solid ${danger ? `${bg}88` : (outlined ? C.border : bg)}` }}>{text}</button>
  );

  return (
    <Shell fill>
      <div style={{ padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 10, borderBottom: `1px solid ${C.border}` }}>
        <button aria-label="Back" onClick={onBack} style={{ background: 'none', border: 'none', color: C.textSoft, fontSize: 20, cursor: 'pointer' }}>←</button>
        <span style={{ fontSize: 15, fontWeight: 600 }}>{c.name}</span>
      </div>
      <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px 40px', textAlign: 'center' }}>
        <div style={{ width: 210, height: 210, margin: '4px auto 0', display: 'flex', alignItems: 'center', justifyContent: 'center', touchAction: 'none' }}>
          <SquishyBlob comp={c} size={200} interactive vitality={sleeping ? 0.3 : vitality(c, history || [])} softness={typeof c.blob === 'number' ? c.blob : null} mood={companionMood(c, history || [])} />
        </div>
        <div style={{ fontSize: 11.5, color: C.textDim, marginTop: 2 }}>Poke, drag & stretch {c.name} with one or two fingers — they're slime ✦</div>
        {editingName ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, margin: '16px 0 0' }}>
            <input autoFocus value={draftName} maxLength={24}
              onChange={(e) => setDraftName(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') saveName(); if (e.key === 'Escape') { setDraftName(c.name); setEditingName(false); } }}
              style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 26, fontWeight: 700, textAlign: 'center', background: C.surface, border: `1px solid ${col}88`, borderRadius: 10, color: C.text, padding: '4px 10px', width: 200, outline: 'none' }} />
            <button aria-label="Save name" onClick={saveName} style={{ background: `${col}22`, border: `1px solid ${col}`, color: col, borderRadius: 8, padding: '6px 8px', cursor: 'pointer', fontSize: 14 }}>✓</button>
          </div>
        ) : (
          <h1 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 30, fontWeight: 700, margin: '18px 0 0', display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            {c.name}
            {canEdit && <button aria-label={`Rename ${c.name}`} onClick={() => { setDraftName(c.name); setEditingName(true); }} style={{ background: 'none', border: 'none', color: C.textDim, fontSize: 15, cursor: 'pointer', padding: 2 }}>✎</button>}
          </h1>
        )}
        <p style={{ fontSize: 13, color: C.textSoft }}>{c.pronouns}</p>
        <div style={{ display: 'inline-block', margin: '8px 0 24px', padding: '4px 12px', borderRadius: 20, background: `${col}1f`, border: `1px solid ${col}66`, fontSize: 12, color: `color-mix(in srgb, ${col} 78%, white)`, fontWeight: 600 }}>{sleeping ? '💤 Sleeping' : (c.status === 'deleted' ? 'Gone' : '● Awake')}</div>

        <div style={card}><div style={label}>Astrology</div><div style={{ fontSize: 14 }}>{z.sym} {cap(c.zodiac)}</div><div style={{ fontSize: 12, color: C.textSoft }}>{z.el} · {z.trait}</div></div>
        {c.status !== 'deleted' && <div style={card}><div style={label}>Right now</div><div style={{ fontSize: 14, fontStyle: 'italic' }}>{c.name} is {layers.activity.doing}.</div>{!sleeping && <div style={{ fontSize: 13, lineHeight: 1.5, color: C.textSoft, marginTop: 6 }}>Working on: {layers.activity.project.name} ({layers.activity.project.stage}). Mood: {layers.mood.mood}.</div>}<div style={{ fontSize: 11.5, color: C.textDim, marginTop: 6 }}>A simulation the app runs for {c.name}. It passes, and doesn’t change who they are.</div></div>}
        {(() => { const i = layers.lasting, cut = (t) => t.split(';')[0], row = (t, v) => <div style={{ fontSize: 13, lineHeight: 1.5, marginBottom: 4 }}><span style={{ color: C.textSoft }}>{t}</span> {v}</div>; return <div style={card}><div style={label}>How {c.name} is</div>{row('Temperament:', cut(i.temperament))}{row('Drawn to:', i.interests.join(', '))}{row('Notices:', i.notices)}{row('Good at:', i.strengths.join(', '))}{row('Sense of humor:', cut(i.humor))}{row('Enjoys:', i.prefers)}{row('Cares about:', i.values.join(', '))}{!c.self && row('Will argue:', layers.evolving.opinions[0])}{row('Known to:', i.limits[0].replace('your', 'their').replace('you mean', 'they mean'))}</div>; })()}
        {canEdit && <Adjust c={c} card={card} label={label} col={col} onCustomize={onCustomize} />}
        {canEdit && onResetGrown && <Growing c={c} card={card} label={label} remembers={remembers} hides={hides} onCustomize={onCustomize} onReset={onResetGrown} />}
        {canEdit && <Between c={c} under18={under18} group={(comps || []).filter((x) => x.status !== 'deleted').length > 1} card={card} label={label} col={col} onCustomize={onCustomize} />}
        {c.dream?.text && <div style={card}><div style={label}>{sleeping ? 'Dreaming' : 'Last dream'}</div><div style={{ fontSize: 13.5, fontStyle: 'italic', lineHeight: 1.5, color: C.textSoft }}>💤 {c.dream.text}</div></div>}
        {c.self && (
          <div style={card}>
            <div style={label}>Who {c.name} is</div>
            {c.self.history && !humanPast(c.self.history) && <div style={{ fontSize: 13, lineHeight: 1.5, color: C.textSoft, marginBottom: 8 }}>{c.self.history}</div>}
            {c.self.values?.length > 0 && <div style={{ fontSize: 13, marginBottom: 4 }}><span style={{ color: C.textDim }}>Values:</span> {c.self.values.join(', ')}</div>}
            {c.self.dreams?.length > 0 && <div style={{ fontSize: 13, marginBottom: 4 }}><span style={{ color: C.textDim }}>Dreams of:</span> {c.self.dreams[0]}</div>}
            {c.self.opinions?.length > 0 && <div style={{ fontSize: 13 }}><span style={{ color: C.textDim }}>Will argue:</span> {c.self.opinions[0]}</div>}
            {c.want?.text && <div style={{ fontSize: 13, marginTop: 4 }}><span style={{ color: C.textDim }}>Wants:</span> {c.want.text}</div>}
            {c.shift?.text && <div style={{ fontSize: 13, marginTop: 4 }}><span style={{ color: C.textDim }}>Changing their mind:</span> {c.shift.text}</div>}
          </div>
        )}
        {c.letters?.length > 0 && (
          <div style={card}>
            <div style={label}>Letters from {c.name}</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 4 }}>
              {c.letters.slice(0, 5).map((l, i) => (
                <div key={i} style={{ borderLeft: `2px solid ${col}`, paddingLeft: 10 }}>
                  <div style={{ fontSize: 11.5, color: C.textDim, marginBottom: 3 }}>{(() => { try { return new Date(l.ts).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' }); } catch (x) { return ''; } })()}</div>
                  <div style={{ fontSize: 13, lineHeight: 1.55, color: C.text, whiteSpace: 'pre-wrap' }}>{l.text}</div>
                </div>
              ))}
            </div>
          </div>
        )}
        {c.growth?.length > 0 && (
          <div style={card}>
            <div style={label}>How {c.name} has grown</div>
            {c.bornAt && <div style={{ fontSize: 11, color: C.textDim, marginBottom: 8 }}>You've known each other {knownDuration(c)}.</div>}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
              {c.growth.slice(0, 6).map((g, i) => (
                <div key={i}>
                  <div style={{ fontSize: 11.5, color: C.textDim, marginBottom: 2 }}>{(() => { try { return new Date(g.ts).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' }); } catch (x) { return ''; } })()}</div>
                  <div style={{ fontSize: 13, lineHeight: 1.5, fontStyle: 'italic', color: C.text }}>"{g.text}"</div>
                </div>
              ))}
            </div>
          </div>
        )}
        {c.status !== 'deleted' && (() => {
          const st = closenessStage(c);
          return (
            <div style={card}>
              <div style={label}>Closeness with you</div>
              <div style={{ fontSize: 14, textTransform: 'capitalize' }}>{st.label}</div>
              <div style={{ height: 6, borderRadius: 4, background: C.surfaceUp, marginTop: 8, overflow: 'hidden' }}>
                <div style={{ width: `${Math.max(4, st.pct)}%`, height: '100%', background: `linear-gradient(90deg,${col},${col}88)` }} />
              </div>
              <div style={{ fontSize: 11, color: C.textDim, marginTop: 6 }}>Grows when you talk and spend time together.</div>
            </div>
          );
        })()}
        {c.journal?.length > 0 && (
          <div style={card}>
            <div style={label}>{c.name}'s journal</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 4 }}>
              {c.journal.slice(0, 8).map((e, i) => (
                <div key={i}>
                  <div style={{ fontSize: 11.5, color: C.textDim, marginBottom: 2 }}>{(() => { try { return new Date(e.ts).toLocaleDateString([], { month: 'short', day: 'numeric' }); } catch (x) { return ''; } })()}</div>
                  <div style={{ fontSize: 13, lineHeight: 1.5, fontStyle: 'italic', color: C.text }}>"{e.text}"</div>
                </div>
              ))}
            </div>
          </div>
        )}
        <div style={card}><div style={label}>Personality</div><div style={{ fontSize: 14, lineHeight: 1.4 }}>{c.personality}</div><div style={{ fontSize: 12, color: C.textSoft, marginTop: 4 }}>Quirk: {c.quirk}</div></div>
        {traits.length > 0 && (
          <div style={card}><div style={label}>Trait seeds</div><div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>{traits.map((t, i) => <span key={i} style={{ padding: '5px 10px', borderRadius: 20, background: C.surfaceUp, border: `1px solid ${C.border}`, fontSize: 11 }}>{t}</span>)}</div></div>
        )}
        {c.freeText && <div style={card}><div style={label}>Drawn toward</div><div style={{ fontSize: 14 }}>{c.freeText}</div></div>}
        {onCustomize && c.status !== 'deleted' && (
          <div style={card}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={label}>Appearance</span>
              <SquishyBlob comp={c} size={40} glow={false} softness={typeof c.blob === 'number' ? c.blob : null} />
            </div>
            {NEW_VISUALS && (
              <div role="radiogroup" aria-label={`${c.name}'s shape`} style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 200px))', gap: 10, justifyContent: 'center', margin: '10px 0 6px' }}>
                {['original', 'new'].map((style) => {
                  const on = wearsNew(c) === (style === 'new'), a = appearanceOf(c);
                  return (
                    <button key={style} role="radio" aria-checked={on} onClick={() => { if (!on) onCustomize(switchLook(c, style)); }}
                      style={{ background: C.surfaceUp, border: `2px solid ${on ? col : C.border}`, borderRadius: 16, padding: '4px 8px 12px', cursor: 'pointer', color: C.text, fontFamily: "'DM Sans',sans-serif", display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                      <SquishyBlob originalPad={20} comp={{ ...c, ...switchLook(c, style) }} size={132} glow={false} />
                      <span style={{ fontSize: 13, fontWeight: 600 }}>{style === 'new' ? 'Personality shape' : 'Original round'}</span>
                      <span style={{ fontSize: 11.5, color: C.textSoft, marginTop: 2 }}>{style === 'new' ? `${FORMS[a.form].name}, ${MATERIALS[a.material].name.toLowerCase()}` : 'The classic body'}</span>
                    </button>);
                })}
                <div style={{ gridColumn: '1 / -1', fontSize: 12, color: C.textSoft, textAlign: 'center' }}>Only the shape changes, and you can switch back any time.</div>
              </div>
            )}
            <div style={{ fontSize: 12, color: C.textSoft, margin: '6px 0 12px' }}>{c.colorName}</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
              {COMP_COLORS.map((opt) => {
                const on = opt.name === c.colorName;
                return (
                  <button key={opt.name} onClick={() => onCustomize({ color: { primary: opt.primary, glow: opt.glow, name: opt.name }, colorName: opt.name })} title={opt.name}
                    style={{ width: 34, height: 34, borderRadius: '50%', cursor: 'pointer', padding: 0, background: `radial-gradient(circle,${opt.primary},${opt.primary}66)`, border: on ? `2px solid ${C.text}` : `2px solid ${C.border}`, boxShadow: on ? `0 0 14px ${opt.glow}` : 'none' }} />
                );
              })}
              {/* Custom colour wheel — pick any colour. */}
              <label title="Custom colour" style={{ width: 34, height: 34, borderRadius: '50%', cursor: 'pointer', position: 'relative', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', border: `2px solid ${C.border}`, background: 'conic-gradient(red,#ff0,#0f0,#0ff,#00f,#f0f,red)' }}>
                <span style={{ position: 'absolute', inset: 6, borderRadius: '50%', background: C.surface, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, color: C.text }}>+</span>
                <input type="color" aria-label="Pick a custom colour" value={/^#[0-9a-fA-F]{6}$/.test(c.color?.primary || '') ? c.color.primary : '#7c5bf5'}
                  onChange={(e) => { const hex = e.target.value; onCustomize({ color: { primary: hex, glow: `${hex}59`, name: 'Custom' }, colorName: 'Custom' }); }}
                  style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer', width: '100%', height: '100%' }} />
              </label>
            </div>
            <div style={{ fontSize: 11, color: C.textDim, marginTop: 10 }}>Tap a swatch or the wheel to pick any colour — {c.name}'s avatar and chat recolour instantly.</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 14 }}>
              <span style={{ fontSize: 11, color: C.textSoft, whiteSpace: 'nowrap' }}>Firm</span>
              <input type="range" min="0" max="1" step="0.05" aria-label="How squishy this companion is"
                value={typeof c.blob === 'number' ? c.blob : 0.55}
                onChange={(e) => onCustomize({ blob: parseFloat(e.target.value) })}
                style={{ flex: 1, accentColor: col, cursor: 'pointer' }} />
              <span style={{ fontSize: 11, color: C.textSoft, whiteSpace: 'nowrap' }}>Squishy</span>
            </div>
            <div style={{ fontSize: 11, color: C.textDim, marginTop: 6 }}>How bouncy {c.name}'s goop feels when you touch it.</div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 16 }}>
              <div style={{ textAlign: 'left' }}>
                <div style={{ fontSize: 13, color: C.text }}>Constellation sigil</div>
                <div style={{ fontSize: 11, color: C.textDim }}>Show the stars on {c.name}'s avatar</div>
              </div>
              <button role="switch" aria-checked={c.showSigil !== false} aria-label="Show the constellation sigil"
                onClick={() => onCustomize({ showSigil: c.showSigil === false })}
                style={{ width: 44, height: 26, borderRadius: 50, border: 'none', cursor: 'pointer', background: c.showSigil !== false ? col : C.border, position: 'relative', transition: 'background 0.2s', flexShrink: 0 }}>
                <span style={{ position: 'absolute', top: 3, left: c.showSigil !== false ? 21 : 3, width: 20, height: 20, borderRadius: '50%', background: '#fff', transition: 'left 0.2s' }} />
              </button>
            </div>
          </div>
        )}
        {onCustomize && c.status !== 'deleted' && (() => {
          const local = localVoiceEnabled() && supportsLocalTts();
          const natural = naturalVoiceEnabled();
          const cv = c.voice && c.voice.kind === 'browser' ? c.voice : {};
          const devices = listBrowserVoices();
          const previewLine = `Hi, I'm ${c.name}. This is how I sound.`;
          return (
            <div style={card}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span style={label}>Voice</span>
                <button onClick={() => speakAs(previewLine, c)} style={{ background: `${col}1f`, border: `1px solid ${col}66`, color: col, borderRadius: 20, padding: '4px 12px', fontSize: 11, fontWeight: 600, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>▶ Preview</button>
              </div>
              {local ? (() => {
                const lv = c.voice && c.voice.kind === 'local' ? c.voice : {};
                const cur = { pitch: lv.pitch ?? 1, rate: lv.rate ?? 1, warmth: lv.warmth ?? 0, volume: lv.volume ?? 1 };
                const voiceWith = (patch) => ({ kind: 'local', voiceId: lv.voiceId, name: lv.name, pitch: cur.pitch, rate: cur.rate, warmth: cur.warmth, volume: cur.volume, ...patch });
                const setLV = (patch) => onCustomize({ voice: voiceWith(patch) });
                const prev = (patch) => speakAs(previewLine, { ...c, voice: voiceWith(patch) });
                const sld = (labelLeft, labelRight, k, min, max, step) => (
                  <div style={{ marginBottom: 11 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: C.textSoft, marginBottom: 3 }}>
                      <span>{labelLeft}</span><span style={{ color: C.textDim }}>{labelRight}</span>
                    </div>
                    <input type="range" min={min} max={max} step={step} value={cur[k]} aria-label={`${labelLeft} to ${labelRight}`}
                      onChange={(e) => setLV({ [k]: +e.target.value })}
                      onPointerUp={(e) => prev({ [k]: +e.target.value })}
                      style={{ width: '100%', accentColor: col, cursor: 'pointer' }} />
                  </div>
                );
                return (
                  <>
                    <div style={{ fontSize: 11, color: C.textSoft, marginBottom: 10 }}>
                      {lv.voiceId ? `Realistic on-device voice for ${c.name} — pick a voice, then fine-tune below.` : `Auto-matched to ${c.name}'s vibe — tap ▶ to hear one, tap the name to keep it, then fine-tune below.`}
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
                      {LOCAL_VOICE_PRESETS.map((p) => {
                        const on = lv.voiceId === p.id;
                        return (
                          <div key={p.id} style={{ display: 'flex', alignItems: 'stretch', background: on ? `${col}1f` : C.surfaceUp, border: `1px solid ${on ? col : C.border}`, borderRadius: 10, overflow: 'hidden' }}>
                            <button aria-label={`Preview ${p.name}`} onClick={() => prev({ voiceId: p.id, name: p.name })}
                              style={{ background: 'none', border: 'none', borderRight: `1px solid ${on ? `${col}55` : C.border}`, color: on ? col : C.textSoft, padding: '0 9px', cursor: 'pointer', fontSize: 11 }}>▶</button>
                            <button onClick={() => setLV({ voiceId: p.id, name: p.name })}
                              style={{ textAlign: 'left', background: 'none', border: 'none', padding: '7px 11px', cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>
                              <div style={{ fontSize: 12, color: on ? col : C.text, fontWeight: 600 }}>{p.name}</div>
                              <div style={{ fontSize: 11.5, color: C.textDim }}>{p.vibe}</div>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                    {sld('Deep', 'High', 'pitch', 0.7, 1.5, 0.02)}
                    {sld('Slow', 'Fast', 'rate', 0.6, 1.4, 0.02)}
                    {sld('Bright', 'Warm', 'warmth', -1, 1, 0.05)}
                    {sld('Soft', 'Full', 'volume', 0.2, 1, 0.05)}
                    <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                      <button onClick={() => speakAs(previewLine, c)} style={{ flex: 1, background: `${col}1f`, border: `1px solid ${col}66`, color: col, borderRadius: 10, padding: '9px', fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>▶ Preview voice</button>
                      {c.voice?.kind === 'local' && <button onClick={() => onCustomize({ voice: null })} style={{ background: 'none', border: `1px solid ${C.border}`, color: C.textSoft, borderRadius: 10, padding: '9px 14px', fontSize: 12, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>Reset to auto</button>}
                    </div>
                  </>
                );
              })() : natural ? (
                <>
                  <div style={{ fontSize: 11, color: C.textSoft, marginBottom: 10 }}>
                    {c.voice?.kind === 'natural' ? `Pick a natural voice for ${c.name}.` : `Auto-matched to ${c.name}'s vibe — tap ▶ to hear one, tap the name to keep it.`}
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {NATURAL_VOICE_PRESETS.map((p) => {
                      const on = c.voice?.kind === 'natural' && c.voice.voiceId === p.id;
                      return (
                        <div key={p.id} style={{ display: 'flex', alignItems: 'stretch', background: on ? `${col}1f` : C.surfaceUp, border: `1px solid ${on ? col : C.border}`, borderRadius: 10, overflow: 'hidden' }}>
                          <button aria-label={`Preview ${p.name}`} onClick={() => speakAs(previewLine, { ...c, voice: { kind: 'natural', voiceId: p.id, name: p.name } })}
                            style={{ background: 'none', border: 'none', borderRight: `1px solid ${on ? `${col}55` : C.border}`, color: on ? col : C.textSoft, padding: '0 9px', cursor: 'pointer', fontSize: 11 }}>▶</button>
                          <button onClick={() => onCustomize({ voice: { kind: 'natural', voiceId: p.id, name: p.name } })}
                            style={{ textAlign: 'left', background: 'none', border: 'none', padding: '7px 11px', cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>
                            <div style={{ fontSize: 12, color: on ? col : C.text, fontWeight: 600 }}>{p.name}</div>
                            <div style={{ fontSize: 11.5, color: C.textDim }}>{p.vibe}</div>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : (() => {
                const eff = c.voice && c.voice.kind === 'browser' ? c.voice : null;
                const autoTone = browserToneFor(c);
                const cur = {
                  voiceURI: eff?.voiceURI || '',
                  pitch: eff?.pitch ?? autoTone.pitch,
                  rate: eff?.rate ?? autoTone.rate,
                  melodic: eff?.melodic ?? DEFAULT_MELODIC,
                  volume: eff?.volume ?? 1,
                };
                const voiceWith = (patch) => ({ kind: 'browser', voiceURI: cur.voiceURI, pitch: cur.pitch, rate: cur.rate, melodic: cur.melodic, volume: cur.volume, ...patch });
                const setV = (patch) => onCustomize({ voice: voiceWith(patch) });
                const prev = (patch) => speakAs(previewLine, { ...c, voice: voiceWith(patch) });
                // Natural/neural voices first — they sound the most human.
                const ranked = [...devices].sort((a, b) => (isNaturalVoice(b) ? 1 : 0) - (isNaturalVoice(a) ? 1 : 0));
                const hasNatural = ranked.some(isNaturalVoice);
                // Inlined (not a nested component) so dragging never remounts the input.
                const sld = (labelLeft, labelRight, k, min, max, step) => (
                  <div style={{ marginBottom: 11 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: C.textSoft, marginBottom: 3 }}>
                      <span>{labelLeft}</span><span style={{ color: C.textDim }}>{labelRight}</span>
                    </div>
                    <input type="range" min={min} max={max} step={step} value={cur[k]} aria-label={`${labelLeft} to ${labelRight}`}
                      onChange={(e) => setV({ [k]: +e.target.value })}
                      onPointerUp={(e) => prev({ [k]: +e.target.value })}
                      style={{ width: '100%', accentColor: col, cursor: 'pointer' }} />
                  </div>
                );
                return (
                  <>
                    <div style={{ fontSize: 11, color: C.textSoft, marginBottom: 10 }}>
                      {eff ? `Fine-tune ${c.name}'s voice.` : `Auto-matched to ${c.name}'s pronouns + vibe — adjust anything below to make it yours.`}
                    </div>
                    {devices.length > 0 ? (
                      <>
                        <select value={cur.voiceURI} onChange={(e) => { setV({ voiceURI: e.target.value }); prev({ voiceURI: e.target.value }); }}
                          style={{ width: '100%', background: C.bg, border: `1px solid ${C.border}`, borderRadius: 9, padding: '9px 10px', fontSize: 12, color: C.text, outline: 'none', marginBottom: hasNatural ? 4 : 12 }}>
                          <option value="">Auto voice</option>
                          {ranked.map((v) => <option key={v.voiceURI} value={v.voiceURI}>{v.name}{isNaturalVoice(v) ? ' · Natural' : ''}</option>)}
                        </select>
                        {hasNatural && <div style={{ fontSize: 11.5, color: C.textDim, marginBottom: 12 }}>Voices marked “Natural” sound the most human — try one of those first.</div>}
                      </>
                    ) : (
                      <div style={{ fontSize: 11, color: C.textDim, marginBottom: 10 }}>No system voices detected — the sliders still apply.</div>
                    )}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
                      {VOICE_TONES.map((t) => {
                        const on = Math.abs(cur.pitch - t.pitch) < 0.001 && Math.abs(cur.rate - t.rate) < 0.001;
                        return (
                          <button key={t.key} onClick={() => { setV({ pitch: t.pitch, rate: t.rate }); prev({ pitch: t.pitch, rate: t.rate }); }}
                            style={{ background: on ? `${col}1f` : 'transparent', border: `1px solid ${on ? col : C.border}`, color: on ? col : C.textSoft, borderRadius: 20, padding: '6px 13px', fontSize: 12, cursor: 'pointer', fontWeight: on ? 600 : 400, fontFamily: "'DM Sans',sans-serif" }}>{t.label}</button>
                        );
                      })}
                    </div>
                    {sld('Deep', 'High', 'pitch', 0.5, 1.8, 0.02)}
                    {sld('Slow', 'Fast', 'rate', 0.6, 1.3, 0.02)}
                    {sld('Flat', 'Melodic', 'melodic', 0, 1, 0.05)}
                    {sld('Soft', 'Full', 'volume', 0.2, 1, 0.05)}
                    <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                      <button onClick={() => speakAs(previewLine, c)} style={{ flex: 1, background: `${col}1f`, border: `1px solid ${col}66`, color: col, borderRadius: 10, padding: '9px', fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>▶ Preview voice</button>
                      {eff && <button onClick={() => onCustomize({ voice: null })} style={{ background: 'none', border: `1px solid ${C.border}`, color: C.textSoft, borderRadius: 10, padding: '9px 14px', fontSize: 12, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>Reset to auto</button>}
                    </div>
                  </>
                );
              })()}
            </div>
          );
        })()}
        {rels.length > 0 && (
          <div style={card}>
            <div style={label}>Relationships</div>
            {rels.map((r) => {
              const other = (comps || []).find((o) => o.name === r.name);
              const view = other && c.peerViews?.[other.id]?.text;
              return (
                <div key={r.name} style={{ marginBottom: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ width: 9, height: 9, borderRadius: '50%', background: r.color || C.glow1, flexShrink: 0 }} />
                    <span style={{ fontSize: 13, flex: 1 }}>{r.name}</span>
                    <span style={{ fontSize: 11, color: C.textSoft, textTransform: 'capitalize' }}>{r.label}</span>
                  </div>
                  {view && <div style={{ fontSize: 11.5, color: C.textDim, fontStyle: 'italic', margin: '2px 0 0 17px' }}>"{view}"</div>}
                </div>
              );
            })}
          </div>
        )}
        {(() => {
          const { core, persona } = splitMemories(memories || []);
          const memCard = (title, blurb, items) => items.length > 0 && (
            <div style={card}>
              <div style={label}>{title}</div>
              <div style={{ fontSize: 11, color: C.textDim, marginBottom: 10 }}>{blurb}</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                {items.slice(0, 30).map((m) => (
                  <div key={m.id} style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                    <span style={{ width: 6, height: 6, borderRadius: '50%', background: col, marginTop: 7, flexShrink: 0 }} />
                    <span style={{ fontSize: 13, lineHeight: 1.4, flex: 1, color: C.text }}>{m.text}
                      {onShareMemory && m.scope !== 'group' && <button title={`Only ${c.name} knows this`} onClick={() => { if (window.confirm(`Let your other companions know this too? "${m.text}"`)) onShareMemory(m.id); }} style={{ display: 'block', background: 'none', border: 'none', color: C.textDim, cursor: 'pointer', fontSize: 11.5, padding: '2px 0 0', fontFamily: "'DM Sans',sans-serif" }}>🔒 only {c.name} · share</button>}
                    </span>
                    {onForgetMemory && (
                      <button aria-label={`Forget: ${m.text}`} onClick={() => { if (window.confirm(`Forget “${m.text}”? Every companion forgets it, and won’t pick it up again from your old chats.`)) onForgetMemory(m.id); }}
                        style={{ background: 'none', border: 'none', color: C.textDim, cursor: 'pointer', fontSize: 16, lineHeight: 1, padding: '0 2px', flexShrink: 0 }}>×</button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          );
          return (
            <>
              {memCard(`What ${c.name} remembers about you`, 'Facts picked up from your conversations. Tap × and every companion forgets it.', core)}
              {memCard(`${c.name}'s sense of you`, 'How you come across — humour, interests, the way you talk. Built up over time.', persona)}
              {onMemories && <button onClick={onMemories} style={{ ...card, width: '100%', textAlign: 'left', cursor: 'pointer', color: C.link, fontSize: 13, fontWeight: 600, fontFamily: "'DM Sans',sans-serif" }}>Correct, share or limit what {c.name} remembers ›</button>}
            </>
          );
        })()}
        <div style={card}>
          <div style={label}>Your bond</div>
          <div style={{ fontSize: 14, textTransform: 'capitalize' }}>{bond.label}</div>
          <div style={{ fontSize: 12, color: C.textSoft, marginTop: 2 }}>
            {bond.messages} message{bond.messages === 1 ? '' : 's'} together{bond.recentMood ? ` · attuned to your recent ${bond.recentMood} streak` : ''}
          </div>
        </div>
        <div style={card}><div style={label}>Access</div><div style={{ fontSize: 14 }}>{ownership()}</div></div>

        <div style={{ height: 14 }} />
        {c.status !== 'deleted' && (
          <>
            {!c.purchased && trialStart && action(`Unlock ${c.name} · ${COMPANION_PRICE}`, C.glow1, onUnlock)}
            {c.status === 'awake' && action('Open private chat', col, onPrivate, { outlined: !c.purchased && trialStart })}
            {action(sleeping ? `Wake ${c.name}` : `Put ${c.name} to sleep`, C.surfaceUp, onSleepToggle, { outlined: true })}
            {action(`Delete ${c.name}`, C.danger, onDelete, { danger: true })}
          </>
        )}
      </div>
    </Shell>
  );
}
