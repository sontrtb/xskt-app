const POST_FULLSCREEN_AD_GRACE_MS = 3 * 1000;

const activeFullscreenAds = new Set<symbol>();
let lastFullscreenAdClosedAt = 0;

/**
 * Marks a full-screen ad instance as currently active/presenting.
 */
export function markFullscreenAdActive(id: symbol): void {
  activeFullscreenAds.add(id);
}

/**
 * Marks a full-screen ad instance as no longer active.
 */
export function markFullscreenAdInactive(
  id: symbol,
  recordCloseTime = true
): void {
  const wasActive = activeFullscreenAds.delete(id);
  if (wasActive && recordCloseTime) {
    lastFullscreenAdClosedAt = Date.now();
  }
}

/**
 * Returns whether any full-screen ad is currently active.
 */
export function isFullscreenAdActive(): boolean {
  return activeFullscreenAds.size > 0;
}

/**
 * Returns whether any full-screen ad is active or was closed within the grace window.
 */
export function isFullscreenAdActiveOrRecent(): boolean {
  return (
    activeFullscreenAds.size > 0 ||
    Date.now() - lastFullscreenAdClosedAt < POST_FULLSCREEN_AD_GRACE_MS
  );
}
