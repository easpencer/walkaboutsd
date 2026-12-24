'use client'

import { useEffect, useRef, useState } from 'react'
import type { WalkRoute } from '@/data/walks'
import { createForegroundMotion } from '../../../vendor/engagement-gems/foreground.mjs'
import type { Target } from '../../../vendor/engagement-gems/motion.mjs'
import styles from './guide.module.css'

type Session = { id: string; expiresAt: number; index: number }
type Adapter = ReturnType<typeof createForegroundMotion>
type Phase = 'ready' | 'walking' | 'complete' | 'ended'

export default function Guide({ walk, locationReviewed }: { walk: WalkRoute; locationReviewed: boolean }) {
  const [phase, setPhase] = useState<Phase>('ready')
  const [index, setIndex] = useState(0)
  const [nearby, setNearby] = useState(false)
  const [locationStatus, setLocationStatus] = useState('off')
  const session = useRef<Session | null>(null)
  const consent = useRef(false)
  const adapter = useRef<Adapter | null>(null)
  const live = useRef(true)

  function stopLocation() {
    consent.current = false
    adapter.current?.stop()
    setNearby(false)
    setLocationStatus('off')
  }

  function finish(next: Phase) {
    stopLocation()
    adapter.current?.dispose()
    adapter.current = null
    session.current = null
    setPhase(next)
  }

  useEffect(() => {
    live.current = true
    const timer = window.setInterval(() => {
      if (session.current && Date.now() >= session.current.expiresAt) finish('ended')
    }, 15000)
    return () => {
      live.current = false
      window.clearInterval(timer)
      consent.current = false
      adapter.current?.dispose()
      adapter.current = null
      session.current = null
    }
    // All session data is local to this mounted component.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function start() {
    const id = typeof globalThis.crypto?.randomUUID === 'function'
      ? globalThis.crypto.randomUUID()
      : 'local-' + Date.now().toString(36)
    session.current = { id, expiresAt: Date.now() + 8 * 3600000, index: 0 }
    setIndex(0)
    setNearby(false)
    setPhase('walking')
  }

  function enableLocation() {
    if (!locationReviewed || !session.current || !window.isSecureContext || !navigator.geolocation) {
      setLocationStatus('unavailable')
      return
    }
    if (!adapter.current) {
      adapter.current = createForegroundMotion({
        geo: navigator.geolocation,
        document,
        context: () => ({
          product: 'walkabout',
          locationConsent: consent.current,
          // Foreground suggestions only; we cannot infer walking safety or regional warnings.
          // User explicitly enables this while stopped; no notification or auto-navigation.
          safeToInteract: !!session.current && Date.now() < session.current.expiresAt,
          activeWarning: false,
          sessionId: session.current?.id,
        }),
        targets: (): Target[] => {
          const s = session.current
          if (!s || !locationReviewed) return []
          const w = walk.waypoints[s.index]
          if (!w?.coordinates || !Number.isFinite(w.coordinates[0]) || !Number.isFinite(w.coordinates[1])) return []
          return [{
            id: walk.id + '.' + w.id, revision: 'route-v1',
            product: 'walkabout', kind: 'waypoint', approved: true, sensitive: false,
            lat: w.coordinates[0], lon: w.coordinates[1], radiusM: 65,
            expiresAt: s.expiresAt, sessionId: s.id, next: true,
          }]
        },
        onPrompt: p => {
          const s = session.current
          if (live.current && s && consent.current && p.targetId === walk.id + '.' + walk.waypoints[s.index]?.id) {
            setNearby(true)
          }
        },
        onStatus: status => {
          if (!live.current) return
          if (status !== 'active') {
            consent.current = false
            setNearby(false)
          }
          setLocationStatus(status)
        },
      })
    }
    consent.current = true
    if (!adapter.current.start({ userGesture: true })) {
      consent.current = false
      setLocationStatus('unavailable')
    }
  }

  function confirmStop() {
    const s = session.current
    if (!s || phase !== 'walking' || index !== s.index) return
    if (Date.now() >= s.expiresAt) { finish('ended'); return }
    const next = s.index + 1
    setNearby(false)
    setIndex(next)
    if (next >= walk.waypoints.length) { finish('complete'); return }
    s.index = next
  }

  const waypoint = walk.waypoints[index]
  const total = walk.waypoints.length

  return (
    <main className={styles.shell}>
      <header className={styles.header}>
        <span className={styles.wordmark}>Walkabout <i>San Diego</i></span>
        <span className={styles.pilot}>Guide pilot</span>
      </header>
      <section className={styles.heading}>
        <p className={styles.kicker}>{walk.neighborhood}</p>
        <h1>{walk.title}</h1>
        <p>{walk.description}</p>
        <div className={styles.details}>{total} stops <span>·</span> Self-guided</div>
      </section>
      {phase === 'ready' && (
        <section className={styles.card}>
          <h2>Your walk</h2>
          <p>Explore at your own pace. Read about each landmark and mark a stop when you have visited it.</p>
          <ol className={styles.route}>{walk.waypoints.map(w => <li key={w.id}>{w.title}</li>)}</ol>
          <button className={styles.primary} onClick={start}>Begin walk</button>
          <p className={styles.note}>Pilot route. Check public access and current conditions before visiting. Not turn-by-turn navigation.</p>
        </section>
      )}
      {phase === 'walking' && waypoint && (
        <section className={styles.card} aria-label="Current walking guide">
          <div className={styles.progressHeading}><span>YOUR JOURNEY</span><span>{index} of {total} visited</span></div>
          <div className={styles.rail} role="progressbar" aria-label="Visited stops" aria-valuemin={0} aria-valuemax={total} aria-valuenow={index}>
            {walk.waypoints.map((w, i) => <span key={w.id} className={i < index ? styles.done : i === index ? styles.current : styles.pending} />)}
          </div>
          <p className={styles.kicker}>Next · Stop {index + 1}</p>
          <h2 className={styles.landmark}>{waypoint.title}</h2>
          <p>{waypoint.description}</p>
          <p className={styles.nearby} role="status">{nearby ? 'You may be near this landmark. Confirm when safely stopped.' : ''}</p>
          <button className={styles.primary} onClick={confirmStop} aria-label={`Mark ${waypoint.title} visited`}>Mark stop visited</button>
          {locationReviewed ? (
            <button className={styles.secondary} onClick={locationStatus === 'active' ? stopLocation : enableLocation}>
              {locationStatus === 'active' ? 'Pause nearby guidance' : 'Enable nearby guidance'}
            </button>
          ) : <p className={styles.note}>Manual guide mode. Location guidance is awaiting route review.</p>}
          {locationReviewed && <p className={styles.note} role="status">
            {locationStatus === 'active' ? 'Location is used only on this page. No location is uploaded or retained. Stop before interacting.' :
              locationStatus === 'denied' ? 'Location permission was denied. Continue manually.' :
              locationStatus === 'hidden' ? 'Location paused when you left the page. Re-enable when ready.' :
              locationStatus === 'unavailable' ? 'Location unavailable. Continue manually.' :
              'Optional nearby hints while this page is open. Enable only when safely stopped.'}
          </p>}
          <button className={styles.quiet} onClick={() => finish('ended')}>End walk</button>
        </section>
      )}
      {(phase === 'complete' || phase === 'ended') && (
        <section className={styles.card}>
          <p className={styles.kicker}>{phase === 'complete' ? 'Journey complete' : 'Walk ended'}</p>
          <h2>{phase === 'complete' ? 'A little more of San Diego.' : 'Until next time.'}</h2>
          <p>{index} of {total} stops visited. Location guidance is off.</p>
          <button className={styles.primary} onClick={start}>Begin a new walk</button>
        </section>
      )}
      <footer className={styles.footer}>On-device guide · No account or location history</footer>
    </main>
  )
}
