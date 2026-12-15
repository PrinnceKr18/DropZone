"use client";

let apiPromise: Promise<typeof YT> | null = null;

/** Load the official YouTube IFrame Player API exactly once. */
export function loadYouTubeApi(): Promise<typeof YT> {
  if (typeof window === "undefined") return Promise.reject(new Error("client only"));
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (apiPromise) return apiPromise;

  apiPromise = new Promise((resolve, reject) => {
    const w = window as Window & { onYouTubeIframeAPIReady?: () => void };
    const prev = w.onYouTubeIframeAPIReady;
    w.onYouTubeIframeAPIReady = () => {
      prev?.();
      resolve(window.YT);
    };
    const s = document.createElement("script");
    s.src = "https://www.youtube.com/iframe_api";
    s.async = true;
    s.onerror = () => {
      apiPromise = null;
      reject(new Error("Could not load the YouTube player"));
    };
    document.head.appendChild(s);
  });
  return apiPromise;
}

/** YouTube player error codes → human messages. */
export function youTubeErrorMessage(code: number): string {
  switch (code) {
    case 2:
      return "Invalid video id";
    case 5:
      return "This video can't be played in the browser player";
    case 100:
      return "Video removed or private";
    case 101:
    case 150:
      return "The owner doesn't allow this video to be embedded";
    default:
      return "Playback error";
  }
}
