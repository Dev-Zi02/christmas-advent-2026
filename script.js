(() => {
  // 언어 선택: ?lang=es 또는 마지막 선택을 기억해요
  const root = document.documentElement;
  const buttons = document.querySelectorAll("[data-set-lang]");
  if (!buttons.length) return;
  let saved = null;
  try { saved = localStorage.getItem("lang"); } catch (e) {}
  const q = new URLSearchParams(location.search).get("lang");
  const apply = (l) => {
    if (l !== "ko" && l !== "es") l = "ko";
    root.dataset.lang = l;
    root.lang = l;
    buttons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.setLang === l)));
  };
  const browser = (navigator.language || "").toLowerCase().startsWith("es") ? "es" : "ko";
  apply(q || saved || browser);
  buttons.forEach((b) =>
    b.addEventListener("click", () => {
      apply(b.dataset.setLang);
      try { localStorage.setItem("lang", b.dataset.setLang); } catch (e) {}
    })
  );
})();

(() => {
  const root = document.documentElement;
  root.classList.add("js");

  const stage = document.querySelector(".stage");
  if (!stage) return;

  const animated = window.matchMedia(
    "(prefers-reduced-motion: no-preference) and (min-height: 481px)"
  );

  const clamp = (v) => Math.min(1, Math.max(0, v));
  const smooth = (t) => t * t * (3 - 2 * t);

  // 스크롤 위치(target)를 따라 화면 값(shown)이 천천히 따라가요
  const FOLLOW = 0.06;
  let target = 0;
  let shown = 0;
  let running = false;

  function render() {
    // 1단계: 봉투 덮개가 열림 / 2단계: 카드가 올라와 화면을 채움
    const f = smooth(clamp(shown / 0.28));
    const e = smooth(clamp((shown - 0.25) / 0.6));

    stage.style.setProperty("--p", shown.toFixed(4));
    stage.style.setProperty("--f", f.toFixed(4));
    stage.style.setProperty("--e", e.toFixed(4));
    stage.classList.toggle("open", f > 0.5);
  }

  function frame() {
    const diff = target - shown;
    if (Math.abs(diff) < 0.0004) {
      shown = target;
      running = false;
    } else {
      shown += diff * FOLLOW;
    }
    render();
    if (running) requestAnimationFrame(frame);
  }

  function readScroll() {
    if (!animated.matches) return;
    const rect = stage.getBoundingClientRect();
    const range = rect.height - window.innerHeight;
    target = range > 0 ? clamp(-rect.top / range) : 1;
    if (!running) {
      running = true;
      requestAnimationFrame(frame);
    }
  }

  // 스티커를 누르면 카드가 완전히 열릴 때까지 천천히 내려가요
  const DURATION = 3200;
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  const openCard = () => {
    const range = stage.offsetHeight - window.innerHeight;
    const start = window.scrollY;
    const end = stage.getBoundingClientRect().top + start + range * 0.9;
    const t0 = performance.now();

    const step = (now) => {
      const t = clamp((now - t0) / DURATION);
      window.scrollTo(0, start + (end - start) * easeInOut(t));
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  stage.querySelectorAll(".label, .seal").forEach((el) => el.addEventListener("click", openCard));

  window.addEventListener("scroll", readScroll, { passive: true });
  window.addEventListener("resize", readScroll);
  animated.addEventListener("change", readScroll);

  readScroll();
  shown = target;
  render();
})();
