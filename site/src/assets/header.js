// The shared header: hides on the way down, returns on the way up, and opens as a menu on small screens.
import { initThemeToggle } from "./theme.js";
import { initLanguageToggle } from "./i18n.js";

export function initHeader() {
  const nav = document.getElementById("nav"), btn = document.getElementById("menu-toggle");
  if (!nav) return;
  let last = Math.max(0, scrollY);
  const onScroll = () => {
    const y = Math.max(0, scrollY);
    nav.classList.toggle("scrolled", y > 8);
    if (y <= 80 || y < last - 2) nav.classList.remove("nav-hidden");
    else if (y > last + 12) nav.classList.add("nav-hidden");
    else return;
    last = y;
  };
  addEventListener("scroll", onScroll, { passive: true });
  nav.addEventListener("focusin", () => nav.classList.remove("nav-hidden"));
  onScroll();
  // The marker sits under the section in view, or the current page.
  const mark = nav.querySelector(".top-mark"), links = [...nav.querySelectorAll(".top-links a")];
  const spots = links.map((a) => ({ a, el: a.hash && a.pathname === location.pathname ? document.querySelector(a.hash) : null }));
  const place = () => {
    const root = document.documentElement, line = innerHeight * 0.4;
    nav.style.setProperty("--read", String(Math.min(1, scrollY / Math.max(1, root.scrollHeight - innerHeight))));
    const here = spots.filter((s) => s.el).findLast((s) => s.el.getBoundingClientRect().top <= line), page = links.find((a) => a.getAttribute("aria-current") === "page");
    const a = here && here.el.getBoundingClientRect().bottom > line ? here.a : page;
    for (const s of spots) if (s.el) s.a === a ? s.a.setAttribute("aria-current", "true") : s.a.removeAttribute("aria-current");
    mark.style.setProperty("--on", a ? "1" : "0");
    if (a) { mark.style.setProperty("--x", `${a.offsetLeft}px`); mark.style.setProperty("--w", `${a.offsetWidth}px`); }
  };
  let queued = 0;
  const soon = () => { queued ||= requestAnimationFrame(() => { queued = 0; place(); }); };
  addEventListener("scroll", soon, { passive: true }); addEventListener("resize", soon); addEventListener("wikae-lang-change", soon);
  document.fonts?.ready.then(place);
  const setMenu = (open) => { nav.classList.toggle("menu-open", open); btn?.setAttribute("aria-expanded", String(open)); };
  btn?.addEventListener("click", () => setMenu(!nav.classList.contains("menu-open")));
  nav.addEventListener("click", (e) => e.target.closest(".top-links a") && setMenu(false));
  addEventListener("click", (e) => !nav.contains(e.target) && setMenu(false));
  addEventListener("keydown", (e) => { if (e.key === "Escape" && nav.classList.contains("menu-open")) { setMenu(false); btn.focus(); } });
  initThemeToggle();
  initLanguageToggle();
}
