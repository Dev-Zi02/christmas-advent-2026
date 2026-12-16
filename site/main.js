document.body.id = "top";
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

// 스크롤 등장: 같은 순간에 보이는 조각은 차례대로
if ("IntersectionObserver" in window) {
  document.documentElement.classList.add("js");
  const io = new IntersectionObserver((entries) => {
    entries.filter((e) => e.isIntersecting).forEach((e, i) => {
      const extra = e.target.classList.contains("late") ? 0.5 : 0;
      e.target.style.setProperty("--d", `${i * 0.35 + extra}s`);
      e.target.classList.add("in");
      io.unobserve(e.target);
    });
  }, { threshold: 0.25, rootMargin: "0px 0px -8% 0px" });
  document.querySelectorAll(".r").forEach((el) => io.observe(el));
}

document.querySelectorAll("[data-hearts]").forEach((section) => {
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

const bar = document.querySelector(".progress");
const canvas = document.getElementById("snow");
const snowy = [document.querySelector(".cover"), document.querySelector(".ending")];
let snowing = true;
function onScroll() {
  bar.style.transform = `scaleX(${scrollY / (document.body.scrollHeight - innerHeight)})`;
  snowing = snowy.some((s) => {
    const r = s.getBoundingClientRect();
    return r.top < innerHeight * 0.6 && r.bottom > innerHeight * 0.4;
  });
  canvas.style.opacity = snowing ? 1 : 0;
}
addEventListener("scroll", onScroll, { passive: true });
onScroll();

// 눈: 표지와 마지막 장면에서만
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
