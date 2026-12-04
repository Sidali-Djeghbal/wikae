const picked = typeof answer === "string" ? answer : String(answer?.chosenId ?? "");
const score = picked && picked === key.correctId ? 1 : 0;
return { score, details: { picked, correctId: key.correctId } };

