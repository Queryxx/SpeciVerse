"use client";

import { ArrowLeft, ArrowRight, Minus, Plus, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState, type MutableRefObject } from "react";

import type { BufferAttribute } from "three";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { speciesImage } from "@/lib/species-image";
import type { Species } from "@/data/species";

type SpeciesBookProps = {
  species: Species[];
};

type ThreeModule = typeof import("three");

const PAGE_W = 1.46;
const PAGE_H = 1.96;
const PAGE_PX_W = 768;
const PAGE_PX_H = 1024;
const CANVAS_W = 1152;
const CANVAS_H = 1536;
const PHOTO = { x: 46, y: 42, w: 676, h: 548 };
const BOOK_SCALE = 1.16;
const SEG_X = 42;
const SEG_Y = 10;

type BookApi = {
  next: () => void;
  prev: () => void;
  setClosed: (closed: boolean) => boolean;
  zoomBy: (factor: number) => void;
  resetView: () => void;
};

export function SpeciesBook({ species }: SpeciesBookProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const apiRef = useRef<BookApi | null>(null);
  const [index, setIndex] = useState(0);
  const [turning, setTurning] = useState(false);
  const [closed, setClosed] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;

    let alive = true;
    let release = () => {};

    setReady(false);
    setFailed(false);
    setIndex(0);
    setTurning(false);
    setClosed(false);

    void (async () => {
      try {
        const THREE = await import("three");
        if (!alive) return;
        await document.fonts.ready;
        if (!alive) return;
        release = mountBook(THREE, stage, canvas, species, apiRef, {
          onIndex: (next) => {
            if (alive) setIndex(next);
          },
          onTurning: (next) => {
            if (alive) setTurning(next);
          },
          onReady: (ok) => {
            if (!alive) return;
            if (!ok) setTurning(false);
            setReady(true);
            setFailed(!ok);
          },
        });
      } catch (error) {
        console.error(error);
        if (alive) {
          setReady(true);
          setFailed(true);
        }
      }
    })();

    return () => {
      alive = false;
      release();
      apiRef.current = null;
    };
  }, [species]);

  const current = species[index] ?? null;
  const hasSpecies = species.length > 0;
  const canTurn = ready && species.length > 1 && (!closed || failed);

  function navigate(direction: 1 | -1) {
    if (!canTurn) return;
    if (failed) setIndex((i) => (i + direction + species.length) % species.length);
    else if (direction === 1) apiRef.current?.next();
    else apiRef.current?.prev();
  }

  function toggleClosed() {
    if (!hasSpecies || turning) return;
    const next = !closed;
    const accepted = apiRef.current?.setClosed(next);
    if (accepted) setClosed(next);
  }

  return (
    <section className="book-section book-page" id="field-book" aria-labelledby="field-book-title">
      <div className="collection-heading">
        <div>
          <span className="chapter-label">Field book</span>
          <h2 id="field-book-title">
            Turn the <em>living pages</em>
          </h2>
        </div>
        <p className="book-hint">
          {failed
            ? "Showing the illustrated edition"
            : "Drag to rotate · Use the arrows to turn a page"}
        </p>
      </div>
      <div className="book-tools">
        {hasSpecies && !failed ? (
          <button
            type="button"
            className="book-tool"
            disabled={!ready || turning}
            onClick={toggleClosed}
          >
            {closed ? "Open book" : "Close book"}
          </button>
        ) : null}
        {current && (!closed || failed) ? (
          <Dialog>
            <DialogTrigger asChild>
              <button type="button" className="book-tool" disabled={turning}>
                Read notes
              </button>
            </DialogTrigger>
            <DialogContent className="w-[calc(100%-2rem)] max-h-[85dvh] overflow-auto rounded-2xl bg-paper text-forest [overflow-wrap:anywhere]">
              <DialogTitle className="pr-6 font-serif text-2xl">{current.name}</DialogTitle>
              <DialogDescription className="font-serif italic">
                {current.scientific}
              </DialogDescription>
              <p className="leading-relaxed">{current.introduction}</p>
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                <dt>Status</dt>
                <dd>{current.status}</dd>
                <dt>Region</dt>
                <dd>{current.region}</dd>
                <dt>Habitat</dt>
                <dd>{current.habitat}</dd>
                <dt>Diet</dt>
                <dd>{current.diet}</dd>
                <dt>Population</dt>
                <dd>{current.wildPopulation}</dd>
              </dl>
              <ul className="list-disc space-y-1 pl-5 text-sm">
                {current.facts.map((fact, i) => (
                  <li key={i}>{fact}</li>
                ))}
              </ul>
            </DialogContent>
          </Dialog>
        ) : null}
        {!failed && (
          <>
            {" "}
            <button
              type="button"
              className="book-tool book-tool-icon"
              disabled={!ready}
              aria-label="Zoom out"
              onClick={() => apiRef.current?.zoomBy(1.18)}
            >
              <Minus aria-hidden="true" size={16} strokeWidth={1.75} />
            </button>
            <button
              type="button"
              className="book-tool book-tool-icon"
              disabled={!ready}
              aria-label="Zoom in"
              onClick={() => apiRef.current?.zoomBy(0.84)}
            >
              <Plus aria-hidden="true" size={16} strokeWidth={1.75} />
            </button>
            <button
              type="button"
              className="book-tool book-tool-icon"
              disabled={!ready}
              aria-label="Reset the view"
              onClick={() => apiRef.current?.resetView()}
            >
              <RotateCcw aria-hidden="true" size={15} strokeWidth={1.75} />
            </button>
          </>
        )}
      </div>
      <div
        ref={stageRef}
        className="book-stage"
        tabIndex={0}
        aria-label="Species field book"
        onKeyDown={(event) => {
          if (event.key === "ArrowRight") {
            event.preventDefault();
            navigate(1);
          } else if (event.key === "ArrowLeft") {
            event.preventDefault();
            navigate(-1);
          } else if (event.key === "+" || event.key === "=") {
            event.preventDefault();
            apiRef.current?.zoomBy(0.84);
          } else if (event.key === "-" || event.key === "_") {
            event.preventDefault();
            apiRef.current?.zoomBy(1.18);
          } else if (event.key === "0") {
            event.preventDefault();
            apiRef.current?.resetView();
          }
        }}
      >
        <canvas ref={canvasRef} className="book-canvas" aria-hidden="true" />
        {canTurn ? (
          <>
            <button
              type="button"
              className="book-nav book-nav-prev"
              aria-label="Previous species"
              disabled={turning}
              onClick={() => navigate(-1)}
            >
              <ArrowLeft aria-hidden="true" size={18} strokeWidth={1.75} />
            </button>
            <button
              type="button"
              className="book-nav book-nav-next"
              aria-label="Next species"
              disabled={turning}
              onClick={() => navigate(1)}
            >
              <ArrowRight aria-hidden="true" size={18} strokeWidth={1.75} />
            </button>
          </>
        ) : null}
        <p className="book-caption" aria-live="polite">
          {current ? (
            <>
              <strong>{current.name}</strong>
              <span>
                {current.scientific} · {index + 1} / {species.length}
              </span>
            </>
          ) : (
            <>
              <strong>The field book</strong>
              <span>Waiting for the first species</span>
            </>
          )}
        </p>
        {!ready ? <p className="book-loading">Opening the field book…</p> : null}
        {failed &&
          (current ? (
            <img
              className="book-fallback"
              src={speciesImage(current.image, 828)}
              alt={current.imageAlt}
            />
          ) : (
            <p className="book-loading">SpeciVerse</p>
          ))}
      </div>
    </section>
  );
}

