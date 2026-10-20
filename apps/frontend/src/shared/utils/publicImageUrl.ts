const mediaBase = (import.meta.env.VITE_R2_PUBLIC_BASE_URL ?? "").replace(/\/+$/, "");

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
