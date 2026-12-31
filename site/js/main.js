const REPO = "https://github.com/marcotruffelli/StrideMetry";

document.querySelectorAll("[data-repo]").forEach((link) => {
  link.href = REPO;
});

const words = ["Pace", "Heart rate", "Recovery", "Training load", "VO2 max", "Cadence", "Sleep", "Races"];
document.querySelector(".ticker div").innerHTML = words
  .map((word) => `<span>${word}</span>`)
  .join("")
  .repeat(2);

// Screenshot switcher with auto-rotation
const screen = document.querySelector("#screen");
const screenUrl = document.querySelector("#screen-url");
const windowEl = document.querySelector(".window");
const tabs = [...document.querySelectorAll("[data-shot]")];
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const INTERVAL = 4500;

let currentIndex = 0;
let timer = null;

function showScreen(index, restartAnim = true) {
  currentIndex = (index + tabs.length) % tabs.length;
  const tab = tabs[currentIndex];

  tabs.forEach((other, i) => {
    const active = i === currentIndex;
    other.classList.toggle("on", active);
    other.setAttribute("aria-selected", String(active));
    if (active && restartAnim) {
      // Restarts the progress bar animation on the active tab
      other.classList.remove("running");
      void other.offsetWidth;
      other.classList.add("running");
    }
  });

  screen.src = `img/${tab.dataset.shot}.png`;
  screen.alt = `StrideMetry ${tab.textContent.trim()} screen`;
  if (screenUrl) screenUrl.textContent = tab.dataset.url;

  if (restartAnim) {
    screen.classList.remove("swap");
    void screen.offsetWidth;
    screen.classList.add("swap");
  }
}

function stopAuto() {
  clearInterval(timer);
  timer = null;
}

function startAuto() {
  if (reducedMotion || timer) return;
  timer = setInterval(() => showScreen(currentIndex + 1), INTERVAL);
}

tabs.forEach((tab, i) => {
  tab.onclick = () => {
    showScreen(i);
    stopAuto();
    startAuto();
  };
});

if (windowEl) {
  windowEl.addEventListener("mouseenter", () => {
    stopAuto();
    tabs[currentIndex]?.classList.add("paused");
  });
  windowEl.addEventListener("mouseleave", () => {
    tabs[currentIndex]?.classList.remove("paused");
    startAuto();
  });
}

// Initialize
if (!reducedMotion) {
  tabs[0]?.classList.add("running");
  startAuto();
}

// Dot that runs along the route in the hero
const route = document.querySelector("#route");
if (!reducedMotion && route) {
  const svg = route.ownerSVGElement;
  const dot = document.createElement("i");
  svg.parentElement.append(dot);
  dot.style.cssText =
    "position:absolute;width:16px;height:16px;border-radius:50%;background:#fff;border:4px solid #12a8f0;box-shadow:0 0 18px #12a8f0;z-index:1;pointer-events:none";
  const length = route.getTotalLength();
  const move = (time) => {
    const top = svg.getBoundingClientRect().top - svg.parentElement.getBoundingClientRect().top;
    const point = route.getPointAtLength(((time / 9000) % 1) * length);
    dot.style.left = `${(point.x / 1200) * svg.clientWidth - 8}px`;
    dot.style.top = `${top + (point.y / 160) * svg.clientHeight - 8}px`;
    requestAnimationFrame(move);
  };
  requestAnimationFrame(move);
}