type MountHandlers = {
  onIndex: (index: number) => void;
  onTurning: (turning: boolean) => void;
  onReady: (ok: boolean) => void;
};

function mountBook(
  THREE: ThreeModule,
  stage: HTMLDivElement,
  canvas: HTMLCanvasElement,
  species: Species[],
  apiRef: MutableRefObject<BookApi | null>,
  handlers: MountHandlers,
) {
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const compact = stage.clientWidth < 760;
  const styles = getComputedStyle(document.body);
  const serif = `${styles.getPropertyValue("--font-libre").trim() || "Georgia"}, Georgia, serif`;
  const sans = `${styles.getPropertyValue("--font-ibm-plex").trim() || "sans-serif"}, sans-serif`;
  const fonts = { serif, sans };

  let renderer: InstanceType<ThreeModule["WebGLRenderer"]>;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "default",
    });
  } catch {
    handlers.onReady(false);
    return () => {};
  }

  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.23;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.08, 40);
  let baseZ = 6.2;

  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T) => {
    disposables.push(item);
    return item;
  };

  const images = new Map<string, HTMLImageElement | "error">();
  const book = new THREE.Group();
  book.rotation.x = -0.025;
  book.scale.setScalar(BOOK_SCALE);
  scene.add(book);

  scene.add(new THREE.AmbientLight(0xfffcf4, 1.12));
  scene.add(new THREE.HemisphereLight(0xfff4e4, 0x6d8c78, 0.42));
  const key = new THREE.DirectionalLight(0xfffaf3, 1.55);
  key.position.set(-1.8, 3.1, 4.4);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xd7eee2, 0.36);
  rim.position.set(3.2, 1.1, 1.4);
  scene.add(rim);

  const leather = track(
    new THREE.MeshStandardMaterial({ color: 0x1a3328, roughness: 0.58, metalness: 0.06 }),
  );
  const gilt = track(
    new THREE.MeshStandardMaterial({ color: 0xc6a15a, roughness: 0.34, metalness: 0.62 }),
  );

  const sheetGeo = track(new THREE.BoxGeometry(PAGE_W + 0.006, PAGE_H + 0.002, 0.008));
  const leftSheets: InstanceType<ThreeModule["Mesh"]>[] = [];
  const rightSheets: InstanceType<ThreeModule["Mesh"]>[] = [];
  for (let sheet = 0; sheet < 6; sheet += 1) {
    const paper = track(
      new THREE.MeshLambertMaterial({ color: sheet % 2 === 0 ? 0xf2e9cf : 0xbeab89 }),
    );
    const z = 0.011 - sheet * 0.008;
    const left = new THREE.Mesh(sheetGeo, paper);
    left.position.set(-PAGE_W / 2 - 0.004 * sheet, -0.003 * sheet, z);
    const right = new THREE.Mesh(sheetGeo, paper);
    right.position.set(PAGE_W / 2 + 0.004 * sheet, -0.003 * sheet, z);
    leftSheets.push(left);
    rightSheets.push(right);
  }

  const spine = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.032, 0.032, PAGE_H + 0.06, 24)),
    leather,
  );
  spine.position.set(0, -0.012, -0.05);

  const edgeL = new THREE.Mesh(track(new THREE.BoxGeometry(0.012, PAGE_H - 0.04, 0.05)), gilt);
  edgeL.position.set(-PAGE_W + 0.004, -0.004, -0.04);
  const edgeR = new THREE.Mesh(track(new THREE.BoxGeometry(0.012, PAGE_H - 0.04, 0.05)), gilt);
  edgeR.position.set(PAGE_W - 0.004, -0.004, -0.04);

  const floorTex = track(makeShadowTexture(THREE));
  const floor = new THREE.Mesh(
    track(new THREE.PlaneGeometry(5.4, 2.6)),
    track(new THREE.MeshBasicMaterial({ map: floorTex, transparent: true, depthWrite: false })),
  );
  floor.position.set(0, -0.1, -0.12);
  book.add(floor);

  const coverCanvas = document.createElement("canvas");
  coverCanvas.width = PAGE_PX_W;
  coverCanvas.height = PAGE_PX_H;
  const coverTexture = track(new THREE.CanvasTexture(coverCanvas));
  coverTexture.colorSpace = THREE.SRGBColorSpace;
  coverTexture.anisotropy = 4;
  const coverFace = track(
    new THREE.MeshStandardMaterial({ map: coverTexture, roughness: 0.62, metalness: 0.05 }),
  );

  function paintCover(item: Species | null) {
    const ctx = coverCanvas.getContext("2d");
    if (!ctx) return;
    drawClosedCover(ctx, fonts, item);
    coverTexture.needsUpdate = true;
  }

  let coverIndex = -1;

  const coverW = PAGE_W + 0.066;
  const coverH = PAGE_H + 0.088;
  const endpaper = track(
    new THREE.MeshStandardMaterial({ color: 0x67472c, roughness: 0.82, metalness: 0 }),
  );
  const frontHinge = new THREE.Group();
  const frontBoard = new THREE.Mesh(track(new THREE.BoxGeometry(coverW, coverH, 0.046)), [
    gilt,
    leather,
    leather,
    leather,
    endpaper,
    coverFace,
  ]);
  frontBoard.position.set(coverW / 2, -0.008, -0.052);
  frontHinge.add(frontBoard);
  frontHinge.position.set(0, 0, 0);

  const backBoard = new THREE.Mesh(track(new THREE.BoxGeometry(coverW, coverH, 0.046)), [
    leather,
    gilt,
    leather,
    leather,
    endpaper,
    leather,
  ]);
  backBoard.position.set(-coverW / 2, -0.008, -0.052);

  if (species.length === 0) {
    const closedOnly = buildClosedCover(THREE, track, fonts, leather, gilt, null);
    book.add(closedOnly);
  } else {
    book.add(backBoard, frontHinge);
  }

  const blank = () => makePaperTexture(THREE, track, compact);

  const leftTex = blank();
  const rightTex = blank();
  const frontTex = blank();
  const backTex = blank();

  const leftMat = track(new THREE.MeshLambertMaterial({ toneMapped: false, map: leftTex }));
  const rightMat = track(new THREE.MeshLambertMaterial({ toneMapped: false, map: rightTex }));
  const frontMat = track(new THREE.MeshLambertMaterial({ toneMapped: false, map: frontTex }));
  const backMat = track(
    new THREE.MeshLambertMaterial({
      map: backTex,
      toneMapped: false,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    }),
  );

  function restingPage(left: boolean, material: typeof leftMat) {
    const geo = track(createCurlGeometry(THREE, PAGE_W, PAGE_H, left ? "back" : "front"));
    deform(geo, left ? 1 : 0);
    const page = new THREE.Mesh(geo, material);
    page.position.z = 0.02;
    return page;
  }
  const leftPage = restingPage(true, leftMat);
  const rightPage = restingPage(false, rightMat);

  const frontGeo = track(createCurlGeometry(THREE, PAGE_W, PAGE_H, "front"));
  const backGeo = track(createCurlGeometry(THREE, PAGE_W, PAGE_H, "back"));
  const flipFront = new THREE.Mesh(frontGeo, frontMat);
  const flipBack = new THREE.Mesh(backGeo, backMat);
  flipFront.position.z = 0.024;
  flipBack.position.z = 0.024;
  flipFront.visible = false;
  flipBack.visible = false;
  flipFront.frustumCulled = flipBack.frustumCulled = false;
  flipFront.renderOrder = 3;
  flipBack.renderOrder = 3;

  const shadeMat = () =>
    track(
      new THREE.MeshBasicMaterial({
        color: 0x1c140e,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    );
  const rightShadeMat = shadeMat();
  const leftShadeMat = shadeMat();
  const rightShade = new THREE.Mesh(
    track(new THREE.PlaneGeometry(PAGE_W * 0.98, PAGE_H * 0.98)),
    rightShadeMat,
  );
  rightShade.position.set(PAGE_W / 2, 0, 0.068);
  const leftShade = new THREE.Mesh(
    track(new THREE.PlaneGeometry(PAGE_W * 0.98, PAGE_H * 0.98)),
    leftShadeMat,
  );
  leftShade.position.set(-PAGE_W / 2, 0, 0.068);

  const pagesGroup = new THREE.Group();
  if (species.length > 0) {
    pagesGroup.add(...leftSheets, spine, edgeL);
    pagesGroup.add(leftPage, leftShade, flipFront, flipBack);
    book.add(pagesGroup);
    frontHinge.add(rightPage, rightShade, edgeR, ...rightSheets);
  }

  let disposed = false;
  let visible = true;
  let raf = 0;
  let last = 0;
  let index = 0;
  let busy = false;
  let queued: 1 | -1 | 0 = 0;
  const anim = { active: false, from: 0, to: 1, elapsed: 0, duration: 0.84, toIndex: 0 };

  function wake() {
    if (!raf && visible && !disposed && !document.hidden) raf = requestAnimationFrame(frame);
  }

  // Reuse both sides of the current and incoming spread. A completed turn
  // changes material bindings only, with no extra canvas copies or uploads.
  const spreads = [
    { portrait: leftTex, notes: rightTex, index: -1 },
    { portrait: backTex, notes: frontTex, index: -1 },
  ];
  let current = spreads[0];
  let incoming = spreads[1];

  function paintSpread(spread: typeof current, target: number) {
    const item = species[target];
    if (!item || disposed) return;
    const folio = String(target + 1).padStart(2, "0");
    if (spread.index !== target) {
      paintNotes(spread.notes.image as HTMLCanvasElement, item, fonts, folio);
      spread.notes.needsUpdate = true;
      spread.index = target;
    }
    paintPortrait(spread.portrait.image as HTMLCanvasElement, item, fonts, images, folio);
    spread.portrait.needsUpdate = true;
  }

  const pending = new Map<string, HTMLImageElement>();
  function requestPortrait(item: Species) {
    const src = item.image;
    if (!src || images.has(src) || pending.has(src)) return;
    const img = new Image();
    pending.set(src, img);
    img.crossOrigin = "anonymous";
    img.decoding = "async";
    function finish(result: HTMLImageElement | "error") {
      if (disposed || pending.get(src) !== img) return;
      pending.delete(src);
      images.set(src, result);
      if (result === "error") return;
      for (const spread of spreads) {
        if (species[spread.index]?.image === src) paintSpread(spread, spread.index);
      }
      wake();
    }
    img.onload = () => finish(img);
    img.onerror = () => {
      if (img.getAttribute("src") !== src) img.src = src;
      else finish("error");
    };
    img.src = speciesImage(src, compact ? 750 : 1080);
  }

  function loadNearby() {
    const keep = new Set<string>();
    for (const step of [0, 1, -1]) {
      const item = species[(index + step + species.length) % species.length];
      if (!item) continue;
      keep.add(item.image);
      requestPortrait(item);
    }
    for (const src of images.keys()) if (!keep.has(src)) images.delete(src);
    for (const [src, img] of pending) {
      if (keep.has(src)) continue;
      img.onload = img.onerror = null;
      img.removeAttribute("src");
      pending.delete(src);
    }
  }
  paintSpread(current, 0);
  loadNearby();

  function applyCurl(progress: number) {
    deform(frontGeo, progress);
    deform(backGeo, progress);
    const shade = Math.sin(progress * Math.PI);
    rightShadeMat.opacity = shade * (1 - progress) * 0.35;
    leftShadeMat.opacity = shade * progress * 0.35;
  }

  function startFlip(direction: 1 | -1) {
    busy = true;
    handlers.onTurning(true);
    anim.toIndex = (index + direction + species.length) % species.length;
    if (incoming.index !== anim.toIndex) paintSpread(incoming, anim.toIndex);
    const forward = direction === 1;
    leftMat.map = forward ? current.portrait : incoming.portrait;
    rightMat.map = forward ? incoming.notes : current.notes;
    frontMat.map = forward ? current.notes : incoming.notes;
    backMat.map = forward ? incoming.portrait : current.portrait;
    anim.from = forward ? 0 : 1;
    anim.to = forward ? 1 : 0;
    anim.elapsed = 0;
    anim.active = true;
    flipFront.visible = flipBack.visible = true;
    wake();
  }

  function finishFlip() {
    index = anim.toIndex;
    anim.active = false;
    [current, incoming] = [incoming, current];
    leftMat.map = current.portrait;
    rightMat.map = current.notes;
    flipFront.visible = flipBack.visible = false;
    rightShadeMat.opacity = leftShadeMat.opacity = 0;
    handlers.onIndex(index);
    loadNearby();
    const follow = queued;
    queued = 0;
    if (follow) {
      startFlip(follow);
      return;
    }
    busy = false;
    handlers.onTurning(false);
  }

  let closeT = 0;
  let closeTarget = 0;

  function turn(direction: 1 | -1) {
    if (species.length < 2 || closeTarget > 0.02 || closeT > 0.08) return;
    if (busy) {
      queued = direction;
      return;
    }
    startFlip(direction);
  }

  const view = { yaw: 0, pitch: 0.17, zoom: 1 };
  const target = { ...view };

  function clamp(value: number, min: number, max: number) {
    return Math.min(max, Math.max(min, value));
  }

  function resetView() {
    target.yaw = closeTarget ? 0.32 : 0;
    target.pitch = closeTarget ? 0.12 : 0.17;
    target.zoom = 1;
    wake();
  }

  function zoomBy(factor: number) {
    target.zoom = clamp(target.zoom * factor, 0.35, 1.55);
    wake();
  }

  apiRef.current = {
    next: () => turn(1),
    prev: () => turn(-1),
    setClosed: (next) => {
      if (!species.length || busy) return false;
      if (next && coverIndex !== index) {
        paintCover(species[index]);
        coverIndex = index;
      }
      closeTarget = next ? 1 : 0;
      resetView();
      return true;
    },
    zoomBy,
    resetView,
  };

  let closedZ = baseZ;
  function resize() {
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    if (width < 2 || height < 2) return;
    const narrow = window.matchMedia("(max-width: 640px)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(1800000 / (width * height)));
    renderer.setDrawingBufferSize(width, height, dpr);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    // Reserve space below the spread for captions, and beside it for arrows.
    const f = 0.5 / Math.tan((camera.fov * Math.PI) / 360);
    const distH = ((coverH + 0.065) * BOOK_SCALE * f * height) / (height - 100);
    const distW = ((coverW * 2 + 0.1) * BOOK_SCALE * f * height) / (width - (narrow ? 12 : 128));
    baseZ = Math.max(distH, distW) + 0.12;
    closedZ = Math.max(distH, distW * 0.55);
    camera.setViewOffset(width, height, 0, 26, width, height);
    wake();
  }

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(stage);
  resize();

  const pointers = new Map<number, { x: number; y: number }>();
  let pinchDistance = 0;

  function onPointerDown(event: PointerEvent) {
    if (event.button !== 0 || pointers.size >= 2) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    canvas.setPointerCapture(event.pointerId);
    stage.classList.add("is-dragging");
  }

  function onPointerMove(event: PointerEvent) {
    const point = pointers.get(event.pointerId);
    if (!point) return;
    const dx = event.clientX - point.x;
    const dy = event.clientY - point.y;
    point.x = event.clientX;
    point.y = event.clientY;
    if (pointers.size === 2) {
      const [first, second] = pointers.values();
      const distance = Math.hypot(first.x - second.x, first.y - second.y);
      if (distance && pinchDistance) zoomBy(pinchDistance / distance);
      pinchDistance = distance;
    } else {
      target.yaw = clamp(target.yaw - dx * 0.006, -1.32, 1.32);
      target.pitch = clamp(target.pitch - dy * 0.004, -0.65, 1.08);
      wake();
    }
  }

  function onPointerUp(event: PointerEvent) {
    pointers.delete(event.pointerId);
    pinchDistance = 0;
    if (!pointers.size) stage.classList.remove("is-dragging");
  }

  function onWheel(event: WheelEvent) {
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    zoomBy(Math.exp(event.deltaY * 0.003));
  }

  function updateVisibility() {
    if (visible && !document.hidden) wake();
    else {
      cancelAnimationFrame(raf);
      raf = last = 0;
    }
  }

  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    updateVisibility();
  });
  visibility.observe(stage);
  document.addEventListener("visibilitychange", updateVisibility);
  const events = new AbortController();
  const { signal } = events;
  canvas.addEventListener("pointermove", onPointerMove, { signal });
  canvas.addEventListener("pointerdown", onPointerDown, { signal });
  canvas.addEventListener("pointerup", onPointerUp, { signal });
  canvas.addEventListener("pointercancel", onPointerUp, { signal });
  canvas.addEventListener("lostpointercapture", onPointerUp, { signal });
  canvas.addEventListener("wheel", onWheel, { passive: false, signal });
  canvas.addEventListener(
    "webglcontextlost",
    () => {
      visible = false;
      visibility.disconnect();
      updateVisibility();
      handlers.onReady(false);
    },
    { signal },
  );

  function frame(now: number) {
    raf = 0;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    last = now;
    const reduce = motion.matches;
    if (anim.active) {
      anim.elapsed += dt;
      const t = reduce ? 1 : Math.min(1, anim.elapsed / anim.duration);
      const eased = t * t * (3 - 2 * t);
      if (t === 1) finishFlip();
      else applyCurl(anim.from + (anim.to - anim.from) * eased);
    }

    const smooth = reduce ? 1 : 1 - Math.exp(-dt * (pointers.size ? 21 : 10));
    let moving = false;
    function approach(value: number, goal: number, blend = smooth) {
      if (Math.abs(goal - value) < 0.0003 || reduce) return goal;
      moving = true;
      return value + (goal - value) * blend;
    }
    view.yaw = approach(view.yaw, target.yaw);
    view.pitch = approach(view.pitch, target.pitch);
    view.zoom = approach(view.zoom, target.zoom);
    closeT = approach(closeT, closeTarget, 1 - Math.exp(-dt * 5));
    const swing = closeT * closeT * (3 - 2 * closeT);
    const angle = Math.PI * swing;
    frontHinge.rotation.y = -angle;
    // Offset the hinge by the page block thickness so the two halves meet
    // face-to-face instead of cutting through one another at full closure.
    frontHinge.position.set(0.065 * Math.sin(angle), 0, 0.065 * (1 - Math.cos(angle)));
    book.position.x = coverW * 0.5 * BOOK_SCALE * swing;
    const single = species.length ? swing : 1;
    floor.scale.x = 1 - 0.47 * single;
    floor.position.x = -coverW * 0.5 * swing;
    const dist = (baseZ + (closedZ - baseZ) * single) * view.zoom;
    camera.position.set(
      Math.sin(view.yaw) * dist * Math.cos(view.pitch),
      Math.sin(view.pitch) * dist,
      Math.cos(view.yaw) * dist * Math.cos(view.pitch),
    );
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
    if (anim.active || moving) wake();
    else last = 0;
  }

  handlers.onReady(true);
  return () => {
    disposed = true;
    cancelAnimationFrame(raf);
    events.abort();
    document.removeEventListener("visibilitychange", updateVisibility);
    resizeObserver.disconnect();
    visibility.disconnect();
    pending.forEach((img) => {
      img.onload = img.onerror = null;
      img.removeAttribute("src");
    });
    pending.clear();
    images.clear();
    stage.classList.remove("is-dragging");
    apiRef.current = null;
    disposables.forEach((item) => item.dispose());
    renderer.dispose();
  };
}

