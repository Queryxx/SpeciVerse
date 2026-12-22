"use client";

import { createElement, memo, useEffect, useRef, useState } from "react";
import { Box, Check, Pause, Play, RotateCcw } from "lucide-react";

const specimens = [
  {
    file: "animal",
    title: "Red fox",
    detail: "Look for the dark legs, pale chest and white tip of the tail.",
    orbit: "32deg 80deg 96%",
  },
  {
    file: "flower",
    title: "Pink lily",
    detail: "Six speckled tepals curl back around the stamens.",
    orbit: "16deg 73deg 96%",
  },
  {
    file: "plant",
    title: "Fern",
    detail: "Follow the paired leaflets to the coiled young frond.",
    orbit: "12deg 71deg 96%",
  },
  {
    file: "tree",
    title: "Broadleaf tree",
    detail: "Trace the branches from the spreading roots into the canopy.",
    orbit: "35deg 81deg 96%",
  },
];

type Viewer = HTMLElement & {
  cameraOrbit: string;
  fieldOfView: string;
  resetTurntableRotation: () => void;
};

export const LivingModels = memo(function LivingModels() {
  const stage = useRef<HTMLDivElement>(null);
  const viewer = useRef<Viewer | null>(null);
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [spin, setSpin] = useState(false);
  const model = specimens[index];

  useEffect(() => {
    const node = stage.current;
    if (!node) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
      ?.saveData;
    let inView = false;
    let alive = true;
    let requested = false;
    const updateMotion = () => setSpin(!motion.matches && !saveData);
    const updateVisibility = () => {
      setVisible(inView && !document.hidden);
      if (requested || !inView || document.hidden) return;
      requested = true;
      import("@google/model-viewer")
        .then(() => {
          if (alive) setEnabled(true);
        })
        .catch(() => {
          if (alive) setFailed(true);
        });
    };
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      updateVisibility();
    });
    updateMotion();
    observer.observe(node);
    motion.addEventListener("change", updateMotion);
    document.addEventListener("visibilitychange", updateVisibility);
    return () => {
      alive = false;
      observer.disconnect();
      motion.removeEventListener("change", updateMotion);
      document.removeEventListener("visibilitychange", updateVisibility);
    };
  }, []);

  const poster = "/models/" + model.file + ".webp";
  return (
    <section className="models-section" id="models" aria-labelledby="models-title">
      <div className="collection-heading">
        <div>
          <span className="chapter-label">3D specimens</span>
          <h2 id="models-title">
            A closer <em>look</em>
          </h2>
        </div>
        <p className="models-hint">
          {failed ? "Showing a still preview" : "Drag to rotate · Pinch to zoom"}
        </p>
      </div>
      <div className="models-grid">
        <div className="model-stage" ref={stage}>
          {!loaded && (
            <img
              className="model-poster"
              width="640"
              height="640"
              src={poster}
              alt={model.title}
              loading="lazy"
            />
          )}
          {enabled &&
            !failed &&
            createElement("model-viewer", {
              key: model.file,
              ref: (node: Viewer | null) => {
                if (!node) return;
                viewer.current = node;
                const onLoad = () => setLoaded(true);
                const onError = () => {
                  setFailed(true);
                  setLoaded(false);
                };
                node.addEventListener("load", onLoad);
                node.addEventListener("error", onError);
                return () => {
                  node.removeEventListener("load", onLoad);
                  node.removeEventListener("error", onError);
                  viewer.current = null;
                };
              },
              className: "model-viewer",
              src: "/models/" + model.file + ".glb",
              alt: model.title,
              "camera-controls": true,
              "camera-orbit": model.orbit,
              "touch-action": "pan-y",
              "disable-pan": true,
              "auto-rotate": visible && spin ? true : undefined,
              "rotation-per-second": "12deg",
              "auto-rotate-delay": "1800",
              "shadow-intensity": "0.82",
              "shadow-softness": "0.87",
              "interaction-prompt": "none",
              exposure: "1",
            })}
          <span className="model-tag">
            <Box size={16} aria-hidden="true" /> {failed ? "Preview" : "3D view"}
          </span>
          {loaded && (
            <div className="model-tools">
              <button
                type="button"
                aria-label={spin ? "Pause rotation" : "Start rotation"}
                onClick={() => setSpin(!spin)}
              >
                {spin ? <Pause size={17} /> : <Play size={17} />}
              </button>
              <button
                type="button"
                aria-label="Reset model view"
                onClick={() => {
                  const element = viewer.current;
                  if (!element) return;
                  element.resetTurntableRotation();
                  element.cameraOrbit = model.orbit;
                  element.fieldOfView = "auto";
                }}
              >
                <RotateCcw size={17} />
              </button>
            </div>
          )}
        </div>
        <div className="model-options" role="group" aria-label="Choose a specimen">
          {specimens.map((item, i) => (
            <button
              key={item.file}
              type="button"
              aria-pressed={index === i}
              onClick={() => {
                if (index === i) return;
                setLoaded(false);
                setFailed(!enabled && failed);
                setIndex(i);
              }}
            >
              <img
                src={"/models/" + item.file + ".webp"}
                width={76}
                height={76}
                alt=""
                loading="lazy"
                decoding="async"
              />
              <span>
                <strong>{item.title}</strong>
                <span className="model-detail">{item.detail}</span>
              </span>
              {index === i && <Check size={17} aria-hidden="true" />}
            </button>
          ))}
        </div>
        <p className="mobile-model-note" aria-live="polite">
          {model.detail}
        </p>
      </div>
    </section>
  );
});
