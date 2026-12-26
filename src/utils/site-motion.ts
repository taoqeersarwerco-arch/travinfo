// Global Smooth Motion Engine (Lenis + GSAP ScrollTrigger + Ambient Three.js)
// Runs on every page via BaseLayout so scrolling, reveals, parallax, and ambient
// atmosphere feel weighted and seamless site-wide. Fully respects prefers-reduced-motion.

import type * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import type { TravelTheme } from '@/utils/theme-engine';

gsap.registerPlugin(ScrollTrigger);

declare global {
  interface Window {
    __travinfoLenis?: Lenis | null;
  }
}

const AMBIENT_COLORS: Record<TravelTheme, { mesh: string; dot: string }> = {
  trekking: { mesh: '#166534', dot: '#2E8B57' },
  ski: { mesh: '#0262C4', dot: '#38BDF8' },
  city: { mesh: '#C23B22', dot: '#D97706' },
};

function getCurrentTheme(): TravelTheme {
  const attr = document.documentElement.getAttribute('data-theme') as TravelTheme | null;
  return attr && AMBIENT_COLORS[attr] ? attr : 'ski';
}

// Lightweight ambient Three.js contour field + slow drifting depth motes for inner pages
// (Homepage already runs its full-bleed WebGL hero ridge + particle canvas.)
async function initAmbientCanvas() {
  if (document.getElementById('kinetic-hero')) return; // Homepage owns its dedicated hero WebGL
  if (document.getElementById('ambient-webgl-canvas')) return;

  const prefersReduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduce) return;

  try {
    const THREE = await import('three');
    const canvas = document.createElement('canvas');
    canvas.id = 'ambient-webgl-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.className = 'pointer-events-none fixed inset-0 -z-10 h-full w-full opacity-[0.32]';
    document.body.prepend(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, window.innerWidth / Math.max(1, window.innerHeight), 0.1, 100);
    camera.position.set(0, 1.2, 13);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: false,
      powerPreference: 'low-power',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.4));
    renderer.setSize(window.innerWidth, window.innerHeight, false);

    const theme = getCurrentTheme();

    // Soft distant topographic wireframe wave along upper viewport
    const geo = new THREE.PlaneGeometry(36, 16, 30, 14);
    geo.rotateX(-Math.PI * 0.44);
    const base = Float32Array.from(geo.attributes.position.array as Float32Array);

    const meshMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(AMBIENT_COLORS[theme].mesh),
      wireframe: true,
      transparent: true,
      opacity: 0.08,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, meshMat);
    mesh.position.set(0, -1.8, -5);
    scene.add(mesh);

    // Subtle floating atmosphere motes
    const count = window.innerWidth < 768 ? 38 : 72;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 26;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 14;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 10;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));

    const pMat = new THREE.PointsMaterial({
      color: new THREE.Color(AMBIENT_COLORS[theme].dot),
      size: 0.14,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    const pts = new THREE.Points(pGeo, pMat);
    scene.add(pts);

    let scrollProg = 0;
    ScrollTrigger.create({
      trigger: document.body,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => {
        scrollProg = self.progress;
      },
    });

    let rafId = 0;
    const tick = (ms: number) => {
      if (document.hidden) return;
      const t = ms * 0.0007;

      const attr = geo.attributes.position as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      for (let i = 0; i < arr.length; i += 3) {
        const bx = base[i];
        const bz = base[i + 2];
        arr[i + 1] = base[i + 1] + Math.sin(bx * 0.25 + t) * Math.cos(bz * 0.22 + t * 0.7) * 1.15;
      }
      attr.needsUpdate = true;

      pts.position.y = scrollProg * 2.2 + Math.sin(t * 0.9) * 0.2;
      camera.position.y = 1.2 - scrollProg * 1.4;
      camera.lookAt(0, -0.5, -2);

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) cancelAnimationFrame(rafId);
      else rafId = requestAnimationFrame(tick);
    });

    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight, false);
    }, { passive: true });

    window.addEventListener('travinfo:themechange', (evt) => {
      const next = (evt as CustomEvent<{ theme: TravelTheme }>).detail?.theme;
      if (!next || !AMBIENT_COLORS[next]) return;
      const cM = new THREE.Color(AMBIENT_COLORS[next].mesh);
      const cD = new THREE.Color(AMBIENT_COLORS[next].dot);
      gsap.to(meshMat.color, { r: cM.r, g: cM.g, b: cM.b, duration: 0.65 });
      gsap.to(pMat.color, { r: cD.r, g: cD.g, b: cD.b, duration: 0.65 });
    });
  } catch {
    // Graceful no-op when WebGL is unavailable
  }
}

