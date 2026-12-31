// The home page's script: Mister Pagliacci telling jokes in the hero (setup with the lights down, a
// 1.2 s beat, the punchline brings the lights up), keeping quiet after Shh, listening to the visitor's
// jokes at the end, and putting their own platform's store first. Only Listen requests his recordings.
import { speaker } from "./speech.js";

const i18n = JSON.parse(document.getElementById("runtime-i18n")?.textContent || "{}");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const root = document.documentElement;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// LANGUAGE: the root page and the 404 page follow the language picked here, saved on a click or a middle-click (a new tab).
for (const link of document.querySelectorAll("[data-lang]")) {
  const remember = (event) => {
    if (event.type === "auxclick" && event.button !== 1) return;
    try {
      localStorage.setItem("lang", link.dataset.lang);
    } catch {}
  };
  link.addEventListener("click", remember);
  link.addEventListener("auxclick", remember);
}

// STORE BUTTONS: the visitor's own platform leads, the other one steps back to an outline.
const platform = navigator.userAgentData?.platform ?? navigator.platform ?? "";
const ownStore = /^win/i.test(platform) ? "windows" : /^mac/i.test(platform) ? "mac" : null;
if (ownStore) {
  for (const group of document.querySelectorAll(".store-buttons")) {
    const own = group.querySelector(`[data-store="${ownStore}"]`);
    if (!own) continue;
    group.prepend(own);
    for (const other of group.querySelectorAll(`[data-store]:not([data-store="${ownStore}"])`)) {
      other.classList.add("is-alt");
    }
  }
}

// HIS MARK: blinks on a fixed, irregular schedule (the app's rig does the same), sways in CSS.
const marks = [...document.querySelectorAll(".mark[data-mood]")];
const blinkGaps = [3400, 2100, 4700, 2900, 5200, 1800, 3900];
let blinkIndex = 0;
function blink() {
  for (const mark of marks) {
    if (mark.dataset.mood === "laughing") continue;
    mark.classList.add("blink");
    setTimeout(() => mark.classList.remove("blink"), 140);
  }
  setTimeout(blink, blinkGaps[blinkIndex++ % blinkGaps.length]);
}
if (!reduceMotion.matches) setTimeout(blink, blinkGaps[0]);

/** Opens and closes a mark's mouth while he speaks; returns the function that stops it. */
function flapMouth(mark) {
  mark.dataset.mood = "talking";
  let open = false;
  const timer = setInterval(() => {
    open = !open;
    mark.dataset.mouth = open ? "3" : "0";
  }, 125);
  return () => {
    clearInterval(timer);
    delete mark.dataset.mouth;
  };
}

// LIGHTS: gel 0 is the lights down; 1–5 are the colours the punchlines bring up, in turn.
const gelCount = 5;
let lastGel = gelCount; // so the first punchline brings up gel 1, the card's colour
const themeColor = document.querySelector('meta[name="theme-color"]');
function lights(gel) {
  root.dataset.gel = String(gel);
  if (gel) lastGel = gel;
  setTimeout(
    () =>
      themeColor?.setAttribute(
        "content",
        getComputedStyle(root).getPropertyValue("--field").trim(),
      ),
    reduceMotion.matches ? 0 : 950,
  );
}

// THE HERO
const hero = document.querySelector(".hero");
const jokeBox = hero?.querySelector(".joke");

