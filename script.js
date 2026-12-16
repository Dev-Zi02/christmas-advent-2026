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
  apply(q || saved || "ko");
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

  // 스티커를 세로 조각 8개로 나눠요 (뜯길 때 휘어지는 책장 효과)
  const seal = stage.querySelector(".seal");
  const face = seal && seal.querySelector(".front");
  if (face) {
    const N = 8;
    const chain = document.createElement("div");
    chain.className = "chain";
    let parent = chain;
    for (let i = 0; i < N; i++) {
      const sl = document.createElement("div");
      sl.className = "sl";
      const f = document.createElement("div");
      f.className = "sl-f";
      const c = face.cloneNode(true);
      c.style.left = -(N - 1 - i) * 100 + "%";
      c.style.width = N * 100 + "%";
      f.appendChild(c);
      const b = document.createElement("div");
      b.className = "sl-b";
      sl.append(f, b);
      parent.appendChild(sl);
      parent = sl;
    }
    seal.replaceChildren(chain);
  }

  const clamp = (v) => Math.min(1, Math.max(0, v));
  const smooth = (t) => t * t * (3 - 2 * t);

  // 스크롤 위치(target)를 따라 화면 값(shown)이 천천히 따라가요
  const FOLLOW = 0.06;
  let target = 0;
  let shown = 0;
  let running = false;

  function render() {
    // 1단계: 봉투 덮개가 열림 / 2단계: 카드가 올라와 화면을 채움
    const s = smooth(clamp(shown / 0.2));
    const f = smooth(clamp((shown - 0.18) / 0.2));
    const e = smooth(clamp((shown - 0.35) / 0.55));

    stage.style.setProperty("--p", shown.toFixed(4));
    stage.style.setProperty("--s", s.toFixed(4));
    stage.style.setProperty("--f", f.toFixed(4));
    stage.style.setProperty("--e", e.toFixed(4));
    stage.classList.toggle("peeled", s > 0.1);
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
  const DURATION = 5000;
  // 누르자마자 바로 움직이기 시작하고, 끝으로 갈수록 부드럽게 느려져요
  const easeInOut = (t) => Math.sin((t * Math.PI) / 2);

  const openCard = () => {
    const range = stage.offsetHeight - window.innerHeight;
    const start = window.scrollY;
    const end = stage.getBoundingClientRect().top + start + range * 0.92;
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

// 아멘: 기기당 하루 한 번, 함께 아멘 한 사람 수를 보여줘요
(() => {
  const blocks = document.querySelectorAll(".amen[data-day]");
  if (!blocks.length) return;
  const URL = "https://yesybhvfqlyepokmojwd.supabase.co/rest/v1/rpc/";
  const KEY = "sb_publishable_i52ffOKR6gfTV6Tjq3ChgA_LDZYgVrW";
  const day = Number(blocks[0].dataset.day);
  const mark = "amen-" + day;
  const text = {
    ko: (n) => (n <= 1 ? "오늘 가장 먼저 아멘 했어요" : `오늘 ${n}명이 함께 아멘 했어요`),
    es: (n) => (n <= 1 ? "Eres la primera persona en decir amén hoy" : `${n} personas han dicho amén hoy`),
    err: { ko: "잠시 후 다시 눌러 주세요", es: "Inténtalo de nuevo en un momento" },
  };

  const call = (fn) =>
    fetch(URL + fn, {
      method: "POST",
      headers: { apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ p_day: day }),
    }).then((r) => {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    });

  const show = (n) =>
    blocks.forEach((b) => {
      const l = b.closest("[data-l]").dataset.l;
      b.querySelector(".amen-btn").setAttribute("aria-pressed", "true");
      b.querySelector(".amen-note").textContent = text[l](n);
    });

  let done = false;
  try { done = localStorage.getItem(mark) === "1"; } catch (e) {}
  if (done) call("christmas_amen_get").then(show).catch(() => show(1));

  blocks.forEach((b) =>
    b.querySelector(".amen-btn").addEventListener("click", () => {
      if (done) return;
      done = true;
      call("christmas_amen_add")
        .then((n) => {
          try { localStorage.setItem(mark, "1"); } catch (e) {}
          show(n);
        })
        .catch(() => {
          done = false;
          blocks.forEach((x) => {
            x.querySelector(".amen-note").textContent = text.err[x.closest("[data-l]").dataset.l];
          });
        });
    })
  );
})();
