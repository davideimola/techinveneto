"use client";

// The hero (docs/brand/README.md, Motion): the seven provinces in 3D, assembling on load; one
// column of light per Event; the columns of the day being read rise; a chosen City lights up
// and the camera flies to it. Clicking a province opens its City page.
//
// Colours are read from the brand's CSS variables at mount, never written here.

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { CAPITALS } from "@/lib/cities";
import veneto from "@/lib/veneto.json";

export interface MapEvent {
  id: string;
  city: string;
  day: string;
}

interface Props {
  events: MapEvent[];
  city?: string;
  currentDay?: string;
  hoverId?: string;
  onPickCity: (city: string | undefined) => void;
  /** The first frame is on screen: the 2D map underneath can go. */
  onReady: () => void;
  /** No WebGL, or the context was lost: the 2D map stays. */
  onFail: () => void;
}

const DEPTH = 1.6;
const L = ([x, y]: number[]) => new THREE.Vector2(x - 24, -(y - 24));

export function HeroMap(props: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const live = useRef(props);
  live.current = props;
  const replay = useRef<() => void>(() => {});

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const css = getComputedStyle(document.documentElement);
    const color = (name: string) => new THREE.Color(css.getPropertyValue(name).trim() || "#888");

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    } catch {
      // A browser without WebGL, or with it turned off: three.js throws, and the page keeps
      // the 2D map (StaticMap) instead of losing the agenda with it.
      live.current.onFail();
      return;
    }
    const onLost = () => live.current.onFail();
    canvas.addEventListener("webglcontextlost", onLost);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    const scene = new THREE.Scene();
    const night = color("--notte");
    scene.fog = new THREE.Fog(night, 90, 160);
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 300);
    scene.add(new THREE.AmbientLight(0xffffff, 1.1));
    const sun = new THREE.DirectionalLight(0xffffff, 1.6);
    sun.position.set(-20, 40, 25);
    scene.add(sun);
    const rim = new THREE.DirectionalLight(color("--belluno-text-dark"), 0.5);
    rim.position.set(30, 10, -30);
    scene.add(rim);
    const grid = new THREE.GridHelper(140, 70, color("--notte-deep"), color("--notte-deep"));
    grid.position.y = -0.02;
    (grid.material as THREE.Material).opacity = 0.6;
    (grid.material as THREE.Material).transparent = true;
    scene.add(grid);

    const region = new THREE.Group();
    region.rotation.x = -Math.PI / 2;
    scene.add(region);

    const dim = color("--notte-deep").lerp(new THREE.Color(0xffffff), 0.06);
    const edgeColor = color("--notte-text");
    type Province = {
      g: THREE.Group;
      mesh: THREE.Mesh;
      mat: THREE.MeshStandardMaterial;
      edges: THREE.LineSegments;
      base: THREE.Color;
      lift: number;
      from: { x: number; y: number; z: number; rx: number; ry: number; rz: number };
    };
    const provinces = new Map<string, Province>();
    const scatter = () => {
      const a = Math.random() * Math.PI * 2;
      const r = 28 + Math.random() * 18;
      return {
        x: Math.cos(a) * r,
        y: Math.sin(a) * r,
        z: 14 + Math.random() * 20,
        rx: (Math.random() - 0.5) * 2.4,
        ry: (Math.random() - 0.5) * 2.4,
        rz: (Math.random() - 0.5) * 3,
      };
    };
    for (const slug of CAPITALS) {
      const shape = new THREE.Shape((veneto.polygons as Record<string, number[][]>)[slug].map(L));
      const geo = new THREE.ExtrudeGeometry(shape, { depth: DEPTH, bevelEnabled: false });
      const base = color(`--${slug}-fill`);
      const mat = new THREE.MeshStandardMaterial({
        color: base.clone(),
        roughness: 0.55,
        metalness: 0.05,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.userData.city = slug;
      const edges = new THREE.LineSegments(
        new THREE.EdgesGeometry(geo, 25),
        new THREE.LineBasicMaterial({ color: edgeColor, transparent: true, opacity: 0.35 })
      );
      const g = new THREE.Group();
      g.add(mesh, edges);
      region.add(g);
      provinces.set(slug, { g, mesh, mat, edges, base, lift: 0, from: scatter() });
    }

    // Columns of light, rebuilt when the Events change.
    const colGeo = new THREE.CylinderGeometry(0.16, 0.16, 1, 12, 1, true);
    colGeo.translate(0, 0.5, 0);
    colGeo.rotateX(Math.PI / 2);
    const capGeo = new THREE.SphereGeometry(0.42, 16, 12);
    const glow = glowTexture();
    type Column = {
      ev: MapEvent;
      g: THREE.Group;
      col: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
      cap: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
      halo: THREE.Sprite;
      h: number;
      o: number;
    };
    let columns: Column[] = [];
    let builtFor = "";
    const buildColumns = (events: MapEvent[]) => {
      for (const c of columns) region.remove(c.g);
      columns = [];
      const perCity = new Map<string, number>();
      for (const ev of events) {
        const capital = (veneto.capitals as Record<string, number[]>)[ev.city];
        if (!capital) continue; // Online, or a City without a capital's position
        const k = (perCity.get(ev.city) ?? 0) + 1;
        perCity.set(ev.city, k);
        const angle = k * 2.1;
        const r = k === 1 ? 0 : 0.9 + k * 0.25;
        const p = L([capital[0] + Math.cos(angle) * r, capital[1] + Math.sin(angle) * r]);
        const tint = color(`--${ev.city}-fill`).lerp(new THREE.Color(0xffffff), 0.45);
        const col = new THREE.Mesh(
          colGeo,
          new THREE.MeshBasicMaterial({
            color: tint,
            transparent: true,
            opacity: 0,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        );
        const cap = new THREE.Mesh(
          capGeo,
          new THREE.MeshBasicMaterial({ color: tint, transparent: true, opacity: 0 })
        );
        const halo = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: glow,
            color: tint,
            transparent: true,
            opacity: 0,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        );
        const g = new THREE.Group();
        g.position.set(p.x, p.y, DEPTH);
        g.add(col, cap, halo);
        region.add(g);
        columns.push({ ev, g, col, cap, halo, h: 0, o: 0 });
      }
    };

    // Camera rig, pointer, and clicks that are not drags.
    const cam = { tx: 0, tz: 9, dist: 62 };
    let yaw = 0;
    let yawTo = 0;
    let mx = 0;
    let my = 0;
    let drag: { x: number; y: number; yaw: number; moved: boolean } | null = null;
    const raycaster = new THREE.Raycaster();
    const onDown = (e: PointerEvent) => {
      drag = { x: e.clientX, y: e.clientY, yaw: yawTo, moved: false };
      canvas.setPointerCapture(e.pointerId);
    };
    // PROTOTYPE (issue #3): on a phone the map has no drag and no pointer tilt; a tap only picks
    // a province, so the map never competes with scrolling the page.
    const phone = () => innerWidth < 960;
    const onMove = (e: PointerEvent) => {
      if (phone()) {
        if (drag && Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) > 6) {
          drag.moved = true;
        }
        return;
      }
      const r = canvas.getBoundingClientRect();
      mx = (e.clientX - r.left) / r.width - 0.5;
      my = (e.clientY - r.top) / r.height - 0.5;
      if (!drag) return;
      if (Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) > 6) drag.moved = true;
      yawTo = drag.yaw + (e.clientX - drag.x) * 0.006;
    };
    const onUp = (e: PointerEvent) => {
      const wasClick = drag && !drag.moved;
      drag = null;
      if (!wasClick) return;
      const r = canvas.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((e.clientX - r.left) / r.width) * 2 - 1,
        -((e.clientY - r.top) / r.height) * 2 + 1
      );
      raycaster.setFromCamera(ndc, camera);
      const hit = raycaster.intersectObjects([...provinces.values()].map((p) => p.mesh))[0];
      const picked = hit?.object.userData.city as string | undefined;
      if (!picked) return;
      live.current.onPickCity(picked === live.current.city ? undefined : picked);
    };
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      renderer.setSize(r.width, r.height, false);
      camera.aspect = r.width / Math.max(r.height, 1);
      camera.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();

    let t0 = performance.now();
    let assembling = !reduce;
    replay.current = () => {
      for (const p of provinces.values()) p.from = scatter();
      for (const c of columns) {
        c.h = 0;
        c.o = 0;
      }
      t0 = performance.now();
      assembling = true;
    };
    const ease = (t: number) => {
      const c = 1.4;
      const x = Math.min(Math.max(t, 0), 1);
      return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2;
    };
    const k = (v: number, to: number, s: number) => v + (to - v) * (reduce ? 1 : s);
    const landed = 0.14 * (CAPITALS.length - 1) + 1.3;

    let frame = 0;
    let shown = false;
    const tick = (now: number) => {
      const { events, city, currentDay, hoverId } = live.current;
      const key = events.map((e) => e.id).join("|");
      if (key !== builtFor) {
        buildColumns(events);
        builtFor = key;
      }
      const el = (now - t0) / 1000;
      CAPITALS.forEach((slug, i) => {
        const p = provinces.get(slug) as Province;
        const tt = assembling ? ease((el - i * 0.14) / 1.3) : 1;
        const u = 1 - tt;
        p.lift = k(p.lift, city === slug ? 1.2 : 0, 0.08);
        p.g.position.set(p.from.x * u, p.from.y * u, p.from.z * u + p.lift);
        p.g.rotation.set(p.from.rx * u, p.from.ry * u, p.from.rz * u);
        const dimmed = !!city && city !== slug;
        p.mat.color.lerp(dimmed ? dim : p.base, reduce ? 1 : 0.08);
        const edgeMat = p.edges.material as THREE.LineBasicMaterial;
        edgeMat.opacity = k(edgeMat.opacity, dimmed ? 0.12 : 0.35, 0.08);
      });
      const settled = !assembling || el > landed;
      if (assembling && el > landed + 1) assembling = false;
      columns.forEach((c, n) => {
        const inCity = !city || c.ev.city === city;
        const today = c.ev.day === currentDay;
        const hover = c.ev.id === hoverId;
        const hTo = !settled || !inCity ? 0 : hover ? 13 : today ? 9 : 2.2;
        const oTo = !settled || !inCity ? 0 : hover || today ? 1 : 0.35;
        const go = !assembling || el - landed - n * 0.05 > 0;
        c.h = go ? k(c.h, hTo, 0.09) : c.h;
        c.o = go ? k(c.o, oTo, 0.09) : c.o;
        const pulse = hover && !reduce ? 1 + Math.sin(now / 120) * 0.25 : 1;
        c.g.position.z = DEPTH + (provinces.get(c.ev.city)?.lift ?? 0);
        c.col.scale.set(pulse, pulse, Math.max(c.h, 0.001));
        c.col.material.opacity = c.o * 0.55;
        c.cap.position.z = c.h;
        c.cap.material.opacity = c.o;
        c.cap.scale.setScalar(pulse);
        c.halo.position.z = c.h;
        c.halo.material.opacity = c.o * 0.9;
        c.halo.scale.setScalar(3.2 * pulse);
      });

      // Look at the chosen province, from closer; the whole region otherwise.
      let tx = 0;
      let tz = 9;
      let dist = camera.aspect < 1 ? 92 : 62;
      if (city && provinces.has(city)) {
        const c = centroid(city);
        tx = c.x;
        tz = -c.y + 7;
        dist = camera.aspect < 1 ? 64 : 50;
      } else if (phone() && currentDay) {
        // PROTOTYPE: on a phone the camera goes on its own to the Cities of the day being read.
        const cities = [
          ...new Set(events.filter((e) => e.day === currentDay).map((e) => e.city)),
        ].filter((c) => provinces.has(c));
        if (cities.length > 0) {
          const c = new THREE.Vector2();
          for (const slug of cities) c.add(centroid(slug));
          c.divideScalar(cities.length);
          tx = c.x * 0.7;
          tz = -c.y * 0.7 + 7;
          dist = camera.aspect < 1 ? 80 : 56;
        }
      }
      // PROTOTYPE: a short, wide strip shows the region from closer, or it is a sliver.
      if (phone() && camera.aspect > 1.6) dist *= 0.78;
      cam.tx = k(cam.tx, tx, 0.05);
      cam.tz = k(cam.tz, tz, 0.05);
      cam.dist = k(cam.dist, dist, 0.05);
      yaw = k(yaw, yawTo, 0.08);
      const idle = reduce ? 0 : Math.sin(now / 5200) * 0.08;
      const y = yaw + idle + (reduce ? 0 : mx * 0.25);
      const pitch = 0.95 + (reduce ? 0 : my * 0.12);
      camera.position.set(
        cam.tx + Math.sin(y) * Math.cos(pitch) * cam.dist,
        Math.sin(pitch) * cam.dist,
        cam.tz + Math.cos(y) * Math.cos(pitch) * cam.dist
      );
      camera.lookAt(cam.tx, 0, cam.tz);
      renderer.render(scene, camera);
      if (!shown) {
        shown = true;
        live.current.onReady();
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("webglcontextlost", onLost);
      renderer.dispose();
    };
  }, []);

  return (
    <>
      <canvas
        ref={canvasRef}
        className="map-canvas"
        role="img"
        aria-label="Mappa del Veneto: ogni colonna di luce è un evento in programma"
      />
      <button
        type="button"
        className="map-replay"
        onClick={() => replay.current()}
        title="Ricomponi il Veneto"
        aria-label="Ricomponi il Veneto"
      >
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path
            d="M13.2 6.2A5.5 5.5 0 1 0 13.5 9"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
          <path
            d="M13.6 2.2v4.2H9.4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
    </>
  );
}

function centroid(slug: string): THREE.Vector2 {
  const pts = (veneto.polygons as Record<string, number[][]>)[slug].map(L);
  const c = new THREE.Vector2();
  for (const p of pts) c.add(p);
  return c.divideScalar(pts.length);
}

function glowTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const x = c.getContext("2d") as CanvasRenderingContext2D;
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.3, "rgba(255,255,255,.35)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