function buildClosedCover(
  THREE: ThreeModule,
  track: <T extends { dispose: () => void }>(item: T) => T,
  fonts: { serif: string; sans: string },
  leather: InstanceType<ThreeModule["MeshStandardMaterial"]>,
  gilt: InstanceType<ThreeModule["MeshStandardMaterial"]>,
  species: Species | null,
) {
  const canvas = document.createElement("canvas");
  canvas.width = CANVAS_W;
  canvas.height = CANVAS_H;
  const ctx = canvas.getContext("2d");
  if (ctx) drawClosedCover(ctx, fonts, species);
  const texture = track(new THREE.CanvasTexture(canvas));
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const face = track(
    new THREE.MeshStandardMaterial({ map: texture, roughness: 0.62, metalness: 0.05 }),
  );
  const cover = new THREE.Mesh(track(new THREE.BoxGeometry(1.52, 2.02, 0.2)), [
    gilt,
    leather,
    leather,
    leather,
    face,
    leather,
  ]);
  cover.rotation.y = -0.42;
  cover.position.z = 0.04;
  return cover;
}

function makePaperTexture(
  THREE: ThreeModule,
  track: <T extends { dispose: () => void }>(item: T) => T,
  compact: boolean,
) {
  const canvas = document.createElement("canvas");
  canvas.width = compact ? PAGE_PX_W : CANVAS_W;
  canvas.height = compact ? PAGE_PX_H : CANVAS_H;
  const texture = track(new THREE.CanvasTexture(canvas));
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function makeShadowTexture(THREE: ThreeModule) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.scale(2, 1);
    const glow = ctx.createRadialGradient(128, 128, 22, 128, 128, 128);
    glow.addColorStop(0, "rgba(0,0,0,0.5)");
    glow.addColorStop(0.72, "rgba(0,0,0,0.38)");
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 512, 256);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createCurlGeometry(
  THREE: ThreeModule,
  width: number,
  height: number,
  face: "front" | "back",
) {
  const geo = new THREE.BufferGeometry();
  const count = (SEG_X + 1) * (SEG_Y + 1);
  const positions = new Float32Array(count * 3);
  const uvs = new Float32Array(count * 2);
  const indices: number[] = [];

  for (let iy = 0; iy <= SEG_Y; iy += 1) {
    const localY = (0.5 - iy / SEG_Y) * height;
    const v = 1 - iy / SEG_Y;
    for (let ix = 0; ix <= SEG_X; ix += 1) {
      const localX = (ix / SEG_X) * width;
      const i = iy * (SEG_X + 1) + ix;
      positions[i * 3] = localX;
      positions[i * 3 + 1] = localY;
      positions[i * 3 + 2] = 0;
      uvs[i * 2] = face === "front" ? ix / SEG_X : 1 - ix / SEG_X;
      uvs[i * 2 + 1] = v;
    }
  }

  for (let iy = 0; iy < SEG_Y; iy += 1) {
    for (let ix = 0; ix < SEG_X; ix += 1) {
      const a = ix + (SEG_X + 1) * iy;
      const b = ix + (SEG_X + 1) * (iy + 1);
      const c = ix + 1 + (SEG_X + 1) * (iy + 1);
      const d = ix + 1 + (SEG_X + 1) * iy;
      if (face === "front") indices.push(a, b, d, b, c, d);
      else indices.push(a, d, b, b, d, c);
    }
  }

  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Integrate the tangent along each row so the paper retains its length
// through a turn. The corner leads slightly and the edge follows the spine.
function deform(geo: InstanceType<ThreeModule["BufferGeometry"]>, progress: number) {
  const pos = geo.getAttribute("position") as BufferAttribute;
  const theta = progress * Math.PI;
  const bend = Math.sin(theta);
  const step = PAGE_W / SEG_X;
  for (let row = 0; row <= SEG_Y; row++) {
    const v = row / SEG_Y;
    const y = (0.5 - v) * PAGE_H;
    let x = 0,
      z = 0;
    const first = row * (SEG_X + 1);
    pos.setXYZ(first, x, y, z);
    for (let col = 1; col <= SEG_X; col++) {
      const u = (col - 0.5) / SEG_X;
      const gutter = (0.34 * Math.exp(-u * 10) - 0.028) * Math.cos(theta);
      const angle = theta + gutter + bend * (0.64 - 1.15 * u + (v - 0.5) * 0.23 * u);
      x += step * Math.cos(angle);
      z += step * Math.sin(angle);
      pos.setXYZ(first + col, x, y, z);
    }
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
}

function imageFor(species: Species, images: Map<string, HTMLImageElement | "error">) {
  const found = images.get(species.image);
  return found instanceof HTMLImageElement ? found : null;
}

function beginPage(ctx: CanvasRenderingContext2D) {
  ctx.setTransform(ctx.canvas.width / PAGE_PX_W, 0, 0, ctx.canvas.height / PAGE_PX_H, 0, 0);
}

function paintPortrait(
  canvas: HTMLCanvasElement,
  species: Species,
  fonts: { serif: string; sans: string },
  images: Map<string, HTMLImageElement | "error">,
  folio: string,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  drawPaper(ctx, species.id, "right");
  roundRect(ctx, PHOTO.x, PHOTO.y, PHOTO.w, PHOTO.h, 14);
  ctx.save();
  ctx.clip();
  const image = imageFor(species, images);
  if (image) drawCover(ctx, image, PHOTO.x, PHOTO.y, PHOTO.w, PHOTO.h);
  else drawMonogram(ctx, PHOTO.x, PHOTO.y, PHOTO.w, PHOTO.h, species.name, fonts);
  ctx.restore();

  let y = PHOTO.y + PHOTO.h + 36;
  ctx.fillStyle = "#3f6b52";
  ctx.font = `600 18px ${fonts.sans}`;
  ctx.textBaseline = "top";
  ctx.fillText(species.category.toUpperCase(), 58, y);
  y += 34;
  ctx.fillStyle = "#1c3329";
  ctx.font = `700 52px ${fonts.serif}`;
  y = drawWrapped(ctx, species.name || "Untitled species", 56, y, 640, 58, 2);
  y += 8;
  ctx.fillStyle = "#5d6b58";
  ctx.font = `italic 28px ${fonts.serif}`;
  drawWrapped(ctx, species.scientific || "Species record", 56, y, 640, 34, 2);

  ctx.fillStyle = "#7d6a45";
  ctx.font = `500 18px ${fonts.sans}`;
  ctx.fillText(ellipsis(ctx, species.region || "Range unrecorded", 580), 58, PAGE_PX_H - 78);
  ctx.fillStyle = "#3f6b52";
  ctx.font = `600 18px ${fonts.sans}`;
  ctx.textAlign = "right";
  ctx.fillText(folio, PAGE_PX_W - 52, PAGE_PX_H - 78);
  ctx.textAlign = "left";
}

function paintNotes(
  canvas: HTMLCanvasElement,
  species: Species,
  fonts: { serif: string; sans: string },
  folio: string,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  drawPaper(ctx, `${species.id}-notes`, "left");
  ctx.textBaseline = "top";
  ctx.fillStyle = "#3f6b52";
  ctx.font = `600 19px ${fonts.sans}`;
  ctx.fillText("SPECIVERSE FIELD NOTES", 78, 64);
  ctx.strokeStyle = "rgba(63, 107, 82, 0.35)";
  ctx.beginPath();
  ctx.moveTo(78, 96);
  ctx.lineTo(PAGE_PX_W - 56, 96);
  ctx.stroke();

  ctx.fillStyle = "#1c3329";
  ctx.font = `700 46px ${fonts.serif}`;
  let y = drawWrapped(ctx, species.name || "Untitled species", 76, 118, 620, 52, 2);
  y += 6;
  ctx.fillStyle = "#5d6b58";
  ctx.font = `italic 26px ${fonts.serif}`;
  y = drawWrapped(ctx, species.scientific || "Species record", 76, y, 620, 32, 2);
  y += 16;
  drawPill(ctx, species.status || "Unlisted", 78, y, species.statusTone, fonts);
  y += 58;

  const rows: [string, string][] = [
    ["Region", species.region || "—"],
    ["Habitat", species.habitat || "—"],
    ["Diet", species.diet || "—"],
    ["Population", species.wildPopulation || "—"],
  ];
  rows.forEach(([label, value]) => {
    ctx.fillStyle = "#7a6a4c";
    ctx.font = `600 18px ${fonts.sans}`;
    ctx.fillText(label.toUpperCase(), 78, y);
    ctx.fillStyle = "#24382d";
    ctx.font = `400 26px ${fonts.sans}`;
    y = drawWrapped(ctx, value, 230, y, 470, 32, 2);
    y += 12;
  });

  y += 8;
  ctx.fillStyle = "#1c3329";
  ctx.font = `400 28px ${fonts.serif}`;
  const note =
    species.introduction.trim() || species.fieldNote || "A field record from the SpeciVerse guide.";
  y = drawWrapped(ctx, note, 78, y, 620, 39, Math.min(6, Math.floor((PAGE_PX_H - 88 - y) / 39)));

  const facts = species.facts.filter(Boolean).slice(0, 3);
  if (facts.length && y < PAGE_PX_H - 180) {
    y += 18;
    ctx.fillStyle = "#3f6b52";
    ctx.font = `600 18px ${fonts.sans}`;
    ctx.fillText("IN THE FIELD", 78, y);
    y += 28;
    ctx.fillStyle = "#24382d";
    ctx.font = `400 24px ${fonts.sans}`;
    facts.forEach((fact) => {
      const available = Math.floor((PAGE_PX_H - 88 - y) / 28);
      if (available < 1) return;
      y = drawWrapped(ctx, `·  ${fact}`, 78, y, 620, 28, Math.min(available, 2));
      y += 6;
    });
  }

  ctx.fillStyle = "#3f6b52";
  ctx.font = `600 18px ${fonts.sans}`;
  ctx.textAlign = "right";
  ctx.fillText(folio, PAGE_PX_W - 56, PAGE_PX_H - 72);
  ctx.textAlign = "left";
}

function drawPaper(ctx: CanvasRenderingContext2D, seedKey: string, spine: "left" | "right") {
  beginPage(ctx);
  ctx.clearRect(0, 0, PAGE_PX_W, PAGE_PX_H);
  ctx.fillStyle = "#f4efe6";
  ctx.fillRect(0, 0, PAGE_PX_W, PAGE_PX_H);
  const wash = ctx.createLinearGradient(0, 0, PAGE_PX_W, PAGE_PX_H);
  wash.addColorStop(0, "rgba(255, 252, 246, 0.65)");
  wash.addColorStop(1, "rgba(206, 188, 156, 0.2)");
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, PAGE_PX_W, PAGE_PX_H);

  const random = mulberry(hashString(seedKey));
  for (let i = 0; i < 420; i += 1) {
    ctx.strokeStyle = `rgba(120, 96, 60, ${0.012 + random() * 0.03})`;
    ctx.beginPath();
    const x = random() * PAGE_PX_W,
      y = random() * PAGE_PX_H;
    ctx.moveTo(x, y);
    ctx.lineTo(x + random() * 10, y + random() * 4 - 2);
    ctx.stroke();
  }

  const gradient =
    spine === "left"
      ? ctx.createLinearGradient(0, 0, 110, 0)
      : ctx.createLinearGradient(PAGE_PX_W - 110, 0, PAGE_PX_W, 0);
  if (spine === "left") {
    gradient.addColorStop(0, "rgba(72, 52, 28, 0.22)");
    gradient.addColorStop(1, "rgba(72, 52, 28, 0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 110, PAGE_PX_H);
  } else {
    gradient.addColorStop(0, "rgba(72, 52, 28, 0)");
    gradient.addColorStop(1, "rgba(72, 52, 28, 0.22)");
    ctx.fillStyle = gradient;
    ctx.fillRect(PAGE_PX_W - 110, 0, 110, PAGE_PX_H);
  }
}

function drawClosedCover(
  ctx: CanvasRenderingContext2D,
  fonts: { serif: string; sans: string },
  species: Species | null,
) {
  beginPage(ctx);
  ctx.clearRect(0, 0, PAGE_PX_W, PAGE_PX_H);
  ctx.fillStyle = "#1a3328";
  ctx.fillRect(0, 0, PAGE_PX_W, PAGE_PX_H);
  const leather = ctx.createLinearGradient(0, 0, PAGE_PX_W, 0);
  leather.addColorStop(0, "#091b12");
  leather.addColorStop(0.03, "#38563b");
  leather.addColorStop(0.065, "#11271b");
  leather.addColorStop(0.12, "#284934");
  leather.addColorStop(1, "#152f21");
  ctx.fillStyle = leather;
  ctx.fillRect(0, 0, PAGE_PX_W, PAGE_PX_H);
  ctx.strokeStyle = "#d2b675";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(384, 197, 58, 0, Math.PI * 2);
  ctx.moveTo(370, 240);
  ctx.quadraticCurveTo(327, 185, 412, 149);
  ctx.quadraticCurveTo(432, 218, 370, 230);
  ctx.moveTo(369, 241);
  ctx.lineTo(398, 179);
  ctx.stroke();
  ctx.strokeStyle = "#c6a15a";
  ctx.lineWidth = 3;
  ctx.strokeRect(42, 42, PAGE_PX_W - 84, PAGE_PX_H - 84);
  ctx.strokeStyle = "rgba(198, 161, 90, 0.45)";
  ctx.strokeRect(54, 54, PAGE_PX_W - 108, PAGE_PX_H - 108);
  ctx.fillStyle = "#e7d7b0";
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.font = `600 18px ${fonts.sans}`;
  ctx.fillText("THE LIVING GUIDE", PAGE_PX_W / 2, 300);
  ctx.fillStyle = "#f4efe6";
  ctx.font = `700 64px ${fonts.serif}`;
  ctx.fillText("SpeciVerse", PAGE_PX_W / 2, 360);
  ctx.fillStyle = "#c6a15a";
  ctx.font = `italic 30px ${fonts.serif}`;
  ctx.fillText("Field book", PAGE_PX_W / 2, 440);
  ctx.fillStyle = "rgba(244, 239, 230, 0.82)";
  if (species) {
    ctx.font = `700 36px ${fonts.serif}`;
    drawWrapped(ctx, species.name, PAGE_PX_W / 2, 530, 520, 44, 2);
    ctx.font = `italic 22px ${fonts.serif}`;
    ctx.fillStyle = "#d7c49a";
    drawWrapped(ctx, species.scientific, PAGE_PX_W / 2, 640, 520, 30, 2);
  } else {
    ctx.font = `400 22px ${fonts.sans}`;
    ctx.fillText("No species have been recorded yet.", PAGE_PX_W / 2, 560);
  }
  ctx.textAlign = "left";
}

function drawMonogram(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  name: string,
  fonts: { serif: string; sans: string },
) {
  const tone = ctx.createLinearGradient(x, y, x, y + height);
  tone.addColorStop(0, "#244838");
  tone.addColorStop(1, "#10241c");
  ctx.fillStyle = tone;
  ctx.fillRect(x, y, width, height);
  ctx.fillStyle = "#e7f0e4";
  ctx.font = `700 ${Math.floor(Math.min(width, height) * 0.38)}px ${fonts.serif}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText((name || "S").slice(0, 1).toUpperCase(), x + width / 2, y + height / 2);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
}

function drawCover(
  ctx: CanvasRenderingContext2D,
  image: CanvasImageSource & { width: number; height: number },
  x: number,
  y: number,
  width: number,
  height: number,
) {
  const ratio = image.width / image.height;
  const frame = width / height;
  let sx = 0;
  let sy = 0;
  let sw = image.width;
  let sh = image.height;
  if (ratio > frame) {
    sw = image.height * frame;
    sx = (image.width - sw) / 2;
  } else {
    sh = image.width / frame;
    sy = (image.height - sh) / 2;
  }
  ctx.drawImage(image, sx, sy, sw, sh, x, y, width, height);
}

function drawPill(
  ctx: CanvasRenderingContext2D,
  label: string,
  x: number,
  y: number,
  tone: string,
  fonts: { serif: string; sans: string },
) {
  ctx.font = `600 18px ${fonts.sans}`;
  const width = ctx.measureText(label).width + 28;
  ctx.fillStyle = tone === "safe" ? "#e4f0e2" : "#f4e6cc";
  roundRect(ctx, x, y, width, 34, 17);
  ctx.fill();
  ctx.fillStyle = tone === "safe" ? "#245c38" : "#7a4e10";
  ctx.textBaseline = "middle";
  ctx.fillText(label, x + 14, y + 17);
  ctx.textBaseline = "top";
}

function drawWrapped(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number,
) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  words.forEach((word) => {
    const trial = current ? `${current} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = trial;
    }
  });
  if (current) lines.push(current);
  const visible = lines.slice(0, maxLines);
  if (lines.length > maxLines && visible.length > 0) {
    const last = visible.length - 1;
    visible[last] = ellipsis(ctx, (visible[last] ?? "") + "…", maxWidth);
  }
  visible.forEach((line, lineIndex) =>
    ctx.fillText(ellipsis(ctx, line, maxWidth), x, y + lineIndex * lineHeight),
  );
  return y + Math.max(visible.length, 1) * lineHeight;
}

function ellipsis(ctx: CanvasRenderingContext2D, line: string, maxWidth: number) {
  const mark = "…";
  if (ctx.measureText(line).width <= maxWidth) return line;
  let next = line;
  while (next.length > 1 && ctx.measureText(`${next}${mark}`).width > maxWidth)
    next = next.slice(0, -1);
  return `${next}${mark}`;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
}

function hashString(value: string) {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) hash = Math.imul(hash ^ value.charCodeAt(i), 16777619);
  return hash >>> 0;
}

function mulberry(seed: number) {
  let state = seed || 1;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
