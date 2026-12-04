const v = etude.view || {};
const MODE_LABELS = {
  tafsir: "التفسير الصحيح للآية",
  sabab_nuzul: "أسباب النزول",
  tadabbur_reflection: "تأمل وتدبر",
};
etude.$("#mode-badge").textContent = MODE_LABELS[v.mode] || "التفسير والتدبر";
etude.$("#verse-ref").textContent = "سورة " + (v.surahNameAr || "") + (v.ayah ? " · آية " + v.ayah : "");
etude.$("#prompt-text").textContent = v.prompt || "";

const verseEl = etude.$("#verse-box");
const text = String(v.ayahText || "");
const focus = String(v.focusPhrase || "").trim();
if (focus && text.includes(focus)) {
  const idx = text.indexOf(focus);
  verseEl.append(
    document.createTextNode(text.slice(0, idx)),
    Object.assign(document.createElement("span"), { className: "focus-span", textContent: focus }),
    document.createTextNode(text.slice(idx + focus.length)),
  );
} else {
  verseEl.textContent = text;
}

let chosen = new Set(Array.isArray(etude.answer) ? etude.answer : etude.answer ? [etude.answer] : []);
const listEl = etude.$("#options-list");

function syncReady() {
  etude.setReady(chosen.size > 0);
}

function renderOptions(result) {
  listEl.innerHTML = "";
  const rightSet = new Set(result?.key?.correct || []);
  const whys = result?.key?.whys || {};
  (v.options || []).forEach((opt, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "qopt";
    const isSel = chosen.has(opt.id);
    if (isSel) btn.classList.add("selected");
    if (result) {
      btn.disabled = true;
      if (rightSet.has(opt.id)) btn.classList.add("correct");
      else if (isSel) btn.classList.add("wrong");
    }
    const top = document.createElement("div");
    top.className = "opt-top";
    const num = document.createElement("span");
    num.className = "opt-num";
    num.textContent = String(idx + 1);
    const label = document.createElement("span");
    label.textContent = opt.text;
    top.append(num, label);
    btn.appendChild(top);

    if (result && whys[opt.id]) {
      const why = document.createElement("div");
      why.className = "opt-why";
      why.textContent = whys[opt.id];
      btn.appendChild(why);
    }
    if (!result) {
      btn.addEventListener("click", () => {
        if (v.multiple) {
          if (chosen.has(opt.id)) chosen.delete(opt.id);
          else chosen.add(opt.id);
        } else {
          chosen = new Set([opt.id]);
        }
        renderOptions(null);
        syncReady();
        if (!v.multiple) etude.submit([...chosen]);
      });
    }
    listEl.appendChild(btn);
  });
}

renderOptions(null);
syncReady();

etude.getAnswer(() => [...chosen]);

etude.onResult((res) => {
  if (Array.isArray(res?.answer)) chosen = new Set(res.answer);
  renderOptions(res);
  const k = res?.key || {};
  const rev = etude.$("#reveal-box");
  rev.classList.remove("hidden");
  etude.$("#source-title").textContent = k.sourceBook ? "المرجع: " + k.sourceBook : "البيان التفسيري";
  etude.$("#explanation-body").innerHTML = k.explanation ? etude.md(k.explanation) : "";
  if (k.tadabburPoint) {
    etude.$("#tadabbur-box").classList.remove("hidden");
    etude.$("#tadabbur-text").textContent = k.tadabburPoint;
  }
  const linksBar = etude.$("#links-bar");
  linksBar.innerHTML = "";
  const links = Array.isArray(k.tafsirLinks) ? k.tafsirLinks : [];
  if (links.length) {
    linksBar.classList.remove("hidden");
    const lbl = document.createElement("span");
    lbl.className = "qref";
    lbl.textContent = "كتب التفسير:";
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

document.addEventListener("keydown", (e) => {
  if (etude.mode !== "answer") return;
  const n = Number(e.key);
  const opts = v.options || [];
  if (n >= 1 && n <= opts.length) {
    const id = opts[n - 1].id;
    if (v.multiple) {
      if (chosen.has(id)) chosen.delete(id);
      else chosen.add(id);
      renderOptions(null);
      syncReady();
    } else {
      chosen = new Set([id]);
      renderOptions(null);
      syncReady();
      etude.submit([...chosen]);
    }
  }
});

