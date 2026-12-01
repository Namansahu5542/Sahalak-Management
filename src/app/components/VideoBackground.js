"use client";

import { useEffect, useRef } from "react";

export default function VideoBackground({
  mp4 = "/background.mp4",
  webm,
  poster,
}) {
  const ref = useRef(null);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;

    // Browsers only autoplay muted video, and React doesn't always
    // render the `muted` attribute in SSR HTML, so set it here.
    v.muted = true;
    v.defaultMuted = true;

    const play = () => v.play().catch(() => {});
    play();

    // Resume if the tab was hidden and the browser paused the video.
    const onVisible = () => document.visibilityState === "visible" && play();
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  return (
    <div
      aria-hidden="true"
      style={poster ? { backgroundImage: `url(${poster})` } : undefined}
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#08090B]"
    >
      <video
        ref={ref}
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        poster={poster}
        controls={false}
        disablePictureInPicture
        disableRemotePlayback
        tabIndex={-1}
        className="absolute inset-0 h-full w-full object-cover object-center motion-reduce:hidden [&::-webkit-media-controls]:hidden [&::-webkit-media-controls-start-playback-button]:hidden"
      >
        {webm ? <source src={webm} type="video/webm" /> : null}
        <source src={mp4} type="video/mp4" />
      </video>
    </div>
  );
}