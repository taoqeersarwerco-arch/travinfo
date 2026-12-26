// Kinetic Hero Engine: Three.js atmospheric WebGL + GSAP ScrollTrigger parallax.
// Loaded ONLY on the homepage; global Lenis & ScrollTrigger reveals live in site-motion.ts.
// Respects prefers-reduced-motion, caps DPR at 1.75, pauses offscreen & on hidden tabs.

import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { TravelTheme } from '@/utils/theme-engine';

gsap.registerPlugin(ScrollTrigger);

interface WorldVisual {
  particleColor: string;
  meshColor: string;
  particleOpacity: number;
  meshOpacity: number;
  driftX: number;
  driftY: number;
  ridgeAmp: number;
  ridgeFreq: number;
}

const WORLD_CONFIG: Record<TravelTheme, WorldVisual> = {
  trekking: {
    particleColor: '#A7F3B8',
    meshColor: '#4ADE80',
    particleOpacity: 0.62,
    meshOpacity: 0.16,
    driftX: 0.0022,
    driftY: 0.0036,   // gentle rising forest pollen / light motes
    ridgeAmp: 1.55,
    ridgeFreq: 0.34,
  },
  ski: {
    particleColor: '#E6F4FF',
    meshColor: '#60A5FA',
    particleOpacity: 0.85,
    meshOpacity: 0.22,
    driftX: 0.0055,
    driftY: -0.0125,  // crisp diagonal alpine snowfall
    ridgeAmp: 2.35,
    ridgeFreq: 0.46,
  },
  city: {
    particleColor: '#FCD38D',
    meshColor: '#F59E0B',
    particleOpacity: 0.68,
    meshOpacity: 0.15,
    driftX: 0.0018,
    driftY: 0.0028,   // warm golden-hour bokeh embers rising softly
    ridgeAmp: 0.95,
    ridgeFreq: 0.24,
  },
};

function createGlowTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.32, 'rgba(255,255,255,0.72)');
    g.addColorStop(0.68, 'rgba(255,255,255,0.14)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function moveDockIndicator(theme: TravelTheme, immediate = false) {
  const dock = document.querySelector<HTMLElement>('[data-hero-dock]');
  const indicator = dock?.querySelector<HTMLElement>('[data-dock-indicator]');
  const activeBtn = dock?.querySelector<HTMLButtonElement>(`[data-theme-btn="${theme}"]`);
  if (!dock || !indicator || !activeBtn) return;

  const dockRect = dock.getBoundingClientRect();
  const btnRect = activeBtn.getBoundingClientRect();
  const x = btnRect.left - dockRect.left;
  const w = btnRect.width;

  if (immediate) {
    gsap.set(indicator, { x, width: w, opacity: 1 });
  } else {
    gsap.to(indicator, {
      x,
      width: w,
      opacity: 1,
      duration: 0.42,
      ease: 'power3.out',
      overwrite: 'auto',
    });
  }
}

