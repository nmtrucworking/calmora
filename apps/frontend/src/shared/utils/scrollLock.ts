type ScrollLockOptions = {
  lockHtml?: boolean;
  disableOverscroll?: boolean;
};

let bodyLockCount = 0;
let htmlLockCount = 0;
let overscrollLockCount = 0;

let savedBodyOverflow = "";
let savedHtmlOverflow = "";
let savedBodyOverscroll = "";

export function acquireBodyScrollLock(options: ScrollLockOptions = {}): () => void {
  if (typeof document === "undefined") {
    return () => undefined;
  }

  const { lockHtml = false, disableOverscroll = false } = options;

  if (bodyLockCount === 0) {
    savedBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
  }
  bodyLockCount += 1;

  if (lockHtml) {
    if (htmlLockCount === 0) {
      savedHtmlOverflow = document.documentElement.style.overflow;
      document.documentElement.style.overflow = "hidden";
    }
    htmlLockCount += 1;
  }

  if (disableOverscroll) {
    if (overscrollLockCount === 0) {
      savedBodyOverscroll = document.body.style.overscrollBehavior;
      document.body.style.overscrollBehavior = "none";
    }
    overscrollLockCount += 1;
  }

  let released = false;
  return () => {
    if (released || typeof document === "undefined") return;
    released = true;

    bodyLockCount = Math.max(0, bodyLockCount - 1);
    if (bodyLockCount === 0) {
      document.body.style.overflow = savedBodyOverflow;
      savedBodyOverflow = "";
    }

    if (lockHtml) {
      htmlLockCount = Math.max(0, htmlLockCount - 1);
      if (htmlLockCount === 0) {
        document.documentElement.style.overflow = savedHtmlOverflow;
        savedHtmlOverflow = "";
      }
    }

    if (disableOverscroll) {
      overscrollLockCount = Math.max(0, overscrollLockCount - 1);
      if (overscrollLockCount === 0) {
        document.body.style.overscrollBehavior = savedBodyOverscroll;
        savedBodyOverscroll = "";
      }
    }
  };
}
