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
