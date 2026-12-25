// 입구: 스크롤(또는 문 클릭)에 맞춰 문이 열리고 빛 속으로 빨려 들어가요
(() => {
  const portal = document.getElementById("portal");
  if (!portal) return;
  const pin = portal.querySelector(".pin");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const ease = (t) => t * t * (3 - 2 * t);

  const zoom = portal.querySelector(".zoom");
  const leaf = portal.querySelector(".leaf");
  const frame = portal.querySelector(".frame");
  const veil = portal.querySelector(".veil");
  const stars = portal.querySelector(".stars");
  const fade = [portal.querySelector(".portal-lang"), portal.querySelector(".door-cap")];
  let zMax = 12;
  let ticking = false;

  // 문이 화면 대각선을 덮을 만큼만 키워요 (너무 크게 키우면 버벅이고 흐려져요)
  function measure() {
    zMax = Math.max(4, (Math.hypot(innerWidth, innerHeight) / frame.offsetWidth) * 1.6);
  }

  function draw() {
    ticking = false;
    const range = portal.offsetHeight - pin.offsetHeight;
    const p = range > 0 ? clamp(-portal.getBoundingClientRect().top / range) : 0;
    const o = ease(clamp(p / 0.3));
    const zt = clamp((p - 0.1) / 0.45);
    const z = Math.exp(Math.log(zMax) * zt * zt);
    const f = ease(clamp((p - 0.6) / 0.38));
    zoom.style.transform = `scale(${z.toFixed(3)}) translateZ(0)`;
    leaf.style.transform = `rotateY(${(-104 * o).toFixed(2)}deg)`;
    veil.style.transform = `scale(${f.toFixed(3)})`;
    
    const a = Math.max(0, 1 - o * 3).toFixed(3);
    fade.forEach((el) => { el.style.opacity = a; });
  }
  const render = () => {
    if (!ticking) { ticking = true; requestAnimationFrame(draw); }
  };
  if (!reduced) {
    addEventListener("scroll", render, { passive: true });
    addEventListener("resize", () => { measure(); render(); });
    measure();
    draw();
  }

  const go = () => {
    const comic = document.querySelector(".comic");
    const end = comic.offsetTop;
    const start = scrollY;
    if (reduced || start >= end) { scrollTo(0, comic.offsetTop); return; }
    const t0 = performance.now();
    const D = 3400;
    const step = (now) => {
      const t = clamp((now - t0) / D);
      scrollTo(0, start + (end - start) * (0.5 - Math.cos(Math.PI * t) / 2));
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  portal.querySelector(".door-btn").addEventListener("click", go);
})();

(() => {
  const comic = document.querySelector(".comic");
  if (!comic) return;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // 하나님의 사랑: 하트가 하나님에게서 하나씩 나와, 그림 속 원래 자리로 내려앉아요
  comic.querySelectorAll("[data-gift]").forEach((box) => {
    // [중심 x, 중심 y, 너비] (그림 크기 284×489 기준 %)
    const homes = [[47.4, 35.7, 14.8], [64.3, 36.0, 14.1], [71.7, 43.4, 12.7], [49.8, 44.2, 13.4], [62.3, 51.3, 11.6], [32.6, 51.2, 12.7]];
    homes.forEach(([x, y, w], i) => {
      const h = document.createElement("img");
      h.className = "gh";
      h.src = `comic/img/gift-heart-${i + 1}.webp`;
      h.alt = "";
      h.setAttribute("aria-hidden", "true");
      h.style.cssText = `--i:${i};--ex:${x}%;--ey:${y}%;--sx:${51 + (i % 2 ? 3 : -3)}%;--sy:30%;width:${w}%;`;
      box.append(h);
    });
  });

  // 한 문장(또는 그림+문장)을 한 세트로 묶어요: 스크롤할 때마다 한 세트씩 화면을 채워요
  comic.querySelectorAll("section").forEach((sec) => {
    const all = sec.matches(".cover, .tight, .finale");
    const kids = [...sec.children].filter((el) => !el.classList.contains("heart"));
    let cur = null;
    kids.forEach((el) => {
      if (!cur) {
        cur = document.createElement("div");
        cur.className = "set";
        sec.insertBefore(cur, el);
      }
      cur.append(el);
      if (!all && !el.classList.contains("pull")) cur = null;
    });
  });
  // 스크롤(휠·터치·키보드)을 한 번 감지하면 다음 세트가 정중앙에 오도록 슉 내려가요
  const sets = [...comic.querySelectorAll(".set")];
  const last = sets[sets.length - 1];
  // 마지막 칸은 그림과 버튼이 화면 정중앙에 오도록 더 아래까지 내려가서 멈춰요
  const lastExtra = () => {
    const img = last.querySelector("img"), btn = last.querySelector(".again");
    const r = last.getBoundingClientRect();
    const base = r.top + scrollY + r.height / 2 - innerHeight / 2;
    if (!img || !btn) return 0;
    const mid = r.top + scrollY + (img.offsetTop + btn.offsetTop + btn.offsetHeight) / 2;
    const max = document.documentElement.scrollHeight - innerHeight;
    return Math.max(0, Math.min(mid - innerHeight / 2, max) - base);
  };
  const active = () => {
    const r = comic.getBoundingClientRect();
    return r.top <= 2 && r.bottom >= innerHeight - lastExtra() - 2;
  };
  const centerY = (el) => {
    const r = el.getBoundingClientRect();
    return r.top + scrollY + r.height / 2 - innerHeight / 2 + (el === last ? lastExtra() : 0);
  };
  const nearest = () => {
    let k = 0, best = Infinity;
    sets.forEach((el, i) => {
      const d = Math.abs(centerY(el) - scrollY);
      if (d < best) { best = d; k = i; }
    });
    return k;
  };
  let busy = false, lastInput = 0;
  const ease = (t) => 1 - Math.pow(1 - t, 4);   // 빠르게 출발해서 스윽 감속하며 멈춰요
  const goTo = (i) => {
    busy = true;
    const from = scrollY, to = centerY(sets[i]);
    const D = reduced ? 1 : 900;
    const t0 = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - t0) / D);
      scrollTo(0, from + (to - from) * ease(t));
      if (t < 1) requestAnimationFrame(step);
      else { scrollTo(0, to); busy = false; lastInput = performance.now(); }
    };
    requestAnimationFrame(step);
  };
  // 움직일 수 있으면 true (막아야 하는 입력)
  const move = (dir) => {
    if (!dir || !active()) return false;
    if (busy) return true;
    const i = nearest() + dir;
    if (i < 0 || i >= sets.length) return false;   // 처음 위/끝 아래는 평소처럼 스크롤
    goTo(i);
    return true;
  };
  addEventListener("wheel", (e) => {
    if (e.ctrlKey) return;
    const now = performance.now();
    const quiet = now - lastInput > 220;          // 트랙패드 관성 스크롤은 무시
    lastInput = now;
    const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
    const dir = Math.sign(dy);
    if (busy) { e.preventDefault(); return; }
    if (!dir || !active()) return;
    const i = nearest() + dir;
    if (i < 0 || i >= sets.length) return;        // 처음 위/끝 아래는 평소처럼 스크롤
    e.preventDefault();                            // 아주 작은 움직임도 화면을 밀지 못하게 막아요
    if (quiet && Math.abs(dy) >= 2) goTo(i);
  }, { passive: false });
  // 어떤 이유로든 중간에 멈추면(스크롤바, 터치 관성 등) 가장 가까운 세트의 정중앙으로 맞춰요
  let settleT = 0, touching = false;
  const settle = () => {
    if (busy || touching || !active()) return;
    const i = nearest();
    const diff = centerY(sets[i]) - scrollY;
    if (sets[i] === last && diff < 0) return;   // 마지막 칸 아래(크레딧)로는 자유롭게
    if (Math.abs(diff) > 1.5) goTo(i);
  };
  addEventListener("scroll", () => { clearTimeout(settleT); settleT = setTimeout(settle, 140); }, { passive: true });
  addEventListener("resize", () => { clearTimeout(settleT); settleT = setTimeout(settle, 200); });
  let ty = null, used = false;
  addEventListener("touchstart", (e) => { ty = e.touches[0].clientY; used = false; touching = true; }, { passive: true });
  addEventListener("touchmove", (e) => {
    if (busy) { e.preventDefault(); return; }
    if (ty === null || !active()) return;
    const d = ty - e.touches[0].clientY;
    const dir = d > 0 ? 1 : -1;
    const i = nearest() + dir;
    if (i < 0 || i >= sets.length) return;
    e.preventDefault();
    if (!used && Math.abs(d) > 30) { used = true; move(dir); }   // 한 번 밀 때 한 칸만
  }, { passive: false });
  const tend = () => { ty = null; touching = false; clearTimeout(settleT); settleT = setTimeout(settle, 140); };
  addEventListener("touchend", tend, { passive: true });
  addEventListener("touchcancel", tend, { passive: true });
  addEventListener("keydown", (e) => {
    if (e.repeat) return;
    const k = { ArrowDown: 1, PageDown: 1, " ": 1, ArrowUp: -1, PageUp: -1 }[e.key];
    if (k && !e.shiftKey && !/INPUT|TEXTAREA|BUTTON/.test(e.target.tagName) && move(k)) e.preventDefault();
  });

  // 공유하기
  const share = document.getElementById("share");
  const toast = document.getElementById("toast");
  if (share) share.addEventListener("click", async () => {
    const url = location.origin + location.pathname;
    const es = document.documentElement.lang === "es";
    const title = es ? "Hay una buena noticia para ti" : "당신을 위한 좋은 소식";
    try {
      if (navigator.share) { await navigator.share({ title, url }); return; }
      await navigator.clipboard.writeText(url);
    } catch (e) {
      if (e && e.name === "AbortError") return;
      try {
        const ta = document.createElement("textarea");
        ta.value = url; document.body.append(ta); ta.select();
        document.execCommand("copy"); ta.remove();
      } catch (_) { return; }
    }
    toast.classList.add("show");
    setTimeout(() => toast.classList.remove("show"), 2200);
  });

  // 스크롤 등장: 같은 순간에 보이는 조각은 차례대로
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.filter((e) => e.isIntersecting).forEach((e, i) => {
        const extra = e.target.classList.contains("late") ? 0.5 : 0;
        e.target.style.setProperty("--d", `${i * 0.35 + extra}s`);
        e.target.classList.add("in");
        io.unobserve(e.target);
      });
    }, { threshold: 0.25, rootMargin: "0px 0px -8% 0px" });
    comic.querySelectorAll(".r").forEach((el) => io.observe(el));
  } else {
    comic.querySelectorAll(".r").forEach((el) => el.classList.add("in"));
  }

  comic.querySelectorAll("[data-hearts]").forEach((section) => {
    for (let i = 0; i < 12; i++) {
      const h = document.createElement("span");
      h.className = "heart";
      h.textContent = "♥";
      h.setAttribute("aria-hidden", "true");
      h.style.left = `${Math.random() * 92}%`;
      h.style.fontSize = `${12 + Math.random() * 18}px`;
      h.style.animationDuration = `${5 + Math.random() * 5}s`;
      h.style.animationDelay = `${Math.random() * 6}s`;
      section.append(h);
    }
  });

  // 눈: 표지와 마지막 밤 장면에서만
  const canvas = document.getElementById("snow");
  const snowy = [...comic.querySelectorAll(".cover, .ending")];
  let snowing = false;
  const onScroll = () => {
    snowing = snowy.some((s) => {
      const r = s.getBoundingClientRect();
      return r.top < innerHeight * 0.6 && r.bottom > innerHeight * 0.4;
    });
    canvas.style.opacity = snowing ? 1 : 0;
  };
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  if (!reduced) {
    const ctx = canvas.getContext("2d");
    const flakes = Array.from({ length: 60 }, () => ({
      x: Math.random(), y: Math.random(), r: 1 + Math.random() * 2, v: 0.0006 + Math.random() * 0.0012,
    }));
    (function draw(t) {
      if (snowing) {
        if (canvas.width !== innerWidth || canvas.height !== innerHeight) {
          canvas.width = innerWidth;
          canvas.height = innerHeight;
        }
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = "rgba(255,255,255,.75)";
        for (const f of flakes) {
          f.y = (f.y + f.v) % 1;
          ctx.beginPath();
          ctx.arc(f.x * canvas.width + Math.sin(t / 900 + f.r * 5) * 8, f.y * canvas.height, f.r, 0, 7);
          ctx.fill();
        }
      }
      requestAnimationFrame(draw);
    })(0);
  }
})();
