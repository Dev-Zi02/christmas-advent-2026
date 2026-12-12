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

  let queued = false;

  function update() {
    queued = false;
    if (!animated.matches) return;

    const rect = stage.getBoundingClientRect();
    const range = rect.height - window.innerHeight;
    const p = range > 0 ? clamp(-rect.top / range) : 1;

    // 1단계: 봉투 덮개가 열림 / 2단계: 카드가 올라와 화면을 채움
    const f = smooth(clamp(p / 0.28));
    const e = smooth(clamp((p - 0.25) / 0.6));

    stage.style.setProperty("--p", p.toFixed(4));
    stage.style.setProperty("--f", f.toFixed(4));
    stage.style.setProperty("--e", e.toFixed(4));
    stage.classList.toggle("open", f > 0.5);
  }

  function queue() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  }

  // 스티커를 누르면 카드가 완전히 열릴 때까지 자동으로 내려가요
  const openCard = () => {
    const range = stage.offsetHeight - window.innerHeight;
    const top = stage.getBoundingClientRect().top + window.scrollY + range * 0.9;
    window.scrollTo({ top, behavior: "smooth" });
  };
  const label = stage.querySelector(".label");
  if (label) label.addEventListener("click", openCard);

  window.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", queue);
  animated.addEventListener("change", queue);
  update();
})();
