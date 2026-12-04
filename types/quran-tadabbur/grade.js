const chosen = new Set(Array.isArray(answer) ? answer : answer == null ? [] : [String(answer)]);
const right = new Set(Array.isArray(key.correct) ? key.correct : []);
let tp = 0, fp = 0;
for (const id of chosen) right.has(id) ? tp++ : fp++;
const exact = right.size > 0 && tp === right.size && fp === 0;
const score = exact ? 1 : right.size && view.multiple ? Math.max(0, (tp - fp) / right.size) : 0;
return { score, details: { chosen: [...chosen], exact } };

