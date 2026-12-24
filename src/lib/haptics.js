// ============================================================
// haptics.js – Safe tactile haptic feedback via navigator.vibrate
// ============================================================

export function hapticTap(duration = 10) {
  try {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      navigator.vibrate(duration);
    }
  } catch {
    // Ignore on unsupported browsers
  }
}

export function hapticSuccess() {
  try {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      navigator.vibrate([10, 45, 16]);
    }
  } catch {
    // Ignore on unsupported browsers
  }
}
