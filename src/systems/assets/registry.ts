import { useEffect, useState } from 'react';
import type { AssetManifest, AssetPackConfig, LoadedAsset } from './types';

const registeredPacks = new Map<string, AssetPackConfig>();
const loadedAssets = new Map<string, LoadedAsset>();
const readyListeners = new Set<() => void>();

let preloadPromise: Promise<void> | null = null;
let readyFlag = false;

function getBaseUrl(): string {
  try {
    const base = (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL;
    if (typeof base === 'string' && base.length > 0) {
      return base.endsWith('/') ? base : `${base}/`;
    }
  } catch {
    // Node / offline validator context
  }
  return '/';
}

export function resolvePackAssetUrl(packFolder: string, relativePath: string): string {
  const cleanRel = relativePath.replace(/^\/+/, '');
  return `${getBaseUrl()}assets/packs/${packFolder}/${cleanRel}`;
}

/**
 * Registers an asset pack (manifest paths under public/assets/packs/<folder>/).
 * Called by core assets and each pluggable pack's index.ts.
 */
export function registerAssetPack(
  packId: string,
  manifestPaths: string[],
  folder?: string,
): void {
  const resolvedFolder = folder ?? packId;
  registeredPacks.set(packId, {
    packId,
    folder: resolvedFolder,
    manifestPaths: [...manifestPaths],
  });
}

export function getRegisteredAssetPacks(): AssetPackConfig[] {
  return Array.from(registeredPacks.values());
}

export function getLoadedAsset(assetId: string): LoadedAsset | undefined {
  return loadedAssets.get(assetId);
}

export function getAssetManifest(assetId: string): AssetManifest | undefined {
  return loadedAssets.get(assetId)?.manifest;
}

export function isAssetPipelineReady(): boolean {
  return readyFlag;
}

export function subscribeAssetsReady(listener: () => void): () => void {
  readyListeners.add(listener);
  return () => {
    readyListeners.delete(listener);
  };
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load sprite sheet: ${url}`));
    img.src = url;
  });
}

function imageToCanvas(img: HTMLImageElement): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = img.naturalWidth || img.width;
  c.height = img.naturalHeight || img.height;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, 0, 0);
  }
  return c;
}

/**
 * Preloads all manifests and RGBA PNG sheets across every registered pack.
 * Deduplicated so BootScene and App.tsx share one fast parallel preload barrier.
 */
export function preloadAssetPacks(): Promise<void> {
  if (preloadPromise) return preloadPromise;

  preloadPromise = (async () => {
    if (typeof window === 'undefined') {
      readyFlag = true;
      return;
    }

    const packs = Array.from(registeredPacks.values());
    const jobs: Array<Promise<void>> = [];

    for (const pack of packs) {
      for (const manifestRel of pack.manifestPaths) {
        jobs.push(
          (async () => {
            const manifestUrl = resolvePackAssetUrl(pack.folder, manifestRel);
            const res = await fetch(manifestUrl);
            if (!res.ok) {
              throw new Error(`HTTP ${res.status} fetching manifest ${manifestUrl}`);
            }
            const manifest = (await res.json()) as AssetManifest;
            const sheetUrl = resolvePackAssetUrl(pack.folder, manifest.sheet);
            const image = await loadImage(sheetUrl);
            const sourceCanvas = imageToCanvas(image);
            loadedAssets.set(manifest.id, {
              manifest,
              image,
              sourceCanvas,
              packFolder: pack.folder,
            });
          })(),
        );
      }
    }

    const results = await Promise.allSettled(jobs);
    for (const r of results) {
      if (r.status === 'rejected') {
        console.warn('[assets] Preload warning:', r.reason);
      }
    }

    readyFlag = true;
    readyListeners.forEach((fn) => fn());
  })();

  return preloadPromise;
}

/**
 * React hook returning true once all PNG/JSON asset packs are loaded & ready
 * for crisp synchronous offscreen canvas compositing (prevents blank modal flashes).
 */
export function useAssetsReady(): boolean {
  const [ready, setReady] = useState<boolean>(() => isAssetPipelineReady());

  useEffect(() => {
    if (isAssetPipelineReady()) {
      setReady(true);
      return;
    }
    void preloadAssetPacks();
    return subscribeAssetsReady(() => setReady(true));
  }, []);

  return ready;
}
