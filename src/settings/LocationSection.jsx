import React, { useState } from 'react';
import { locationEnabled, locationLabel, requestLocation, setLabel, clearLocation, getFavPlaces, addCurrentAsFavorite, removeFavPlace, locationSupported } from '../lib/location.js';
import { section, card } from './ui.jsx';
import { C } from '../theme.js';

export default function LocationSection() {
  const [locOn, setLocOn] = useState(locationEnabled());
  const [locArea, setLocArea] = useState(locationLabel());
  const [locBusy, setLocBusy] = useState(false);
  const [locErr, setLocErr] = useState(null);
  const [locManual, setLocManual] = useState(false);
  const [locInput, setLocInput] = useState('');
  async function useMyLocation() {
    if (locBusy) return;
    setLocErr(null); setLocBusy(true);
    try {
      await requestLocation();
      setLocOn(true); setLocArea(locationLabel()); setLocManual(false);
    } catch (e) { setLocErr(String(e.message || e)); }
    setLocBusy(false);
  }
  function saveManual() {
    if (!locInput.trim()) return;
    setLabel(locInput.trim());
    setLocOn(true); setLocArea(locationLabel()); setLocManual(false); setLocInput(''); setLocErr(null);
  }
  function turnOffLocation() {
    clearLocation();
    setLocOn(false); setLocArea(null); setLocManual(false); setLocErr(null);
  }

  // Favorite places (on-device): saved spots for proximity nudges.
  const [favs, setFavs] = useState(getFavPlaces());
  const [favName, setFavName] = useState('');
  const [favBusy, setFavBusy] = useState(false);
  const [favErr, setFavErr] = useState(null);
  async function addFav() {
    if (favBusy) return;
    setFavErr(null); setFavBusy(true);
    try { await addCurrentAsFavorite(favName); setFavs(getFavPlaces()); setFavName(''); }
    catch (e) { setFavErr(String(e.message || e)); }
    setFavBusy(false);
  }
  function delFav(id) { removeFavPlace(id); setFavs(getFavPlaces()); }

  return (
    <>
      <div style={{ height: 10 }} />
      {section('Location')}
      {locOn ? (
        <div style={{ ...card }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div><div style={{ fontSize: 13 }}>{locArea || 'Your area'}</div><div style={{ fontSize: 11, color: C.textDim }}>Companions can suggest local ideas</div></div>
            <button onClick={turnOffLocation} style={{ background: 'none', border: 'none', color: C.danger, fontSize: 12, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>Turn off</button>
          </div>
          <div style={{ display: 'flex', gap: 14, marginTop: 10 }}>
            {locationSupported() && <button onClick={useMyLocation} disabled={locBusy} style={{ background: 'none', border: 'none', color: C.glow1, fontSize: 12, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif", padding: 0 }}>{locBusy ? 'Updating…' : 'Update location'}</button>}
            <button onClick={() => { setLocManual(true); setLocInput(locArea || ''); }} style={{ background: 'none', border: 'none', color: C.textSoft, fontSize: 12, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif", padding: 0 }}>Edit area</button>
          </div>
          {locErr && <div style={{ fontSize: 11, color: C.danger, marginTop: 8 }}>{locErr}</div>}
        </div>
      ) : (
        <div style={{ ...card }}>
          <div style={{ fontSize: 13 }}>Share your location</div>
          <div style={{ fontSize: 11, color: C.textDim, lineHeight: 1.5, marginTop: 2 }}>Let companions tailor suggestions to where you are. Your precise location stays on this device — only a general area is used.</div>
          <div style={{ display: 'flex', gap: 14, marginTop: 10 }}>
            {locationSupported() && <button className="bp" onClick={useMyLocation} disabled={locBusy} style={{ padding: '8px 16px', fontSize: 12 }}>{locBusy ? 'Locating…' : 'Use my location'}</button>}
            <button onClick={() => { setLocManual(true); setLocInput(''); }} style={{ background: 'none', border: 'none', color: C.glow1, fontSize: 12, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>Enter manually</button>
          </div>
          {locErr && <div style={{ fontSize: 11, color: C.danger, marginTop: 8 }}>{locErr}</div>}
        </div>
      )}
      {locManual && (
        <div style={{ ...card, display: 'flex', gap: 8 }}>
          <input value={locInput} onChange={(e) => setLocInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && saveManual()} placeholder="City, region (e.g. Atlanta, GA)" style={{ flex: 1, background: C.bg, border: `1px solid ${C.border}`, borderRadius: 8, padding: '9px 12px', fontSize: 13, color: C.text, outline: 'none' }} />
          <button onClick={saveManual} style={{ background: C.glow1, border: 'none', borderRadius: 8, color: '#fff', fontSize: 13, padding: '0 14px', cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>Save</button>
        </div>
      )}

      {locOn && (
        <div style={{ ...card }}>
          <div style={{ fontSize: 13 }}>Favorite places</div>
          <div style={{ fontSize: 11, color: C.textDim, lineHeight: 1.5, marginTop: 2 }}>Save spots you love. When you're near one, a companion may nudge you with an idea — proximity is checked entirely on your device; coordinates never leave it.</div>
          {favs.length > 0 && (
            <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
              {favs.map((f) => (
                <div key={f.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: C.surface, border: `1px solid ${C.border}`, borderRadius: 9, padding: '7px 10px' }}>
                  <span style={{ fontSize: 12.5 }}>📍 {f.name}</span>
                  <button onClick={() => delFav(f.id)} aria-label={`Remove ${f.name}`} style={{ background: 'none', border: 'none', color: C.textDim, fontSize: 15, cursor: 'pointer', lineHeight: 1 }}>×</button>
                </div>
              ))}
            </div>
          )}
          {locationSupported() ? (
            <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
              <input value={favName} onChange={(e) => setFavName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addFav()} placeholder="Name this spot (e.g. The Coffee Place)" style={{ flex: 1, background: C.bg, border: `1px solid ${C.border}`, borderRadius: 8, padding: '9px 12px', fontSize: 13, color: C.text, outline: 'none' }} />
              <button onClick={addFav} disabled={favBusy} style={{ background: `${C.glow1}22`, border: `1px solid ${C.glow1}`, borderRadius: 8, color: C.glow1, fontSize: 13, fontWeight: 600, padding: '0 14px', cursor: 'pointer', fontFamily: "'DM Sans',sans-serif", whiteSpace: 'nowrap' }}>{favBusy ? 'Saving…' : 'Add here'}</button>
            </div>
          ) : <div style={{ fontSize: 11, color: C.textDim, marginTop: 8 }}>This device can't access location.</div>}
          {favErr && <div style={{ fontSize: 11, color: C.danger, marginTop: 8 }}>{favErr}</div>}
        </div>
      )}
    </>
  );
}
