"use client";

import type { ConvexReactClient } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { openBytes, openJson, sealBytes, sealJson } from "@/lib/crypto/aead";

/**
 * Photos for polaroids. Before anything leaves the device we:
 *   1. redraw the image on a canvas (max 1400px), which also drops EXIF data
 *      like GPS location and camera model,
 *   2. encrypt it with the diary's master key,
 * and upload only the ciphertext. Downloads are decrypted in memory.
 */

const MAX = 1400;
const NONCE = 24;
type Meta = { mime: string; w: number; h: number };

async function shrink(file: Blob): Promise<{ bytes: Uint8Array; w: number; h: number }> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, MAX / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * k);
  const h = Math.round(bmp.height * k);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, w, h);
  bmp.close();
  const blob: Blob = await new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("ENCODE"))), "image/jpeg", 0.85));
  return { bytes: new Uint8Array(await blob.arrayBuffer()), w, h };
}

export async function uploadPhoto(client: ConvexReactClient, key: Uint8Array, file: Blob) {
  const { bytes, w, h } = await shrink(file);
  const sealed = await sealBytes(key, bytes, "asset");
  const body = new Uint8Array(NONCE + sealed.c.byteLength);
  body.set(new Uint8Array(sealed.n), 0);
  body.set(new Uint8Array(sealed.c), NONCE);
  const url = await client.mutation(api.assets.uploadUrl, {});
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/octet-stream" }, body });
  if (!res.ok) throw new Error("UPLOAD_FAILED");
  const { storageId } = (await res.json()) as { storageId: Id<"_storage"> };
  const meta = await sealJson(key, { mime: "image/jpeg", w, h } satisfies Meta, "asset-meta");
  const id = await client.mutation(api.assets.create, { storageId, meta });
  return { id: id as string, w, h };
}

const cache = new Map<string, Promise<string>>();

/** Decrypted object URL for an asset (cached for the session). */
export function photoUrl(client: ConvexReactClient, key: Uint8Array, id: string): Promise<string> {
  let p = cache.get(id);
  if (!p) {
    p = (async () => {
      const a = await client.query(api.assets.get, { id: id as Id<"assets"> });
      if (!a.url) throw new Error("GONE");
      const meta = await openJson<Meta>(key, a.meta, "asset-meta");
      const buf = new Uint8Array(await (await fetch(a.url)).arrayBuffer());
      const plain = await openBytes(key, { v: 1, n: buf.slice(0, NONCE).buffer, c: buf.slice(NONCE).buffer }, "asset");
      return URL.createObjectURL(new Blob([plain.slice().buffer as ArrayBuffer], { type: meta.mime }));
    })();
    cache.set(id, p);
    p.catch(() => cache.delete(id));
  }
  return p;
}

/** Forget decrypted images (called on lock). */
export function clearPhotoCache() {
  for (const p of cache.values()) void p.then((u) => URL.revokeObjectURL(u)).catch(() => {});
  cache.clear();
}
