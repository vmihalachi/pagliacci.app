/** Reuse the element the visitor started. Read the mouth from the playhead so buffering never gets it ahead of him. */
export function speaker(mark, fps, reduceMotion) {
  const audio = new Audio();
  let stop = () => {};

  function play(clip) {
    stop();
    return new Promise((resolve) => {
      let frame;
      let done = false;
      function mouth() {
        if (reduceMotion.matches) return;
        mark.dataset.mood = "talking";
        mark.dataset.mouth = clip.mouth[Math.floor(audio.currentTime * fps)] ?? "0";
        frame = requestAnimationFrame(mouth);
      }

      // An interrupted download mustn't leave “Another one” disabled indefinitely.
      const timeout = setTimeout(() => finish(false), clip.duration * 1000 + 10000);
      function finish(ok) {
        if (done) return;
        done = true;
        clearTimeout(timeout);
        cancelAnimationFrame(frame);
        audio.onended = audio.onerror = null;
        audio.pause();
        audio.removeAttribute("src");
        audio.load();
        delete mark.dataset.mouth;
        mark.dataset.mood = "awake";
        resolve(ok);
      }

      stop = () => finish(true);
      audio.onended = stop;
      audio.onerror = () => finish(false);
      audio.src = clip.audio;
      audio.play().then(
        () => {
          if (!done) mouth();
        },
        () => finish(false),
      );
    });
  }

  return { play, stop: () => stop() };
}
