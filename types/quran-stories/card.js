const v = etude.view || {};
etude.$("#prophet-badge").textContent = "قصص الأنبياء: " + (v.prophetAr || "");
etude.$("#surah-pill").textContent = v.surah ? "سورة " + v.surah : v.mode === "frequency" ? "التكرار والمواضع" : "مقارنة السور";
const tierEl = etude.$("#tier-pill");
if (v.adaptiveTier && v.adaptiveTier.label) {
  tierEl.textContent = v.adaptiveTier.label;
  tierEl.className = "tier-pill tier-" + (v.adaptiveTier.code || "initial");
  tierEl.classList.remove("hidden");
}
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
  etude.$("#reveal-box").classList.remove("hidden");
  if (k.totalMentions) {
    etude.$("#mentions-box").classList.remove("hidden");
    etude.$("#mentions-text").textContent = k.totalMentions;
  }
  etude.$("#summary-body").innerHTML = k.summary ? etude.md(k.summary) : "";
  const cmps = Array.isArray(k.surahComparisons) ? k.surahComparisons : [];
  if (cmps.length) {
    etude.$("#cmp-wrap").classList.remove("hidden");
    const grid = etude.$("#cmp-grid");
    grid.innerHTML = "";
    cmps.forEach((c) => {
      const card = document.createElement("div");
      card.className = "cmp-item" + (v.surah && String(c.surah || "").includes(v.surah) ? " active" : "");
      const s = document.createElement("div");
      s.className = "cmp-surah";
      s.textContent = c.surah || "";
      const a = document.createElement("div");
      a.className = "cmp-angle";
      a.textContent = c.angle || "";
      card.append(s, a);
      grid.appendChild(card);
    });
  }
});

