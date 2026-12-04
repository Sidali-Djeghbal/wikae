if (view.mode === "order") {
  const right = Array.isArray(key.orderIds) ? key.orderIds : [];
  const seq = Array.isArray(answer) ? answer : [];
  if (!right.length) return { score: 0 };
  const exact = seq.length === right.length && right.every((id, i) => seq[i] === id);
  if (exact) return { score: 1, details: { exact: true, seq } };
  const rank = new Map(right.map((id, i) => [id, i]));
  const mapped = seq.map((id) => rank.get(id)).filter((n) => n !== undefined);
  const lis = mapped.length ? std.lis(mapped) : 0;
  return { score: Math.max(0, Math.min(0.9, lis / right.length)), details: { exact: false, lis, seq } };
}
const picked = typeof answer === "string" ? answer : String(answer?.chosenId ?? "");
const score = picked && picked === key.correctId ? 1 : 0;
return { score, details: { picked, correctId: key.correctId } };

