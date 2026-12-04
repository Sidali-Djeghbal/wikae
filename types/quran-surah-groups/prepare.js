const mode = fields.mode === "order" ? "order" : "classify";
const rawSurahs = Array.isArray(fields.surahs) ? fields.surahs.map((s) => String(s || "").trim()).filter(Boolean) : [];
const orderedNodes = rawSurahs.map((name, i) => ({ id: "g" + i, name }));
const shuffledSurahs = rng.shuffle(orderedNodes.map((n) => ({ ...n })));

const rawOpts = Array.isArray(fields.options) ? fields.options : [];
const opts = rng.shuffle(
  rawOpts
    .map((o, i) => typeof o === "string"
      ? { id: "o" + i, text: o, correct: i === 0, why: "" }
      : { id: String(o?.id || "o" + i), text: String(o?.text || ""), correct: !!o?.correct, why: String(o?.why || "") })
    .filter((o) => o.text),
);
const correctId = opts.find((o) => o.correct)?.id || opts[0]?.id || "";

return {
  view: {
    mode,
    groupName: String(fields.groupName || "مجموعة سور"),
    prompt: String(fields.prompt || (mode === "order" ? "رتّب سور هذه المجموعة حسب ترتيبها في المصحف الشريف:" : "اختر الإجابة الصحيحة عن هذه المجموعة:")),
    surahs: mode === "order" ? shuffledSurahs : rawSurahs,
    options: mode === "classify" ? opts.map(({ id, text }) => ({ id, text })) : [],
  },
  key: {
    correctId,
    whys: Object.fromEntries(opts.filter((o) => o.why).map((o) => [o.id, o.why])),
    orderIds: orderedNodes.map((n) => n.id),
    orderedNames: rawSurahs,
    themeNote: String(fields.themeNote || ""),
  },
};

