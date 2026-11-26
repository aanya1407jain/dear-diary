"use client";

import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  useReducedMotion,
  type MotionValue,
} from "motion/react";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import type { DeskScene as SceneId } from "@/themes/types";
import { DARKNESS, LIGHT, SceneProps, SURFACE } from "./scenes";

/**
 * The room around the diary. The surface, props and light come from the
 * diary's theme (see scenes.tsx). Layers drift a little with the mouse (or
 * phone tilt) for depth.
 */

function useParallax() {
  const reduce = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 60, damping: 18 });
  const sy = useSpring(y, { stiffness: 60, damping: 18 });

  useEffect(() => {
    if (reduce) return;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      x.set(e.clientX / window.innerWidth - 0.5);
      y.set(e.clientY / window.innerHeight - 0.5);
    };
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      x.set(Math.max(-0.5, Math.min(0.5, e.gamma / 60)));
      y.set(Math.max(-0.5, Math.min(0.5, (e.beta - 45) / 60)));
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("deviceorientation", onTilt);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("deviceorientation", onTilt);
    };
  }, [reduce, x, y]);

  return { sx, sy };
}

function Layer({
  depth,
  sx,
  sy,
  className,
  children,
}: {
  depth: number;
  sx: MotionValue<number>;
  sy: MotionValue<number>;
  className?: string;
  children?: ReactNode;
}) {
  const tx = useTransform(sx, (v) => v * depth);
  const ty = useTransform(sy, (v) => v * depth);
  return (
    <motion.div className={className} style={{ x: tx, y: ty }}>
      {children}
    </motion.div>
  );
}

/**
 * The room's light and darkness layers are drawn over the drifting content.
 * Anything that must stay bright and untransformed (the nav, dialogs, the
 * decorator) renders through <Above>, into a slot on top of those layers.
 */
const AboveSlot = createContext<HTMLElement | null>(null);

export function Above({ children }: { children: ReactNode }) {
  const slot = useContext(AboveSlot);
  return slot ? createPortal(children, slot) : null;
}

export function DeskScene({
  children,
  dim,
  night,
  scene = "wood-desk",
}: {
  children: ReactNode;
  dim?: boolean;
  night?: boolean;
  scene?: SceneId;
}) {
  const { sx, sy } = useParallax();
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  return (
    <AboveSlot.Provider value={slot}>
      <main
        className="room-grain fixed inset-0 overflow-clip"
        style={{ background: "var(--room)" }}
      >
        {/* Ink waver for handwriting: a tiny, low-frequency displacement (visual only). */}
        <svg aria-hidden width="0" height="0" className="absolute">
          <filter id="dd-wobble" x="-2%" y="-2%" width="104%" height="104%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.018 0.03"
              numOctaves="2"
              seed="3"
              result="n"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="n"
              scale="1.8"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </svg>

        <Layer depth={-10} sx={sx} sy={sy} className="absolute -inset-10">
          <div
            className="absolute inset-0 transition-[background] duration-700"
            style={SURFACE[scene]}
          />
        </Layer>

        <Layer
          depth={6}
          sx={sx}
          sy={sy}
          className="pointer-events-none absolute -inset-10"
        >
          <div
            className="absolute inset-0 transition-opacity duration-700"
            style={{ opacity: dim ? 0.75 : 1, background: LIGHT[scene] }}
          />
        </Layer>

        <Layer
          depth={-16}
          sx={sx}
          sy={sy}
          className="pointer-events-none absolute inset-0"
        >
          <SceneProps scene={scene} />
        </Layer>

        <Layer depth={-14} sx={sx} sy={sy} className="absolute inset-0">
          {children}
        </Layer>

        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 transition-opacity duration-700"
          style={{ background: DARKNESS[scene], opacity: dim ? 0.85 : 1 }}
        />

        {/* 3am: the room goes dark; one warm bedside-lamp pool falls on the diary */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 transition-opacity duration-[1500ms]"
          style={{
            opacity: night ? 1 : 0,
            background:
              "radial-gradient(ellipse 85% 85% at 50% 52%, rgba(255,170,90,.08) 0%, rgba(255,150,70,.03) 45%, rgba(4,2,0,.28) 78%, rgba(2,1,0,.6) 100%)",
          }}
        />

        <div
          ref={setSlot}
          className="pointer-events-none absolute inset-0 *:pointer-events-auto"
        />
      </main>
    </AboveSlot.Provider>
  );
}
