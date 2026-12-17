const NAMED_ENTITIES = Object.freeze({
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0",
  ndash: "–", mdash: "—", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”",
  hellip: "…", copy: "©", reg: "®", trade: "™", deg: "°", plusmn: "±",
  times: "×", divide: "÷", micro: "µ", alpha: "α", beta: "β", gamma: "γ",
  delta: "δ", epsilon: "ε", lambda: "λ", mu: "μ", pi: "π", sigma: "σ",
  omega: "ω", euro: "€", pound: "£", yen: "¥", cent: "¢", sect: "§",
  para: "¶", bull: "•", middot: "·", raquo: "»", laquo: "«",
  rarr: "→", larr: "←", harr: "↔", ne: "≠", le: "≤", ge: "≥",
});

export function decodeHtmlEntities(value) {
  if (typeof value !== "string" || !value.includes("&")) return value;
  return value.replace(/&(#(?:x[0-9a-f]{1,8}|[0-9]{1,8})|[a-z][a-z0-9]+);/gi, (match, entity) => {
    if (entity[0] === "#") {
      const hex = entity[1]?.toLowerCase() === "x";
      const codePoint = Number.parseInt(entity.slice(hex ? 2 : 1), hex ? 16 : 10);
      if (!Number.isInteger(codePoint) || codePoint <= 0 || codePoint > 0x10ffff || (codePoint >= 0xd800 && codePoint <= 0xdfff)) return "\ufffd";
      try { return String.fromCodePoint(codePoint); } catch { return "\ufffd"; }
    }
    return NAMED_ENTITIES[entity.toLowerCase()] ?? match;
  });
}