export function initHeroKinetic() {
  const hero = document.getElementById('kinetic-hero');
  if (!hero) return;

  const prefersReduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  let activeTheme = (document.documentElement.getAttribute('data-theme') as TravelTheme) || 'ski';
  if (!WORLD_CONFIG[activeTheme]) activeTheme = 'ski';

  // Position modern hero dock indicator immediately on mount & resize
  requestAnimationFrame(() => moveDockIndicator(activeTheme, true));
  window.addEventListener('resize', () => moveDockIndicator(activeTheme, true), { passive: true });

  // Lenis smooth scroll is initialized globally once in site-motion.ts (shared clock).

  // ---------------------------------------------------------------------------
  // 2. GSAP SCROLLTRIGGER PARALLAX & DEPTH SEPARATION
  // ---------------------------------------------------------------------------
  if (!prefersReduce) {
    const heroPhotos = hero.querySelector('[data-hero-photos]');
    const heroCopy = hero.querySelector('[data-hero-copy]');
    const heroCard = hero.querySelector('[data-hero-telemetry]');
    const heroDockBar = hero.querySelector('[data-hero-dock-bar]');

    const parallaxTl = gsap.timeline({
      scrollTrigger: {
        trigger: hero,
        start: 'top top',
        end: 'bottom top',
        scrub: 0.65,
      },
    });

    if (heroPhotos) parallaxTl.to(heroPhotos, { yPercent: 16, scale: 1.06, ease: 'none' }, 0);
    if (heroCopy) parallaxTl.to(heroCopy, { y: -44, opacity: 0.45, ease: 'none' }, 0);
    if (heroCard) parallaxTl.to(heroCard, { y: -22, opacity: 0.62, ease: 'none' }, 0);
    if (heroDockBar) parallaxTl.to(heroDockBar, { y: 12, opacity: 0.85, ease: 'none' }, 0);

    // Subtle entrance choreography for the active hero panel on initial load
    const activeCopy = hero.querySelector<HTMLElement>(`.mode-panel[data-mode="${activeTheme}"]`);
    if (activeCopy) {
      gsap.from(activeCopy.children, {
        y: 22,
        opacity: 0,
        duration: 0.72,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
    }
    if (heroCard) {
      gsap.from(heroCard, {
        y: 28,
        opacity: 0,
        scale: 0.96,
        duration: 0.82,
        delay: 0.14,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
    }
  }

  // ---------------------------------------------------------------------------
  // 3. GSAP 3D POINTER TILT ON FLOATING GLASS TELEMETRY CARD
  // ---------------------------------------------------------------------------
  const tiltCard = hero.querySelector<HTMLElement>('[data-hero-telemetry]');
  if (tiltCard && finePointer && !prefersReduce) {
    gsap.set(tiltCard, { transformPerspective: 900, transformStyle: 'preserve-3d' });
    const rotX = gsap.quickTo(tiltCard, 'rotationX', { duration: 0.45, ease: 'power3.out' });
    const rotY = gsap.quickTo(tiltCard, 'rotationY', { duration: 0.45, ease: 'power3.out' });
    const shiftX = gsap.quickTo(tiltCard, 'x', { duration: 0.45, ease: 'power3.out' });

    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5;
      const ny = (e.clientY - r.top) / r.height - 0.5;
      rotY(nx * 6);
      rotX(-ny * 5);
      shiftX(nx * 10);
    }, { passive: true });

    hero.addEventListener('pointerleave', () => {
      rotX(0);
      rotY(0);
      shiftX(0);
    });
  }

  // ---------------------------------------------------------------------------
  // 4. THREE.JS ATMOSPHERIC PARTICLES + 3D TOPOGRAPHIC WIREFRAME RIDGE
  // ---------------------------------------------------------------------------
  const canvas = document.getElementById('hero-webgl-canvas') as HTMLCanvasElement | null;
  const state = {
    driftX: WORLD_CONFIG[activeTheme].driftX,
    driftY: WORLD_CONFIG[activeTheme].driftY,
    ridgeAmp: WORLD_CONFIG[activeTheme].ridgeAmp,
    ridgeFreq: WORLD_CONFIG[activeTheme].ridgeFreq,
  };

  let particleMat: THREE.PointsMaterial | null = null;
  let meshMat: THREE.MeshBasicMaterial | null = null;
  let pointerX = 0;
  let pointerY = 0;
  let scrollRatio = 0;
  let heroVisible = true;
  let rafId = 0;
  let renderer: THREE.WebGLRenderer | null = null;

  if (canvas) {
    try {
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(48, hero.clientWidth / Math.max(1, hero.clientHeight), 0.1, 100);
      camera.position.set(0, 1.8, 12.5);

      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
      renderer.setSize(hero.clientWidth, hero.clientHeight, false);

      // 3D wireframe topographic ridge mesh along the lower horizon
      const planeGeo = new THREE.PlaneGeometry(34, 16, 46, 22);
      planeGeo.rotateX(-Math.PI * 0.42);
      const basePos = Float32Array.from(planeGeo.attributes.position.array as Float32Array);

      meshMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(WORLD_CONFIG[activeTheme].meshColor),
        wireframe: true,
        transparent: true,
        opacity: WORLD_CONFIG[activeTheme].meshOpacity,
        depthWrite: false,
      });

      const ridgeMesh = new THREE.Mesh(planeGeo, meshMat);
      ridgeMesh.position.set(0, -3.6, -2.5);
      scene.add(ridgeMesh);

      // Atmospheric depth particles (snowflakes / forest dust / golden bokeh)
      const count = window.innerWidth < 768 ? 110 : 220;
      const positions = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 28;
        positions[i * 3 + 1] = (Math.random() - 0.5) * 14;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 12;
      }

      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

      particleMat = new THREE.PointsMaterial({
        map: createGlowTexture(),
        color: new THREE.Color(WORLD_CONFIG[activeTheme].particleColor),
        size: window.innerWidth < 768 ? 0.22 : 0.28,
        transparent: true,
        opacity: WORLD_CONFIG[activeTheme].particleOpacity,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });

      const points = new THREE.Points(pGeo, particleMat);
      scene.add(points);

      const updateRidge = (t: number) => {
        const attr = planeGeo.attributes.position as THREE.BufferAttribute;
        const arr = attr.array as Float32Array;
        const amp = state.ridgeAmp;
        const freq = state.ridgeFreq;
        for (let i = 0; i < arr.length; i += 3) {
          const bx = basePos[i];
          const bz = basePos[i + 2];
          const ridge =
            Math.sin(bx * freq + t * 0.42) * Math.cos(bz * freq * 0.8 + t * 0.28) * amp +
            Math.sin((bx + bz) * freq * 0.45 - t * 0.18) * amp * 0.48;
          arr[i + 1] = basePos[i + 1] + ridge;
        }
        attr.needsUpdate = true;
      };

      const renderFrame = (timeMs: number) => {
        const t = timeMs * 0.001;
        updateRidge(t);

        if (!prefersReduce) {
          const pArr = (pGeo.attributes.position as THREE.BufferAttribute).array as Float32Array;
          for (let i = 0; i < count; i++) {
            const idx = i * 3;
            pArr[idx] += state.driftX + Math.sin(t * 0.7 + i) * 0.0018;
            pArr[idx + 1] += state.driftY;
            if (pArr[idx + 1] > 7.5) pArr[idx + 1] = -7.5;
            if (pArr[idx + 1] < -7.5) pArr[idx + 1] = 7.5;
            if (pArr[idx] > 14.5) pArr[idx] = -14.5;
            if (pArr[idx] < -14.5) pArr[idx] = 14.5;
          }
          pGeo.attributes.position.needsUpdate = true;
        }

        // Gentle mouse & scroll camera parallax
        camera.position.x += (pointerX * 1.15 - camera.position.x) * 0.04;
        camera.position.y += (1.8 - pointerY * 0.55 - scrollRatio * 1.2 - camera.position.y) * 0.04;
        camera.lookAt(0, -0.4 - scrollRatio * 0.8, 0);

        renderer?.render(scene, camera);
      };

      const loop = (timeMs: number) => {
        if (!heroVisible || document.hidden) return;
        renderFrame(timeMs);
        if (!prefersReduce) {
          rafId = requestAnimationFrame(loop);
        }
      };

      // Initial render (static frame when reduced-motion is on)
      renderFrame(0);
      if (!prefersReduce) rafId = requestAnimationFrame(loop);

      // Pause WebGL loop when scrolled offscreen or tab hidden
      const io = new IntersectionObserver((entries) => {
        heroVisible = entries[0]?.isIntersecting ?? true;
        if (heroVisible && !prefersReduce && !document.hidden) {
          cancelAnimationFrame(rafId);
          rafId = requestAnimationFrame(loop);
        } else {
          cancelAnimationFrame(rafId);
        }
      }, { threshold: 0.02 });
      io.observe(hero);

      document.addEventListener('visibilitychange', () => {
        if (document.hidden) cancelAnimationFrame(rafId);
        else if (heroVisible && !prefersReduce) rafId = requestAnimationFrame(loop);
      });

      if (finePointer) {
        hero.addEventListener('pointermove', (e) => {
          const r = hero.getBoundingClientRect();
          pointerX = (e.clientX - r.left) / r.width - 0.5;
          pointerY = (e.clientY - r.top) / r.height - 0.5;
        }, { passive: true });
      }

      ScrollTrigger.create({
        trigger: hero,
        start: 'top top',
        end: 'bottom top',
        onUpdate: (self) => {
          scrollRatio = self.progress;
        },
      });

      const onResize = () => {
        if (!renderer) return;
        const w = hero.clientWidth;
        const h = Math.max(1, hero.clientHeight);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      };
      window.addEventListener('resize', onResize, { passive: true });
    } catch {
      // Graceful fallback if WebGL is disabled on client device
    }
  }

  // ---------------------------------------------------------------------------
  // 5. REACT TO WORLD THEME SWITCHES (morph Three.js + GSAP copy + dock thumb)
  // ---------------------------------------------------------------------------
  window.addEventListener('travinfo:themechange', (evt) => {
    const next = (evt as CustomEvent<{ theme: TravelTheme }>).detail?.theme;
    if (!next || !WORLD_CONFIG[next]) return;
    activeTheme = next;

    moveDockIndicator(next, prefersReduce);

    const cfg = WORLD_CONFIG[next];
    gsap.to(state, {
      driftX: cfg.driftX,
      driftY: cfg.driftY,
      ridgeAmp: cfg.ridgeAmp,
      ridgeFreq: cfg.ridgeFreq,
      duration: prefersReduce ? 0 : 0.85,
      ease: 'power2.out',
      overwrite: 'auto',
    });

    if (particleMat) {
      const targetC = new THREE.Color(cfg.particleColor);
      gsap.to(particleMat.color, { r: targetC.r, g: targetC.g, b: targetC.b, duration: prefersReduce ? 0 : 0.65 });
      gsap.to(particleMat, { opacity: cfg.particleOpacity, duration: prefersReduce ? 0 : 0.5 });
    }
    if (meshMat) {
      const targetM = new THREE.Color(cfg.meshColor);
      gsap.to(meshMat.color, { r: targetM.r, g: targetM.g, b: targetM.b, duration: prefersReduce ? 0 : 0.65 });
      gsap.to(meshMat, { opacity: cfg.meshOpacity, duration: prefersReduce ? 0 : 0.5 });
    }

    // Staggered GSAP entrance for newly revealed hero copy & telemetry panels
    if (!prefersReduce) {
      const panels = hero.querySelectorAll<HTMLElement>(`.mode-panel[data-mode="${next}"]`);
      panels.forEach((panel) => {
        gsap.fromTo(
          panel.children,
          { y: 16, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.48, stagger: 0.055, ease: 'power3.out', overwrite: 'auto', clearProps: 'transform,opacity' }
        );
      });
    }
  });

  // ---------------------------------------------------------------------------
  // 6. INTERACTIVE DESTINATION STAGE (Gliding active card + stepper + SVG curve)
  // ---------------------------------------------------------------------------
  const stage = document.querySelector<HTMLElement>('[data-dest-stage]');
  if (stage) {
    const rail = stage.querySelector<HTMLElement>('[data-stage-rail]');
    const highlight = stage.querySelector<HTMLElement>('[data-stage-highlight]');
    const railBtns = Array.from(stage.querySelectorAll<HTMLButtonElement>('[data-stage-tab]'));
    const imgs = stage.querySelectorAll<HTMLImageElement>('[data-stage-img]');
    const panels = stage.querySelectorAll<HTMLElement>('[data-stage-panel]');
    let currentIdx = Math.max(0, railBtns.findIndex((b) => b.classList.contains('is-active')));

    const moveHighlight = (btn: HTMLButtonElement | undefined, immediate = false) => {
      if (!rail || !highlight || !btn) return;
      // Use offset* properties so CSS transform entrance animations never skew the target box
      const x = btn.offsetLeft;
      const y = btn.offsetTop;
      const width = btn.offsetWidth;
      const height = btn.offsetHeight;

      if (immediate || prefersReduce) {
        gsap.set(highlight, { x, y, width, height, opacity: 1 });
      } else {
        gsap.to(highlight, {
          x,
          y,
          width,
          height,
          opacity: 1,
          duration: 0.44,
          ease: 'power3.out',
          overwrite: 'auto',
        });
      }
    };

    const activateDest = (slug: string, animate = true) => {
      const nextIdx = railBtns.findIndex((b) => b.dataset.stageTab === slug);
      if (nextIdx === -1) return;
      currentIdx = nextIdx;

      railBtns.forEach((btn, i) => {
        const active = i === nextIdx;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', String(active));
        btn.setAttribute('tabindex', active ? '0' : '-1');
      });

      moveHighlight(railBtns[nextIdx], !animate);

      imgs.forEach((img) => {
        img.classList.toggle('is-active', img.dataset.stageImg === slug);
      });
      panels.forEach((panel) => {
        const active = panel.dataset.stagePanel === slug;
        panel.classList.toggle('is-active', active);
        if (active && animate && !prefersReduce) {
          gsap.fromTo(
            panel.querySelectorAll(':scope > div'),
            { y: 12, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.42, stagger: 0.055, ease: 'power3.out', overwrite: 'auto', clearProps: 'transform,opacity' }
          );
          const spark = panel.querySelector<SVGPathElement>('.stage-spark-line');
          if (spark && typeof spark.getTotalLength === 'function') {
            const len = spark.getTotalLength();
            gsap.fromTo(
              spark,
              { strokeDasharray: len, strokeDashoffset: len },
              { strokeDashoffset: 0, duration: 0.7, ease: 'power2.out', overwrite: 'auto' }
            );
          }
        }
      });
    };

    const stepDest = (delta: number) => {
      if (!railBtns.length) return;
      const next = (currentIdx + delta + railBtns.length) % railBtns.length;
      const slug = railBtns[next]?.dataset.stageTab;
      if (slug) activateDest(slug, true);
    };

    // Initial highlight snap + re-sync cleanly on resize / font load
    requestAnimationFrame(() => moveHighlight(railBtns[currentIdx], true));
    window.addEventListener('resize', () => moveHighlight(railBtns[currentIdx], true), { passive: true });
    if ('fonts' in document) {
      document.fonts.ready.then(() => moveHighlight(railBtns[currentIdx], true));
    }

    railBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.stageTab) activateDest(btn.dataset.stageTab, true);
      });
      if (finePointer) {
        btn.addEventListener('mouseenter', () => {
          if (btn.dataset.stageTab && !btn.classList.contains('is-active')) {
            activateDest(btn.dataset.stageTab, true);
          }
        });
      }
      btn.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
          e.preventDefault();
          stepDest(1);
          railBtns[currentIdx]?.focus();
        } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
          e.preventDefault();
          stepDest(-1);
          railBtns[currentIdx]?.focus();
        } else if (e.key === 'Home') {
          e.preventDefault();
          if (railBtns[0]?.dataset.stageTab) {
            activateDest(railBtns[0].dataset.stageTab, true);
            railBtns[0].focus();
          }
        } else if (e.key === 'End') {
          e.preventDefault();
          const last = railBtns[railBtns.length - 1];
          if (last?.dataset.stageTab) {
            activateDest(last.dataset.stageTab, true);
            last.focus();
          }
        }
      });
    });

    stage.querySelectorAll<HTMLButtonElement>('[data-stage-prev]').forEach((btn) => {
      btn.addEventListener('click', () => stepDest(-1));
    });
    stage.querySelectorAll<HTMLButtonElement>('[data-stage-next]').forEach((btn) => {
      btn.addEventListener('click', () => stepDest(1));
    });

    if (!prefersReduce) {
      const atlasHeader = document.querySelector('[data-atlas-header]');
      if (atlasHeader) {
        gsap.from(atlasHeader, {
          y: 22,
          opacity: 0,
          duration: 0.65,
          ease: 'power3.out',
          scrollTrigger: { trigger: '#destination-atlas', start: 'top 82%', once: true },
        });
      }
      if (rail) {
        gsap.from(rail, {
          y: 24,
          opacity: 0,
          duration: 0.62,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          onComplete: () => moveHighlight(railBtns[currentIdx], true),
          scrollTrigger: { trigger: stage, start: 'top 82%', once: true },
        });
      }
    }
  }

  // ---------------------------------------------------------------------------
  // 7. HOMEPAGE SECTION SCRUB & CASCADE (Season rows, Manuals & Bento)
  // ---------------------------------------------------------------------------
  if (!prefersReduce) {
    const heatRows = document.querySelectorAll<HTMLElement>('table tbody tr');
    if (heatRows.length > 0) {
      gsap.from(heatRows, {
        y: 16,
        opacity: 0,
        duration: 0.52,
        stagger: 0.06,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: { trigger: heatRows[0].closest('table'), start: 'top 85%', once: true },
      });
    }

    const deck = document.getElementById('tool-deck');
    if (deck) {
      gsap.from(deck.querySelector('.deck-panel.is-active'), {
        y: 28,
        scale: 0.985,
        opacity: 0,
        duration: 0.72,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: { trigger: deck, start: 'top 78%', once: true },
      });
    }
  }
}
