import { useEffect, useRef } from 'react';
import { createOrbScene, type OrbSceneApi } from '../../lib/orbScene';
import styles from './OreoOrb.module.css';

/**
 * The Three.js holographic orb (ported from the Ultron "orb UI"), rebranded as
 * Oreo. Purely visual: it mounts the imperative scene into a full-viewport
 * layer, draws the film overlays + wordmark, and — via `energy` — reacts to
 * Oreo's conversation state (calm when idle, energised while thinking/speaking).
 *
 * You can still drag to spin and scroll to zoom the orb (OrbitControls).
 */
export function OreoOrb({ energy = 0 }: { energy?: number }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<OrbSceneApi | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let scene: OrbSceneApi;
    try {
      scene = createOrbScene(container);
    } catch (err) {
      // WebGL unavailable (blocklisted GPU, HW accel off, context limit). Leave
      // the black stage in place — the voice UI on top still works fine.
      console.error('Oreo orb failed to initialise:', err);
      return;
    }
    sceneRef.current = scene;
    return () => {
      scene.dispose();
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    sceneRef.current?.setEnergy(energy);
  }, [energy]);

  return (
    <div className={styles.stage}>
      <div ref={containerRef} className={styles.orbRoot} />
      <div className={styles.vignette} aria-hidden="true" />
      <div className={styles.grain} aria-hidden="true" />
      <div className={styles.scanlines} aria-hidden="true" />
      <div className={styles.title} aria-hidden="true">
        O.R.E.O.
      </div>
      <div className={styles.hint} aria-hidden="true">
        <span className={styles.key}>DRAG</span> spin&nbsp;&nbsp;
        <span className={styles.key}>SCROLL</span> zoom
      </div>
    </div>
  );
}
