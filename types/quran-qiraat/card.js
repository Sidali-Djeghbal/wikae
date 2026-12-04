const v = etude.view || {};
const BADAL_DEFAULT = { qasr: "قصر البدل (٢)", tawassut: "توسط البدل (٤)", tul: "طول البدل (٦)", all: "الكل" };
etude.$("#riwayah-badge").textContent = v.riwayah || "ورش عن نافع";
etude.$("#mode-badge").textContent = v.mode === "riwayah_compare" ? "ضبط ومقارنة الروايات" : "تحريرات الأوجه";
const sessionBadge = etude.$("#session-badge");
if (v.sessionLabel && sessionBadge) {
  sessionBadge.textContent = "المسار المختار: " + v.sessionLabel;
  sessionBadge.classList.remove("hidden");
}
etude.$("#verse-ref").textContent = "سورة " + (v.surahNameAr || "") + (v.ayah ? " · آية " + v.ayah : "");
etude.$("#prompt-text").textContent = v.prompt || "";
if (v.multiple) etude.$("#multi-hint").classList.remove("hidden");

// Highlight khilaf words cleanly inside verse text
const verseEl = etude.$("#verse-box");
let rawText = String(v.ayahText || "");
const words = Array.isArray(v.khilafWords) ? v.khilafWords : [];
if (words.length) {
  let cursor = 0;
  const matches = [];
  words.forEach((w) => {
    const idx = rawText.indexOf(w);
    if (idx !== -1) matches.push({ idx, len: w.length, text: w });
  });
  matches.sort((a, b) => a.idx - b.idx);
  matches.forEach((m) => {
    if (m.idx < cursor) return;
    if (m.idx > cursor) verseEl.appendChild(document.createTextNode(rawText.slice(cursor, m.idx)));
    const sp = document.createElement("span");
    sp.className = "khilaf-word";
    sp.textContent = m.text;
    verseEl.appendChild(sp);
    cursor = m.idx + m.len;
  });
  if (cursor < rawText.length) verseEl.appendChild(document.createTextNode(rawText.slice(cursor)));
} else {
  verseEl.textContent = rawText;
}

let activeBadal = v.sessionBadal && ["qasr", "tawassut", "tul"].includes(v.sessionBadal)
  ? v.sessionBadal
  : (v.badalTarget || etude.prefs.badal || "all");
const badalRules = Array.isArray(v.badalRules) ? v.badalRules : [];
if (badalRules.length || v.badalTarget !== "all") {
  etude.$("#badal-bar").classList.remove("hidden");
  const pillsEl = etude.$("#badal-pills");
  const noteEl = etude.$("#badal-note");
  const levels = badalRules.length ? badalRules : ["qasr", "tawassut", "tul", "all"].map((lvl) => ({ level: lvl, label: BADAL_DEFAULT[lvl] }));
  const renderBadal = () => {
    pillsEl.innerHTML = "";
    levels.forEach((item) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "bpill" + (activeBadal === item.level ? " active" : "");
      btn.textContent = item.label || BADAL_DEFAULT[item.level] || item.level;
      btn.addEventListener("click", () => {
        activeBadal = item.level;
        if (etude.mode === "answer") etude.setPref("badal", activeBadal);
        renderBadal();
        renderOptions(etude.result);
      });
      pillsEl.appendChild(btn);
    });
    const matched = levels.find((x) => x.level === activeBadal && x.note);
    if (matched?.note) {
      noteEl.textContent = matched.note;
      noteEl.classList.remove("hidden");
    } else {
      noteEl.classList.add("hidden");
    }
  };
  renderBadal();
}

let chosen = new Set(Array.isArray(etude.answer?.chosen) ? etude.answer.chosen : Array.isArray(etude.answer) ? etude.answer : []);
const listEl = etude.$("#options-list");
const syncReady = () => etude.setReady(chosen.size > 0);

function renderOptions(result) {
  listEl.innerHTML = "";
  const pMap = result?.key?.permissibleMap || {};
  const reasons = result?.key?.reasons || {};
  (v.options || []).forEach((opt) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "wajh-btn";
    const isSel = chosen.has(opt.id);
    if (isSel) btn.classList.add("selected");
    if (!result && activeBadal !== "all" && opt.badal && opt.badal !== "all" && opt.badal !== activeBadal) {
      btn.classList.add("badal-dim");
    }
    if (result) {
      btn.disabled = true;
      if (pMap[opt.id]) btn.classList.add("permissible");
      else if (isSel) btn.classList.add("forbidden-picked");
    }

    const top = document.createElement("div");
    top.className = "wajh-top";
    const lbl = document.createElement("span");
    lbl.textContent = (v.multiple ? (isSel ? "☑ " : "☐ ") : "") + opt.label;
    top.appendChild(lbl);
    if (result) {
      const badge = document.createElement("span");
      badge.className = "wajh-status " + (pMap[opt.id] ? "ok" : "no");
      badge.textContent = pMap[opt.id] ? "وجه جائز" : "وجه ممتنع";
      top.appendChild(badge);
    }
    btn.appendChild(top);

    if (opt.detail) {
      const det = document.createElement("div");
      det.className = "wajh-detail";
      det.textContent = opt.detail;
      btn.appendChild(det);
    }
    if (result && reasons[opt.id]) {
      const rsn = document.createElement("div");
      rsn.className = "wajh-detail";
      rsn.textContent = "التحرير: " + reasons[opt.id];
      btn.appendChild(rsn);
    }

    if (!result) {
      btn.addEventListener("click", () => {
        if (v.multiple) {
          if (chosen.has(opt.id)) chosen.delete(opt.id);
          else chosen.add(opt.id);
          renderOptions(null);
          syncReady();
        } else {
          chosen = new Set([opt.id]);
          renderOptions(null);
          syncReady();
          etude.submit({ chosen: [...chosen], badal: activeBadal });
        }
      });
    }
    listEl.appendChild(btn);
  });
}

renderOptions(null);
syncReady();
etude.getAnswer(() => ({ chosen: [...chosen], badal: activeBadal }));

etude.onResult((res) => {
  const ansList = Array.isArray(res?.answer?.chosen) ? res.answer.chosen : Array.isArray(res?.answer) ? res.answer : null;
  if (ansList) chosen = new Set(ansList);
  renderOptions(res);
  const rev = etude.$("#reveal-box");
  rev.classList.remove("hidden");
  etude.$("#explanation-body").innerHTML = res?.key?.explanation ? etude.md(res.key.explanation) : "";
  const mat = Array.isArray(res?.key?.comparisonMatrix) ? res.key.comparisonMatrix : [];
  if (mat.length) {
    etude.$("#matrix-wrap").classList.remove("hidden");
    const tbody = etude.$("#matrix-body");
    tbody.innerHTML = "";
    mat.forEach((row) => {
      const tr = document.createElement("tr");
      const rowText = ((row.riwayah || "") + " " + (row.tariq || "")).toLowerCase();
      if (v.sessionTariq === "azraq" && rowText.includes("الأزرق")) tr.className = "active-row";
      else if (v.sessionTariq === "asbahani" && rowText.includes("الأصبهاني")) tr.className = "active-row";
      else if (v.sessionTariq === "shatibiyyah" && rowText.includes("الشاطبية")) tr.className = "active-row";
      else if (v.sessionTariq === "tayyibah" && rowText.includes("الطيبة")) tr.className = "active-row";
      [row.riwayah || "", row.tariq || "", row.reading || "", row.note || ""].forEach((cell) => {
        const td = document.createElement("td");
        td.textContent = cell;
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
  }
});