if (hero && jokeBox && i18n.jokes?.length) {
  const setupLine = jokeBox.querySelector(".setup");
  const punchLine = jokeBox.querySelector(".punch");
  const beat = document.createElement("span");
  beat.className = "beat";
  beat.setAttribute("aria-hidden", "true");
  setupLine.after(beat);
  const aside = hero.querySelector(".aside");
  const mark = hero.querySelector(".mark-hero");
  const another = hero.querySelector('[data-action="another"]');
  const shh = hero.querySelector('[data-action="shh"]');
  const listen = hero.querySelector('[data-action="listen"]');
  const voice = speaker(mark, i18n.mouthFPS, reduceMotion);
  let sound = false;
  function setSound(on) {
    sound = on;
    listen.textContent = on ? i18n.mute : i18n.listen;
    if (!on) voice.stop();
  }

  // The first joke is the one already printed; the rest come shuffled, never the same twice in a row.
  let queue = [];
  function nextJoke() {
    if (!queue.length) {
      queue = i18n.jokes.map((_, index) => index).sort(() => Math.random() - 0.5);
      if (queue[queue.length - 1] === current) queue.unshift(queue.pop());
    }
    return queue.pop();
  }
  let current = 0;

  let performance = null;
  let shushed = false;
  let resumePhase = null;

  // Cancel immediately, including while a clip is loading or the lights are changing. Only the current
  // performance may update the stage when its waits finish.
  function stop() {
    performance?.stopMouth?.();
    performance = null;
    voice.stop();
    mark.dataset.mood = "awake";
  }

  async function say(line, text, clip, run) {
    line.hidden = false;
    if (sound) {
      line.textContent = text;
      const played = await voice.play(clip);
      if (run !== performance) return;
      if (!played) {
        setSound(false);
        aside.textContent = i18n.noAudio;
        await wait(Math.min(2400, text.length * 30));
      }
      return;
    }
    if (reduceMotion.matches) {
      line.textContent = text;
      await wait(Math.min(2400, text.length * 30));
      return;
    }
    const words = text.split(/(\s+)/).map((part) => {
      if (/^\s+$/.test(part)) return document.createTextNode(part);
      const word = document.createElement("span");
      word.className = "w";
      word.textContent = part;
      return word;
    });
    line.replaceChildren(...words);
    run.stopMouth = flapMouth(mark);
    for (const word of words) {
      if (run !== performance) return;
      if (word.nodeType !== 1) continue;
      word.classList.add("on");
      await wait(70 + word.textContent.length * 52);
    }
    if (run !== performance) return;
    run.stopMouth();
    run.stopMouth = null;
    mark.dataset.mood = "awake";
  }

  /** Tell the joke from the start, or resume the part Shh interrupted. */
  async function perform(index, phase = "setup") {
    const run = { phase };
    performance = run;
    current = index;
    another.setAttribute("aria-disabled", "true");
    const { lines, clips } = i18n.jokes[index];
    const hasSetup = lines.length === 2;
    const nextGel = (lastGel % gelCount) + 1;

    if (phase === "setup") {
      beat.classList.remove("on");
      punchLine.replaceChildren();
      setupLine.replaceChildren();
      setupLine.hidden = !hasSetup;
      lights(0);
      // Start audio in the click itself. On the silent stage, give the lights time to dim.
      if (!sound && !reduceMotion.matches) await wait(450);
      if (run !== performance) return;
      if (hasSetup) {
        await say(setupLine, lines[0], clips[0], run);
        if (run !== performance) return;
        run.phase = "punch";
        beat.classList.add("on");
        await wait(i18n.partBeat * 1000);
      } else if (!sound) {
        await wait(500);
      }
      if (run !== performance) return;
    }

    if (hasSetup) lights(nextGel);
    await say(punchLine, lines.at(-1), clips.at(-1), run);
    if (run !== performance) return;
    if (!hasSetup) lights(nextGel);
    performance = null;
    another.removeAttribute("aria-disabled");
  }

  another.addEventListener("click", () => {
    if (performance || shushed) return;
    aside.textContent = "";
    void perform(nextJoke());
  });

  listen.hidden = false;
  listen.addEventListener("click", () => {
    if (shushed) return;
    setSound(!sound);
    if (!sound) return;
    stop();
    aside.textContent = "";
    void perform(current);
  });

  shh.addEventListener("click", () => {
    shushed = !shushed;
    shh.setAttribute("aria-pressed", String(shushed));
    shh.textContent = shushed ? i18n.wake : i18n.shh;
    if (shushed) {
      resumePhase = performance?.phase;
      // Stopped mid-word on the silent stage: leave half the next word and a dash.
      const word = jokeBox.querySelector(".w:not(.on)");
      if (word) {
        const text = word.textContent;
        word.textContent = text.slice(0, Math.ceil(text.length / 2));
        const dash = document.createElement("span");
        dash.className = "cut";
        dash.textContent = "—";
        word.append(dash);
        word.classList.add("on");
        while (word.nextSibling) word.nextSibling.remove();
      }
      stop();
      root.dataset.shh = "on";
      mark.dataset.mood = "hushed";
      another.setAttribute("aria-disabled", "true");
      listen.setAttribute("aria-disabled", "true");
      aside.textContent = resumePhase ? i18n.shhCut : i18n.shhQuiet;
      return;
    }
    delete root.dataset.shh;
    mark.dataset.mood = "awake";
    listen.removeAttribute("aria-disabled");
    if (resumePhase) {
      aside.textContent = i18n.wakeResume;
      void perform(current, resumePhase);
    } else {
      aside.textContent = i18n.woken;
      another.removeAttribute("aria-disabled");
    }
  });

  function leave() {
    if (sound && performance) shh.click();
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) leave();
  });
  window.addEventListener("pagehide", leave);

  // The printed joke is always silent until the visitor chooses Listen.
  jokeBox.classList.add("ready");
  if (reduceMotion.matches) lights(1);
  else void perform(0);
}

// THE FINALE: the visitor tells him a joke. Deadpan, then a hint, then he cracks.
const finale = document.querySelector(".finale");
const tell = finale?.querySelector('[data-action="tell"]');
if (finale && tell && i18n.yours?.length) {
  const talk = finale.querySelector(".talk");
  const mark = finale.querySelector(".mark-big");
  const moods = ["deadpan", "awake", "laughing"];
  let told = 0;
  let busy = false;

  const line = (className, text) => {
    const paragraph = document.createElement("p");
    paragraph.className = className;
    paragraph.textContent = text;
    return paragraph;
  };

  tell.addEventListener("click", async () => {
    if (busy) return;
    busy = true;
    const [setup, punch] = i18n.yours[told % i18n.yours.length];
    mark.dataset.mood = "awake";
    talk.replaceChildren(line("you", setup));
    await wait(reduceMotion.matches ? 400 : 1600);
    talk.append(line("you", punch));
    await wait(reduceMotion.matches ? 300 : 1100);
    const step = Math.min(told, moods.length - 1);
    talk.append(line("his", i18n.reactions[step]));
    mark.dataset.mood = moods[step];
    told += 1;
    if (told >= moods.length) tell.hidden = true;
    else tell.textContent = i18n.again;
    busy = false;
  });
}
