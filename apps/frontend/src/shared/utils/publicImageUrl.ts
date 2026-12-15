const mediaBase = (import.meta.env.VITE_R2_PUBLIC_BASE_URL ?? "").trim().replace(/\/+$/, "");
const configuredTvcUrl = (import.meta.env.VITE_TVC_VIDEO_URL ?? "").trim();

/** Keep authored /assets paths stable while moving their delivery to R2. */
export function publicImageUrl(path: string): string {
  return mediaBase && path.startsWith("/assets/") ? `${mediaBase}${path}` : path;
}

export function publicImageSrcSet(srcSet: string): string {
  return srcSet.split(",").map((candidate) => {
    const [path, ...descriptor] = candidate.trim().split(/\s+/);
    return [publicImageUrl(path), ...descriptor].join(" ");
  }).join(", ");
}

export type TvcVideoConfig = {
  url: string | null;
  requiresProbe: boolean;
};

/**
 * Resolve optional intro TVC video URL from external storage (Cloudflare R2 / CDN)
 * without bundling large MP4 assets in Git or Git LFS.
 */
export function resolveTvcVideoConfig(): TvcVideoConfig {
  if (configuredTvcUrl) {
    const resolved =
      mediaBase && configuredTvcUrl.startsWith("/") && !configuredTvcUrl.startsWith("//")
        ? `${mediaBase}${configuredTvcUrl}`
        : configuredTvcUrl;
    return { url: resolved, requiresProbe: false };
  }

  if (mediaBase) {
    return { url: `${mediaBase}/media/tvc.mp4`, requiresProbe: true };
  }

  return { url: null, requiresProbe: false };
}
