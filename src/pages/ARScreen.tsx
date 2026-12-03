/**
 * Storyboard screens 4–7: the AR camera, "You found an Egg!", "It's Hatching!" and "New Friend!".
 * Hosts one of three honest modes:
 *   - World AR  (WebXR immersive-ar + hit test + anchors)  → Android Chrome etc.
 *   - Marker AR (MindAR image tracking on the live camera) → iPhone & others
 *   - 3D Preview (no camera, clearly labelled)             → anything with WebGL
 */
import { useEffect, useRef, useState } from 'react';
import type { Go } from '../App';
import { Button, IconButton, SoundToggle, Toast } from '../components/UI';
import { EggIcon, IconBack, IconBook, IconCamera, IconCube, IconFollow, IconMarker, IconPrint } from '../components/Icons';
import { CharacterArt, IconBulb, IconReticle, SpottedEgg } from '../components/Art';
import { Wave } from '../components/Chrome';
import { FoundEgg, HatchingHUD, NewFriend } from '../components/StoryOverlays';
import { DINOSAURS, DINO_BY_ID, TOTAL_DINOS, type DinoId } from '../data/dinosaurs';
import { HINTS } from '../data/story';
import { ARTS } from '../characters/thumbnails';
import { progress, useProgress } from '../game/progress';
import { sfx, speak } from '../audio/sound';
import { WebXRMode, isWebXRARSupported } from '../ar/WebXRMode';
import { MarkerMode } from '../ar/MarkerMode';
import { PreviewMode } from '../ar/PreviewMode';
import type { PlayWorld } from '../game/PlayWorld';

type Kind = 'xr' | 'marker' | 'preview';
type Phase = 'select' | 'starting' | 'running' | 'error';
type Stage = 'scan' | 'egg' | 'hatching' | 'baby' | 'idle';
type AnyMode = WebXRMode | MarkerMode | PreviewMode;

const FRIEND_LINES = ['Yay! Best friends forever!', 'Friends! This is the best day ever!', 'Hooray! I have a friend!'];

