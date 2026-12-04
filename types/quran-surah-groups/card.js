const v = etude.view || {};
etude.$("#group-badge").textContent = v.groupName || "مجموعات السور";
etude.$("#mode-pill").textContent = v.mode === "order" ? "ترتيب المصحف" : "تصنيف وترابط";
etude.$("#prompt-text").textContent = v.prompt || "";

let chosenId = typeof etude.answer === "string" ? etude.answer : null;
let orderIds = Array.isArray(etude.answer) ? etude.answer : (v.surahs || []).map((s) => s.id);

if (v.mode === "order") {
  etude.$("#surah-preview").classList.add("hidden");
  etude.$("#options-list").classList.add("hidden");
  etude.$("#order-list").classList.remove("hidden");
  const byId = Object.fromEntries((v.surahs || []).map((s) => [s.id, s]));
  const renderOrder = (result) => {
    const container = etude.$("#order-list");
    container.innerHTML = "";
    const right = result?.key?.orderIds || [];
    orderIds.forEach((id, i) => {
      const row = document.createElement("div");
      row.className = "order-row";
      if (result) row.classList.add(right[i] === id ? "ok" : "bad");
      const idx = document.createElement("span");
      idx.className = "order-idx";
      idx.textContent = String(i + 1);
      const name = document.createElement("span");
      name.className = "order-name";
      name.textContent = "سورة " + (byId[id]?.name || id);
      row.append(idx, name);
      if (!result) {
        const up = document.createElement("button");
        up.type = "button";
        up.className = "mv-btn";
        up.textContent = "↑";
        up.disabled = i === 0;
        up.addEventListener("click", () => {
          [orderIds[i - 1], orderIds[i]] = [orderIds[i], orderIds[i - 1]];
          renderOrder(null);
        });
        const down = document.createElement("button");
        down.type = "button";
        down.className = "mv-btn";
        down.textContent = "↓";
        down.disabled = i === orderIds.length - 1;
        down.addEventListener("click", () => {
          [orderIds[i + 1], orderIds[i]] = [orderIds[i], orderIds[i + 1]];
          renderOrder(null);
        });
        row.append(up, down);
      }
      container.appendChild(row);
    });
  };
  renderOrder(null);
  etude.setReady(orderIds.length > 0);
  etude.getAnswer(() => [...orderIds]);
  etude.onResult((res) => {
    if (Array.isArray(res?.answer)) orderIds = res.answer;
    renderOrder(res);
  });
} else {
  const previewEl = etude.$("#surah-preview");
  (v.surahs || []).forEach((s) => {
    const chip = document.createElement("span");
    chip.className = "schip";
    chip.textContent = s;
    previewEl.appendChild(chip);
  });
  const listEl = etude.$("#options-list");
  const syncReady = () => etude.setReady(!!chosenId);
  const renderOpts = (result) => {
    listEl.innerHTML = "";
    const rightId = result?.key?.correctId;
    const whys = result?.key?.whys || {};
    (v.options || []).forEach((opt) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "qopt";
      const isSel = chosenId === opt.id;
      if (isSel) btn.classList.add("selected");
      if (result) {
        btn.disabled = true;
        if (opt.id === rightId) btn.classList.add("correct");
        else if (isSel) btn.classList.add("wrong");
      }
      btn.appendChild(Object.assign(document.createElement("div"), { textContent: opt.text }));
      if (result && whys[opt.id]) {
        btn.appendChild(Object.assign(document.createElement("div"), { className: "opt-why", textContent: whys[opt.id] }));
      }
      if (!result) {
        btn.addEventListener("click", () => {
          chosenId = opt.id;
          renderOpts(null);
          syncReady();
          etude.submit(chosenId);
        });
      }
      listEl.appendChild(btn);
    });
  };
  renderOpts(null);
  syncReady();
  etude.getAnswer(() => chosenId);
  etude.onResult((res) => {
    if (typeof res?.answer === "string") chosenId = res.answer;
    renderOpts(res);
  });
}

etude.onResult((res) => {
  const k = res?.key || {};
  etude.$("#reveal-box").classList.remove("hidden");
  if (Array.isArray(k.orderedNames) && k.orderedNames.length) {
    etude.$("#ordered-strip").classList.remove("hidden");
    etude.$("#ordered-strip").textContent = "الترتيب المصحفي: " + k.orderedNames.join(" ← ");
  }
  etude.$("#theme-body").innerHTML = k.themeNote ? etude.md(k.themeNote) : "";
});