export function initSiteMotion() {
  const prefersReduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const header = document.getElementById('site-header');
  const rail = document.getElementById('scroll-rail');

  // 1. Unified Lenis smooth scrolling synced directly to GSAP ticker + ScrollTrigger
  if (!prefersReduce && !window.__travinfoLenis) {
    const lenis = new Lenis({
      duration: 1.12,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 0.92,
      touchMultiplier: 1.35,
    });
    window.__travinfoLenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => {
      lenis.raf(time * 1000);
    });
    gsap.ticker.lagSmoothing(0);

    // Smooth anchor navigation clearing the detached Fluid Island
    document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach((link) => {
      link.addEventListener('click', (e) => {
        const id = link.getAttribute('href');
        if (!id || id === '#') return;
        const target = document.querySelector(id);
        if (target) {
          e.preventDefault();
          lenis.scrollTo(target as HTMLElement, { offset: -96 });
        }
      });
    });
  }

  // 2. ScrollTrigger-driven header depth state & whisper-thin scroll rail (replaces raw scroll listeners!)
  if (header) {
    ScrollTrigger.create({
      start: 28,
      onEnter: () => header.setAttribute('data-scrolled', 'true'),
      onLeaveBack: () => header.setAttribute('data-scrolled', 'false'),
    });
    header.setAttribute('data-scrolled', window.scrollY > 28 ? 'true' : 'false');
  }

  if (rail) {
    gsap.to(rail, {
      scaleX: 1,
      ease: 'none',
      scrollTrigger: {
        trigger: document.documentElement,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.25,
      },
    });
  }

  // 3. Site-wide silky GSAP ScrollTrigger reveals & animated counters
  const reveals = Array.from(document.querySelectorAll<HTMLElement>('.reveal'));
  const counters = Array.from(document.querySelectorAll<HTMLElement>('[data-count-target]'));

  if (prefersReduce) {
    reveals.forEach((el) => {
      el.classList.add('is-in');
      el.style.opacity = '1';
      el.style.transform = 'none';
    });
    counters.forEach((el) => {
      el.textContent = `${el.dataset.countTarget || '0'}${el.dataset.countSuffix || ''}`;
    });
  } else {
    // Batch reveals so sibling cards cascade naturally with weighted spring curve
    ScrollTrigger.batch(reveals, {
      start: 'top 88%',
      once: true,
      onEnter: (batch) => {
        gsap.fromTo(
          batch,
          { y: 28, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.72,
            stagger: 0.08,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            onComplete: () => batch.forEach((el) => el.classList.add('is-in')),
          }
        );
      },
    });

    // Animated numeric count-ups on viewport enter
    counters.forEach((el) => {
      const target = Number(el.dataset.countTarget || '0');
      const suffix = el.dataset.countSuffix || '';
      if (!Number.isFinite(target) || target <= 0) return;
      const obj = { val: 0 };
      ScrollTrigger.create({
        trigger: el,
        start: 'top 90%',
        once: true,
        onEnter: () => {
          gsap.to(obj, {
            val: target,
            duration: 0.85,
            ease: 'power2.out',
            onUpdate: () => {
              el.textContent = `${Math.round(obj.val)}${suffix}`;
            },
          });
        },
      });
    });

    // Inner-page header & card choreography (when not on homepage)
    if (!document.getElementById('kinetic-hero')) {
      const pageHeader = document.querySelector<HTMLElement>('main header');
      if (pageHeader) {
        gsap.from(pageHeader.children, {
          y: 22,
          opacity: 0,
          duration: 0.68,
          stagger: 0.07,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        });
      }

      const cards = document.querySelectorAll<HTMLElement>('main .spot-card');
      if (cards.length > 0) {
        ScrollTrigger.batch(cards, {
          start: 'top 90%',
          once: true,
          onEnter: (batch) => {
            gsap.fromTo(
              batch,
              { y: 24, opacity: 0 },
              {
                y: 0,
                opacity: 1,
                duration: 0.62,
                stagger: 0.06,
                ease: 'power3.out',
                clearProps: 'transform,opacity',
              }
            );
          },
        });
      }
    }

    // Gentle scrubbed parallax on any image/surface marked [data-parallax]
    document.querySelectorAll<HTMLElement>('[data-parallax]').forEach((el) => {
      const amount = Number(el.dataset.parallax || '8');
      gsap.to(el, {
        yPercent: amount,
        ease: 'none',
        scrollTrigger: {
          trigger: el.parentElement || el,
          start: 'top bottom',
          end: 'bottom top',
          scrub: 0.7,
        },
      });
    });

    // Subtle footer entrance rise
    const footerInner = document.querySelector<HTMLElement>('footer .site-container');
    if (footerInner) {
      gsap.from(footerInner, {
        y: 28,
        opacity: 0,
        duration: 0.75,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: { trigger: 'footer', start: 'top 92%', once: true },
      });
    }
  }

  // 4. Refresh ScrollTrigger after fonts & images settle so scrub points stay exact
  if ('fonts' in document) {
    document.fonts.ready.then(() => ScrollTrigger.refresh());
  }
  window.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });

  // 5. Boot lightweight ambient Three.js canvas on inner pages
  initAmbientCanvas();
}
