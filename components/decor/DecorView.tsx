"use client";

import { memo, useEffect, useState, type CSSProperties } from "react";
import { useConvex } from "convex/react";
import { useGeometry } from "@/lib/book/geometry";
import { photoUrl } from "@/lib/decor/assets";
import { BRUSH, fontFamily, type DecorEl, type DoodleEl, type PhotoEl } from "@/lib/decor/types";
import { OUTLINED, shapePath } from "@/lib/decor/photoShapes";
import { useVault } from "@/lib/vault/VaultProvider";

export const WASHI_CLIP = "polygon(0 8%, 3% 0, 6% 10%, 9% 0, 12% 8%, 88% 6%, 91% 0, 94% 10%, 97% 0, 100% 8%, 100% 92%, 97% 100%, 94% 90%, 91% 100%, 88% 92%, 12% 94%, 9% 100%, 6% 90%, 3% 100%, 0 92%)";
export const POLAROID = { pad: 12, bottom: 44 };

const placed = (x: number, y: number, rotation: number, scale: number, w?: number, h?: number): CSSProperties => ({
  position: "absolute",
  left: x,
  top: y,
  width: w,
  height: h,
  transform: `translate(-50%, -50%) rotate(${rotation}deg) scale(${scale})`,
  transformOrigin: "center",
});

export function usePhoto(assetId: string) {
  const client = useConvex();
  const vault = useVault();
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    vault
      .withMasterKey((k) => photoUrl(client, k, assetId))
      .then((u) => live && setUrl(u))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [assetId, client, vault]);
  return url;
}

export const TAPE = "rgba(246, 231, 180, .78)";

/** A photo cut into a shape (circle, heart, torn…), drawn as SVG so the clip matches the canvas exactly. */
function ShapedPhoto({ el, url }: { el: PhotoEl; url: string | null }) {
  const f = el.frame ?? "plain";
  const d = shapePath(f, el.w, el.h, el.id);
  const outline = OUTLINED.includes(f);
  return (
    <div style={{ ...placed(el.x, el.y, el.rotation, el.scale, el.w, el.h), filter: "drop-shadow(0 5px 8px rgba(0,0,0,.28))" }}>
      <svg width={el.w} height={el.h} viewBox={`0 0 ${el.w} ${el.h}`} style={{ overflow: "visible", display: "block" }}>
        <defs>
          <clipPath id={`ph-${el.id}`}>
            <path d={d} />
          </clipPath>
        </defs>
        {outline && <path d={d} fill="#fff" stroke="#fff" strokeWidth={12} strokeLinejoin="round" />}
        {url ? (
          <image href={url} width={el.w} height={el.h} preserveAspectRatio="xMidYMid slice" clipPath={`url(#ph-${el.id})`} />
        ) : (
          <path d={d} fill="#e8e2d6" />
        )}
      </svg>
      {f === "taped" && (
        <>
          <span style={{ position: "absolute", left: -14, top: -6, width: 54, height: 18, background: TAPE, transform: "rotate(-32deg)", transformOrigin: "0 0" }} />
          <span style={{ position: "absolute", left: el.w - 40, top: -6, width: 54, height: 18, background: TAPE, transform: "rotate(32deg)", transformOrigin: "0 0" }} />
        </>
      )}
    </div>
  );
}

function Photo({ el }: { el: PhotoEl }) {
  const url = usePhoto(el.assetId);
  if (el.frame && el.frame !== "polaroid") return <ShapedPhoto el={el} url={url} />;
  const { pad, bottom } = POLAROID;
  return (
    <div
      style={{
        ...placed(el.x, el.y, el.rotation, el.scale, el.w + pad * 2, el.h + pad + bottom),
        background: "#fdfbf6",
        boxShadow: "0 6px 14px rgba(0,0,0,.28)",
        padding: `${pad}px ${pad}px ${bottom}px`,
      }}
    >
      <div style={{ width: el.w, height: el.h, background: url ? `center / cover no-repeat url(${url})` : "#e8e2d6" }} />
      {el.caption && (
        <p style={{ position: "absolute", left: 0, right: 0, bottom: 10, textAlign: "center", fontFamily: fontFamily("casual"), fontSize: 20, color: "#3b2a4a" }}>
          {el.caption}
        </p>
      )}
    </div>
  );
}

function Doodle({ el }: { el: DoodleEl }) {
  const pts: string[] = [];
  for (let i = 0; i < el.points.length; i += 2) pts.push(`${el.points[i]},${el.points[i + 1]}`);
  const b = BRUSH[el.brush];
  return (
    <polyline
      points={pts.join(" ")}
      fill="none"
      stroke={el.brush === "glitter" ? "url(#dd-glitter)" : el.color}
      strokeWidth={el.width}
      strokeOpacity={b.opacity}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={el.brush === "highlighter" ? { mixBlendMode: "multiply" } : el.brush === "glitter" ? { filter: "drop-shadow(0 0 2px rgba(255,255,255,.9))" } : undefined}
    />
  );
}

/** Read-only decorations for one page (used on open pages and on turning pages). */
export const DecorView = memo(function DecorView({ elements, width }: { elements: DecorEl[]; /** canvas width (two pages for a spread) */ width?: number }) {
  const geo = useGeometry();
  const H = geo.H;
  const W = width ?? geo.W;
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0" style={{ width: W, height: H }}>
      {elements.map((el) => {
        switch (el.type) {
          case "frame":
            // eslint-disable-next-line @next/next/no-img-element
            return <img key={el.id} src={el.src} alt="" draggable={false} style={{ position: "absolute", inset: 0, width: W, height: H }} />;
          case "sticker":
            return (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={el.id}
                src={el.src}
                alt=""
                draggable={false}
                style={{ ...placed(el.x, el.y, el.rotation, el.scale, el.w, el.h), filter: el.flat ? "drop-shadow(0 1px 1.5px rgba(0,0,0,.14))" : "drop-shadow(0 3px 3px rgba(0,0,0,.22))" }}
              />
            );
          case "washi":
            return (
              <div
                key={el.id}
                style={{ ...placed(el.x, el.y, el.rotation, el.scale, el.w, el.h), backgroundImage: `url(${el.src})`, backgroundSize: "40px 40px", opacity: 0.78, clipPath: WASHI_CLIP }}
              />
            );
          case "text":
            return (
              <p
                key={el.id}
                style={{ ...placed(el.x, el.y, el.rotation, el.scale), whiteSpace: "pre", fontFamily: fontFamily(el.font), fontSize: el.size, lineHeight: 1.1, color: el.color, textAlign: "center" }}
              >
                {el.text}
              </p>
            );
          case "photo":
            return <Photo key={el.id} el={el} />;
          case "doodle":
            return null;
        }
      })}
      {elements.some((e) => e.type === "doodle") && (
        <svg className="absolute inset-0" width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
          <defs>
            <linearGradient id="dd-glitter" x1="0" x2="1">
              <stop offset="0" stopColor="#ff8ae2" />
              <stop offset=".5" stopColor="#9ff3ff" />
              <stop offset="1" stopColor="#c9b3f0" />
            </linearGradient>
          </defs>
          {elements.filter((e): e is DoodleEl => e.type === "doodle").map((el) => (
            <Doodle key={el.id} el={el} />
          ))}
        </svg>
      )}
    </div>
  );
});