export function ARScreen({ go }: { go: Go }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const modeRef = useRef<AnyMode | null>(null);
  const bubbleEl = useRef<HTMLDivElement>(null);
  const bubbleIdRef = useRef<DinoId | null>(null);
  const bubbleTimer = useRef<number>();
  const toastTimer = useRef<number>();
  const hintTimer = useRef<number>();

  const [kind, setKind] = useState<Kind | null>(null);
  const [phase, setPhase] = useState<Phase>('select');
  const [xrOK, setXrOK] = useState<boolean | null>(null);
  const [status, setStatus] = useState<{ text: string; p?: number }>({ text: '' });
  const [error, setError] = useState('');
  const [surface, setSurface] = useState(false);
  const [stage, setStage] = useState<Stage>('idle');
  const [currentId, setCurrentId] = useState<DinoId | null>(null);
  const [found, setFound] = useState<DinoId | null>(null);       // screen 5
  const [hatchAt, setHatchAt] = useState(0);                       // screen 6
  const [card, setCard] = useState<DinoId | null>(null);          // screen 7
  const [bubble, setBubble] = useState<{ id: DinoId; text: string; key: number } | null>(null);
  const [toast, setToast] = useState<{ text: string; img?: string; key: number } | null>(null);
  const [hintOn, setHintOn] = useState(true);
  const [book, setBook] = useState(false);
  const [follow, setFollow] = useState(false);
  const [markerSeen, setMarkerSeen] = useState<DinoId | null>(null);
  const p = useProgress();

  const hasCamera = !!navigator.mediaDevices?.getUserMedia;
  const secure = window.isSecureContext;
  const allFound = p.collected.length === TOTAL_DINOS;

  useEffect(() => { isWebXRARSupported().then(setXrOK); }, []);
  useEffect(() => () => { stopMode(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  /* ---------- helpers ---------- */

  function stopMode() {
    const m = modeRef.current;
    modeRef.current = null;
    document.documentElement.classList.remove('xr-active');
    if (m) void m.stop();
  }

  function showBubble(id: DinoId, text: string, ms = 6000) {
    bubbleIdRef.current = id;
    setBubble({ id, text, key: Date.now() });
    window.clearTimeout(bubbleTimer.current);
    bubbleTimer.current = window.setTimeout(() => { setBubble(null); bubbleIdRef.current = null; }, ms);
    modeRef.current?.world.say(id);
  }

  function showToast(text: string, img?: string) {
    setToast({ text, img, key: Date.now() });
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3200);
  }

  function flashHint() {
    setHintOn(true);
    window.clearTimeout(hintTimer.current);
    hintTimer.current = window.setTimeout(() => setHintOn(false), 6000);
  }

  /** keeps the speech bubble floating above the dinosaur's head */
  function positionBubble() {
    const id = bubbleIdRef.current, el = bubbleEl.current, m = modeRef.current;
    if (!id || !el || !m) return;
    let cam, w, h;
    if (m instanceof WebXRMode) { cam = m.bubbleCamera(); w = window.innerWidth; h = window.innerHeight; }
    else { cam = m.camera; w = rootRef.current!.clientWidth; h = rootRef.current!.clientHeight; }
    const a = m.world.bubbleAnchor(id, cam, w, h);
    const x = Math.max(120, Math.min(w - 120, a.x));
    const y = Math.max(150, Math.min(h - 160, a.y - 8));
    el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
    el.style.opacity = a.visible ? '1' : '0';
  }

  function attachWorld(world: PlayWorld) {
    world.autoHatch = false; // storyboard: tapping an egg opens "You found an Egg!" first
    world.cb = {
      onEggTapped(id) { setFound(id); setCurrentId(id); setCard(null); },
      onHatchStart(id) { setStage('hatching'); setCurrentId(id); setCard(null); setHatchAt(performance.now()); },
      onHatched(id) {
        progress.markHatched(id);
        const d = DINO_BY_ID[id];
        setStage('baby'); setCurrentId(id);
        showBubble(id, d.hatchGreeting, 7000);
        speak(d.hatchGreeting, d);
        window.setTimeout(() => { if (modeRef.current) setCard(id); }, 2600);
      },
      onBabyTapped(id) {
        const d = DINO_BY_ID[id];
        const line = d.tapLines[Math.floor(Math.random() * d.tapLines.length)];
        showBubble(id, line, 4500);
        speak(line, d);
        setCurrentId(id);
        window.setTimeout(() => { if (modeRef.current) setCard(id); }, 900);
      },
    };
  }

  function hatchFound() {
    const id = found;
    setFound(null);
    if (id) modeRef.current?.world.hatch(id);
  }

  function nextEggId(world: PlayWorld): DinoId | null {
    return DINOSAURS.find((d) => !progress.get().collected.includes(d.id) && !world.has(d.id))?.id ?? null;
  }

  function placeNext() {
    const m = modeRef.current;
    if (!(m instanceof WebXRMode) || !m.placing) return;
    const id = nextEggId(m.world);
    if (!id) return;
    if (m.placeEgg(id)) {
      sfx.place();
      m.placing = false;
      setStage('egg'); setCurrentId(id); flashHint();
    }
  }

  function befriend(id: DinoId) {
    const d = DINO_BY_ID[id];
    progress.collect(id);
    modeRef.current?.world.celebrate(id);
    sfx.collect();
    const line = FRIEND_LINES[d.order % FRIEND_LINES.length];
    speak(line, d);
    setCard(null);
    showBubble(id, line, 3500);
    const n = progress.get().collected.length;
    showToast(`${d.name} joined your Dino Family! ${n}/${TOTAL_DINOS}`, ARTS[id]);
    const m = modeRef.current;
    if (n >= TOTAL_DINOS) { window.setTimeout(() => sfx.celebrate(), 1200); setStage('idle'); return; }
    if (m instanceof WebXRMode) window.setTimeout(() => { if (modeRef.current === m) { m.placing = true; setStage('scan'); flashHint(); } }, 2600);
    else setStage('idle');
  }

  /* ---------- starting the modes (called straight from taps) ---------- */

  async function startXR() {
    if (!rootRef.current) return;
    setKind('xr'); setPhase('starting'); setStatus({ text: 'Starting AR camera…' });
    const m = new WebXRMode(rootRef.current, {
      onSurface: setSurface,
      onEnd: () => {
        document.documentElement.classList.remove('xr-active');
        if (modeRef.current === m) { modeRef.current = null; void m.stop(); }
        setPhase('select'); setCard(null); setFound(null); setBubble(null); setFollow(false);
      },
      onFrame: positionBubble,
    });
    modeRef.current = m;
    attachWorld(m.world);
    m.onPlaceRequest = placeNext;
    try {
      await m.start();
      document.documentElement.classList.add('xr-active');
      setPhase('running'); setStage('scan'); flashHint();
    } catch (e) {
      modeRef.current = null; void m.stop();
      setError(`World AR could not start: ${(e as Error).message || 'the AR session was refused'}. You can try Marker AR or the 3D Preview instead.`);
      setPhase('error');
    }
  }

  async function startMarker() {
    if (!sceneRef.current) return;
    setKind('marker'); setPhase('starting'); setStatus({ text: 'Waiting for camera permission…' });
    const m = new MarkerMode(sceneRef.current, {
      onStatus: (text, pr) => setStatus({ text, p: pr }),
      onTargetFound: (id) => {
        setMarkerSeen(id);
        const e = m.world.entities.get(id);
        if (e?.state === 'egg') { setStage('egg'); setCurrentId(id); }
        else if (e?.state === 'baby') { const d = DINO_BY_ID[id]; showBubble(id, d.tapLines[0], 3500); }
      },
      onTargetLost: (id) => setMarkerSeen((cur) => (cur === id ? null : cur)),
      onFrame: positionBubble,
    });
    modeRef.current = m;
    attachWorld(m.world);
    try {
      await m.start();
      setPhase('running'); setStage('idle'); flashHint();
    } catch (e) {
      modeRef.current = null; m.stop();
      const err = e as DOMException;
      setError(err?.name === 'NotAllowedError'
        ? 'Camera permission was denied. Allow camera access for this site in your browser settings, then try again — or play the 3D Preview.'
        : `Marker AR could not start: ${err?.message || err}.`);
      setPhase('error');
    }
  }

  function startPreview() {
    if (!sceneRef.current) return;
    setKind('preview');
    const m = new PreviewMode(sceneRef.current);
    m.onFrame = positionBubble;
    modeRef.current = m;
    attachWorld(m.world);
    setPhase('running'); setStage('idle'); flashHint();
  }

  function exitMode() {
    stopMode();
    setPhase('select'); setKind(null); setCard(null); setFound(null); setBubble(null); setBook(false); setFollow(false); setMarkerSeen(null);
  }

  /* ---------- derived UI ---------- */

  const cur = currentId ? DINO_BY_ID[currentId] : null;
  const curIsFriend = currentId ? p.collected.includes(currentId) : false;
  let hint = '';
  let scanning = false;
  if (phase === 'running') {
    if (kind === 'xr') {
      if (stage === 'scan') { scanning = !surface; hint = surface ? 'I see the ground! Tap the big button to uncover an egg.' : HINTS.scanning; }
      else if (stage === 'egg') hint = HINTS.tapEgg;
      else if (stage === 'baby' && cur) hint = curIsFriend ? `Tap ${cur.name} to play!` : `Tap ${cur.name} to make friends!`;
      else hint = allFound ? 'You found every baby!' : 'Tap a baby dino to play with it.';
    } else if (kind === 'marker') {
      scanning = !markerSeen;
      if (!markerSeen) hint = HINTS.marker;
      else if (stage === 'egg') hint = HINTS.tapEgg;
      else hint = `Tap ${DINO_BY_ID[markerSeen].name} to play!`;
    } else if (kind === 'preview') {
      hint = stage === 'baby' && cur && !curIsFriend ? `Tap ${cur.name} to make friends!` : 'Drag to look around. Tap a glowing egg!';
    }
  }
  const showHint = hint && stage !== 'hatching' && (hintOn || scanning);
  const canBefriend = (id: DinoId) => !p.collected.includes(id) && modeRef.current?.world.entities.get(id)?.state === 'baby';
  const canPlace = kind === 'xr' && stage === 'scan' && surface;
  const overlayOpen = !!found || !!card || book;

  /* ---------- render ---------- */

  return (
    <div className="screen screen--bleed" style={{ background: '#1D1520' }}>
      <div ref={rootRef} className={`ar-root ${phase === 'running' && kind === 'xr' ? 'ar-root--xr' : ''}`}>
        <div
          ref={sceneRef}
          style={{ position: 'absolute', inset: 0 }}
          onPointerUp={(e) => { const m = modeRef.current; if (m instanceof MarkerMode) m.tap(e.clientX, e.clientY); }}
        />

        {/* ---------- gear select ---------- */}
        {(phase === 'select' || phase === 'error') && (
          <div className="sb-screen pick" style={{ zIndex: 10 }}>
            <div className="pick-head">
              <div className="sb-topbar">
                <IconButton label="Back to the map" onClick={() => go('explore')}><IconBack /></IconButton>
                <div className="sb-topbar__right">
                  <span className="ar2-counter"><EggIcon width={22} height={26} color="#FFC23A" spot="#F59AA0" />{p.collected.length}/{TOTAL_DINOS}</span>
                  <SoundToggle />
                </div>
              </div>
              <div className="pick-head__body">
                <h1 className="pick-title">Let's go<br />egg hunting!</h1>
                <p className="pick-sub">How do you want to play?</p>
              </div>
              <CharacterArt id="chompy" height={128} anim="hop" className="pick-head__dino" />
              <Wave color="var(--sb-cream)" />
            </div>

            {phase === 'error' && (
              <div className="sb-pad" style={{ marginTop: 4 }}>
                <div className="pick-oops"><b>Oops!</b> {error}</div>
              </div>
            )}

            <div className="sb-pad pick-list">
              {xrOK && (
                <button data-ui className="play-card play-card--teal" onClick={() => { sfx.tap(); void startXR(); }}>
                  <span className="play-card__badge">★ Best for you</span>
                  <span className="play-card__icon"><IconCamera /></span>
                  <span className="play-card__text"><b>Magic Camera</b><small>Eggs pop up on your real floor!</small><em>World AR</em></span>
                  <CharacterArt id="tricky" height={74} anim="none" className="play-card__dino" />
                </button>
              )}
              <button data-ui className="play-card play-card--violet" disabled={!hasCamera || !secure} onClick={() => { sfx.tap(); void startMarker(); }}>
                {!xrOK && xrOK !== null && hasCamera && secure && <span className="play-card__badge">★ Best for you</span>}
                <span className="play-card__icon"><IconMarker /></span>
                <span className="play-card__text"><b>Egg Cards</b><small>{hasCamera && secure ? 'Point your camera at a printed egg card' : 'Needs the camera (open the https:// link)'}</small><em>Marker AR · works on iPhone</em></span>
                <CharacterArt id="floppy" height={62} anim="none" className="play-card__dino" />
              </button>
              <button data-ui className="play-card play-card--orange" onClick={() => { sfx.tap(); startPreview(); }}>
                <span className="play-card__icon"><IconCube /></span>
                <span className="play-card__text"><b>Dino Forest</b><small>Explore a 3D forest — no camera</small><em>3D Preview · not AR</em></span>
                <CharacterArt id="noodles" height={78} anim="none" className="play-card__dino" />
              </button>
              {xrOK === false && <p className="pick-note">Magic Camera (World AR) needs Android Chrome, so it's hidden on this device.</p>}
              {xrOK === null && <p className="pick-note">Checking your phone's AR powers…</p>}
            </div>

            <div style={{ flex: 1 }} />
            <div className="sb-bottom">
              <button data-ui className="pick-link" onClick={() => { sfx.tap(); go('markers'); }}><IconPrint width={20} height={20} /> Print the egg cards</button>
            </div>
          </div>
        )}
        {phase === 'starting' && (
          <div className="sb-screen" style={{ zIndex: 10, alignItems: 'center', justifyContent: 'center', gap: 18, background: 'rgba(79,50,104,.94)', color: '#fff' }}>
            <SpottedEgg style={{ width: 80, height: 'auto', animation: 'wiggle 1s ease-in-out infinite' }} />
            <div className="loader" />
            <p className="display center" style={{ fontSize: 20 }}>{status.text || 'Getting ready…'}</p>
            {status.p !== undefined && <div style={{ width: 220 }} className="progress"><div className="progress__bar" style={{ width: `${Math.round(status.p)}%` }} /></div>}
            <Button small variant="ghost" onClick={exitMode}>Cancel</Button>
          </div>
        )}

        {/* ---------- screen 4: the AR camera HUD ---------- */}
        {phase === 'running' && (
          <div className="ar-ui">
            <div data-ui style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div className="ar2-top">
                <IconButton dark label="Exit AR" onClick={exitMode}><IconBack /></IconButton>
                <span className={`ar2-counter`} aria-label={`${p.collected.length} of ${TOTAL_DINOS} babies found`}>
                  <EggIcon width={22} height={26} color="#FFC23A" spot="#F59AA0" />{p.collected.length}/{TOTAL_DINOS}
                </span>
              </div>
              <span className="ar2-mode">{kind === 'xr' ? 'World AR' : kind === 'marker' ? 'Marker AR' : '3D Preview · not AR'}</span>
              {showHint && <div className="ar2-bubble" key={hint}>{hint}</div>}
            </div>

            {(scanning || canPlace) && (
              <div className={`ar2-reticle ${canPlace ? 'ar2-reticle--found' : 'ar2-reticle--scan'}`} aria-hidden><i /><i /><i /><i /></div>
            )}

            <div style={{ flex: 1 }} />

            {allFound && !overlayOpen && (
              <div className="sb-card" data-ui style={{ pointerEvents: 'auto', textAlign: 'center', padding: 16, margin: '0 auto 14px', maxWidth: 320 }}>
                <h2 className="display" style={{ fontSize: 24, color: 'var(--sb-plum)' }}>You found every baby!</h2>
                <p className="small" style={{ margin: '4px 0 12px', fontWeight: 700 }}>Mama Dino is waiting to see her family.</p>
                <Button variant="sun" onClick={() => { exitMode(); go('reunion'); }}>Return to Mama</Button>
              </div>
            )}

            <div className="ar2-bottom" data-ui>
              <div className="ar2-side">
                <IconButton label="Collection" onClick={() => setBook(true)}><IconBook /></IconButton>
                <span>Collection</span>
              </div>
              <button
                className={`ar2-main ${canPlace ? 'ar2-main--ready' : ''}`}
                aria-label={canPlace ? 'Uncover an egg here' : 'Scan'}
                onClick={() => { if (canPlace) placeNext(); else { sfx.tap(); flashHint(); } }}
              >
                <IconReticle />
              </button>
              <div className="ar2-side ar2-side--hint">
                <IconButton label="Hint" onClick={flashHint}><IconBulb /></IconButton>
                <span>Hint</span>
              </div>
            </div>
            <div data-ui style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 10 }}>
              <SoundToggle dark />
              {kind === 'xr' && p.collected.length > 0 && (
                <IconButton dark label={follow ? 'Stop following' : 'Babies follow me'} className={follow ? 'pulse' : ''} onClick={() => {
                  const m = modeRef.current; if (!(m instanceof WebXRMode)) return;
                  const on = !follow; m.setFollow(on); setFollow(on);
                  showToast(on ? 'Your babies are following you!' : 'Babies are staying put.');
                }}><IconFollow /></IconButton>
              )}
            </div>
          </div>
        )}

        {bubble && phase === 'running' && (
          <div ref={bubbleEl} className="float-bubble" style={{ opacity: 0 }}>
            <div className="bubble bubble--top" key={bubble.key}>
              <div className="bubble__name">{DINO_BY_ID[bubble.id].name}</div>
              {bubble.text}
            </div>
          </div>
        )}

        {/* screen 6 over the live view */}
        {phase === 'running' && stage === 'hatching' && <HatchingHUD startedAt={hatchAt} />}

        {toast && <Toast key={toast.key} text={toast.text} img={toast.img} />}

        {book && (
          <div className="backdrop" data-ui onClick={(e) => { if (e.target === e.currentTarget) setBook(false); }}>
            <div className="sheet" style={{ maxHeight: '82%' }}>
              <div className="sheet__grab" />
              <h2 className="sb-title" style={{ fontSize: 28, textAlign: 'center' }}>My Dino Family</h2>
              <p className="sb-sub center" style={{ fontSize: 15 }}>{p.collected.length} / {TOTAL_DINOS} Babies Found</p>
              <div className="family-grid" style={{ marginTop: 12 }}>
                {DINOSAURS.map((d) => p.collected.includes(d.id) ? (
                  <button key={d.id} data-ui className="family-card" onClick={() => { setBook(false); setCard(d.id); }}>
                    <img src={ARTS[d.id]} alt="" /><b>{d.name}</b>
                  </button>
                ) : (
                  <div key={d.id} className="family-card family-card--locked"><div className="family-card__lock"><SpottedEgg color="#F7DCC4" spots={['#EDBA97', '#EDBA97', '#EDBA97']} outline="#F7DCC4" style={{ width: '58%', height: 'auto' }} /></div><b style={{ color: '#9C7E66' }}>???</b></div>
                ))}
              </div>
              <Button block variant="primary" style={{ marginTop: 14 }} onClick={() => setBook(false)}>Back to exploring</Button>
            </div>
          </div>
        )}

        {/* screen 5 */}
        {found && <FoundEgg id={found} onHatch={hatchFound} onClose={() => setFound(null)} />}

        {/* screen 7 — tapping the camera view above the sheet dismisses it; the baby stays */}
        {card && (
          <NewFriend
            id={card}
            isFriend={p.collected.includes(card)}
            onDismiss={() => setCard(null)}
            onBefriend={canBefriend(card) ? () => befriend(card) : undefined}
          />
        )}
      </div>
    </div>
  );
}
