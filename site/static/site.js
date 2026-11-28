// Menu, filters and full-screen photo viewer.
(() => {
  // mobile menu
  const btn = document.querySelector(".menu");
  const nav = document.getElementById("nav-links");
  if (btn && nav) btn.addEventListener("click", () => {
    const open = btn.getAttribute("aria-expanded") !== "true";
    btn.setAttribute("aria-expanded", String(open));
    document.body.classList.toggle("menu-open", open);
  });

  // nav gets a solid background once you scroll past the hero
  const header = document.querySelector(".nav");
  const onScroll = () => header && header.classList.toggle("scrolled", scrollY > 40);
  addEventListener("scroll", onScroll, { passive: true }); onScroll();

  // list filters (Research, Writing)
  const list = document.querySelector("[data-filterable]");
  document.querySelectorAll(".filter").forEach((b) => b.addEventListener("click", () => {
    document.querySelectorAll(".filter").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    const k = b.dataset.filter;
    list.querySelectorAll("[data-kind]").forEach((li) => { li.hidden = Boolean(k) && li.dataset.kind !== k; });
  }));

  // photo viewer: gallery links, the home photo strip, and photos inside pages
  const box = document.getElementById("lightbox");
  if (!box) return;
  const img = box.querySelector("img"), count = box.querySelector(".lb-count");
  let group = [], idx = 0, opener = null;
  function show(i) {
    idx = (i + group.length) % group.length;
    img.src = group[idx];
    count.textContent = group.length > 1 ? `${idx + 1} / ${group.length}` : "";
  }
  function open(urls, i, from) {
    group = urls; opener = from; box.hidden = false; document.body.classList.add("lb-open");
    show(i); box.querySelector(".lb-close").focus();
  }
  function close() { box.hidden = true; document.body.classList.remove("lb-open"); img.src = ""; opener && opener.focus(); }
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[data-zoom-group]");
    if (a) {
      e.preventDefault();
      const links = [...document.querySelectorAll(`a[data-zoom-group="${a.dataset.zoomGroup}"]`)];
      open(links.map((l) => l.href), links.indexOf(a), a);
      return;
    }
    const pic = e.target.closest("img[data-zoom]");
    if (pic) {
      const pics = [...document.querySelectorAll("img[data-zoom]")];
      open(pics.map((p) => p.src), pics.indexOf(pic), pic);
    }
  });
  box.querySelector(".lb-close").addEventListener("click", close);
  box.querySelector(".lb-prev").addEventListener("click", () => show(idx - 1));
  box.querySelector(".lb-next").addEventListener("click", () => show(idx + 1));
  box.addEventListener("click", (e) => { if (e.target === box) close(); });
  document.addEventListener("keydown", (e) => {
    if (box.hidden) return;
    if (e.key === "Escape") close();
    if (e.key === "ArrowRight") show(idx + 1);
    if (e.key === "ArrowLeft") show(idx - 1);
  });
  // swipe on phones
  let x0 = null;
  box.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  box.addEventListener("touchend", (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 40) show(idx + (dx < 0 ? 1 : -1));
    x0 = null;
  });
})();
