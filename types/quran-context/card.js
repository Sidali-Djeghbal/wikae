const v = etude.view || {};
const LABELS = {
  prev_ayah: "الربط بالآية السابقة",
  next_ayah: "الربط بالآية اللاحقة",
  passage_theme: "الموضوع الجامع للمقطع",
  link_before: "وجه الارتباط بما قبلها",
  topic_transition: "سبب الانتقال الموضوعي",
};
etude.$("#mode-badge").textContent = LABELS[v.mode] || "الربط والسياق";
etude.$("#verse-ref").textContent = "سورة " + (v.surahNameAr || "") + " · آية " + (v.ayah || "");
etude.$("#anchor-text").textContent = v.anchorText || "";
etude.$("#prompt-text").textContent = v.prompt || "";

let chosenId = typeof etude.answer === "string" ? etude.answer : null;
const listEl = etude.$("#options-list");
const syncReady = () => etude.setReady(!!chosenId);

function renderOptions(result) {
  listEl.innerHTML = "";
  const correctId = result?.key?.correctId;
  const whys = result?.key?.whys || {};
  (v.options || []).forEach((opt) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "qopt";
    const isSel = chosenId === opt.id;
    if (isSel) btn.classList.add("selected");
    if (result) {
      btn.disabled = true;
      if (opt.id === correctId) btn.classList.add("correct");
      else if (isSel) btn.classList.add("wrong");
    }
    const lbl = document.createElement("div");
    lbl.textContent = opt.text;
    btn.appendChild(lbl);
    if (result && whys[opt.id]) {
      const why = document.createElement("div");
      why.className = "opt-why";
      why.textContent = whys[opt.id];
      btn.appendChild(why);
    }
    if (!result) {
      btn.addEventListener("click", () => {
        chosenId = opt.id;
        renderOptions(null);
        syncReady();
        etude.submit(chosenId);
      });
    }
    listEl.appendChild(btn);
  });
}

renderOptions(null);
syncReady();
etude.getAnswer(() => chosenId);

etude.onResult((res) => {
  if (typeof res?.answer === "string") chosenId = res.answer;
  renderOptions(res);
  const k = res?.key || {};
  if (k.prevText) {
    etude.$("#prev-slot").classList.remove("hidden");
    etude.$("#prev-text").textContent = k.prevText;
  }
  if (k.nextText) {
    etude.$("#next-slot").classList.remove("hidden");
    etude.$("#next-text").textContent = k.nextText;
  }
  etude.$("#reveal-box").classList.remove("hidden");
  if (k.passageTopic) {
    etude.$("#topic-box").classList.remove("hidden");
    etude.$("#topic-text").textContent = k.passageTopic;
  }
  etude.$("#explanation-body").innerHTML = k.connectionExplanation ? etude.md(k.connectionExplanation) : "";
  const linksBar = etude.$("#links-bar");
  linksBar.innerHTML = "";
  const links = Array.isArray(k.tafsirLinks) ? k.tafsirLinks : [];
  if (links.length) {
    linksBar.classList.remove("hidden");
    const lbl = document.createElement("span");
    lbl.className = "qref";
    lbl.textContent = "مراجع التفسير:";
    linksBar.appendChild(lbl);
    links.forEach((l) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "ext-link-btn";
      b.textContent = l.title;
      b.addEventListener("click", () => etude.openUrl(l.url));
      linksBar.appendChild(b);
    });
  }
});

