/**
 * CellTherapyHero — a calm, anatomically-inspired CAR-T illustration.
 * An engineered T cell (left) reaches toward a target cell (right) with
 * Y-shaped chimeric antigen receptors. Pure SVG + CSS, no client JS.
 */
const r = (n: number) => Math.round(n * 100) / 100;
const rad = (d: number) => (d * Math.PI) / 180;

/** Organic closed outline around (cx,cy) with low-frequency wobble. */
function blob(cx: number, cy: number, R: number, harm: [number, number, number][]) {
  const pts: string[] = [];
  const N = 72;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    let k = 1;
    for (const [amp, freq, ph] of harm) k += amp * Math.sin(freq * a + ph);
    pts.push(\`\${r(cx + Math.cos(a) * R * k)},\${r(cy + Math.sin(a) * R * k)}\`);
  }
  return \`M\${pts.join("L")}Z\`;
}

const T = { x: 212, y: 262, R: 112 };
const G = { x: 468, y: 262, R: 86 };

const tOutline = blob(T.x, T.y, T.R, [[0.022, 3, 0.6], [0.012, 5, 1.7], [0.008, 8, 0.2]]);
const gOutline = blob(G.x, G.y, G.R, [[0.05, 2, 0.4], [0.035, 5, 1.1], [0.022, 7, 2.3]]);

// microvilli around the T cell, skipping the receptor face (right side)
const villi = Array.from({ length: 46 }, (_, i) => {
  const deg = (i / 46) * 360;
  const d = ((deg + 180) % 360) - 180;
  if (Math.abs(d) < 40) return null;
  const a = rad(deg);
  const k = 1 + 0.022 * Math.sin(3 * a + 0.6) + 0.012 * Math.sin(5 * a + 1.7);
  const len = 5 + ((i * 7) % 5);
  const x0 = T.x + Math.cos(a) * T.R * k;
  const y0 = T.y + Math.sin(a) * T.R * k;
  return { x0: r(x0), y0: r(y0), x1: r(x0 + Math.cos(a) * len), y1: r(y0 + Math.sin(a) * len) };
}).filter(Boolean) as { x0: number; y0: number; x1: number; y1: number }[];

// CAR receptors + matching antigens, one horizontal bridge per row
const dys = [-54, -36, -18, 0, 18, 36, 54];
const receptors = dys.map((dy, i) => {
  const y = T.y + dy;
  const xT = T.x + Math.sqrt(T.R ** 2 - dy ** 2) - 2;
  const xG = G.x - Math.sqrt(G.R ** 2 - dy ** 2) + 1;
  const bend = (i % 2 ? 1 : -1) * 3;
  const tip = xG - 9;
  return {
    y,
    xT: r(xT),
    xG: r(xG),
    stalk: \`M\${r(xT)},\${r(y)}Q\${r((xT + tip) / 2)},\${r(y + bend)} \${r(tip)},\${r(y)}\`,
    head: \`M\${r(tip - 9)},\${r(y - 6.5)}L\${r(tip)},\${r(y)}L\${r(tip - 9)},\${r(y + 6.5)}\`,
    delay: -i * 0.55,
  };
});

// Background red-cell discs: [x, y, rx, ry, rotate, opacity, blur-class, duration]
const rbc = [
  [60, 90, 34, 30, -20, 0.34, "b1", 19],
  [520, 74, 28, 25, 25, 0.28, "b1", 23],
  [548, 410, 40, 36, 10, 0.22, "b2", 27],
  [96, 430, 30, 27, -35, 0.3, "b1", 21],
  [330, 56, 18, 16, 40, 0.2, "b2", 25],
  [300, 468, 22, 20, -10, 0.2, "b2", 29],
  [578, 232, 16, 14, 0, 0.18, "b2", 22],
] as const;

// Faint DNA strand along the bottom
const helix = (() => {
  const a: string[] = [];
  const b: string[] = [];
  const rungs: string[] = [];
  for (let x = 40; x <= 560; x += 4) {
    const t = (x - 40) / 26;
    const y1 = 474 + Math.sin(t) * 10;
    const y2 = 474 - Math.sin(t) * 10;
    a.push(\`\${x},\${r(y1)}\`);
    b.push(\`\${x},\${r(y2)}\`);
    if ((x - 40) % 20 === 0) rungs.push(\`M\${x},\${r(y1)}L\${x},\${r(y2)}\`);
  }
  return { a: \`M\${a.join("L")}\`, b: \`M\${b.join("L")}\`, rungs: rungs.join("") };
})();

export default function CellTherapyHero({ fa }: { fa: boolean }) {
  return (
    <div
      className="cx"
      role="img"
      aria-label={
        fa
          ? "تصویر یک سلول T مهندسی‌شده (CAR-T) که با گیرنده‌های سطحی به سلول هدف متصل می‌شود"
          : "A CAR-T cell binding a target cell through engineered surface receptors"
      }
    >
      <svg viewBox="0 0 600 520" className="cx-svg" aria-hidden="true" focusable="false">
        <defs>
          <radialGradient id="cx-plasma" cx="50%" cy="48%" r="60%">
            <stop offset="0" stopColor="#14485a" stopOpacity=".55" />
            <stop offset=".6" stopColor="#0d2a3a" stopOpacity=".25" />
            <stop offset="1" stopColor="#07131d" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="cx-tbody" cx="36%" cy="30%" r="82%">
            <stop offset="0" stopColor="#7fe8d0" stopOpacity=".95" />
            <stop offset=".38" stopColor="#2f9f9a" />
            <stop offset=".78" stopColor="#176478" />
            <stop offset="1" stopColor="#0d3a4f" />
          </radialGradient>
          <radialGradient id="cx-tnuc" cx="40%" cy="34%" r="78%">
            <stop offset="0" stopColor="#5f8fd0" />
            <stop offset=".55" stopColor="#2f5a9c" />
            <stop offset="1" stopColor="#1b2f66" />
          </radialGradient>
          <radialGradient id="cx-gbody" cx="62%" cy="34%" r="82%">
            <stop offset="0" stopColor="#e8a6b6" stopOpacity=".95" />
            <stop offset=".45" stopColor="#a8587a" />
            <stop offset="1" stopColor="#4d2147" />
          </radialGradient>
          <radialGradient id="cx-gnuc" cx="45%" cy="38%" r="75%">
            <stop offset="0" stopColor="#7a3f7c" />
            <stop offset="1" stopColor="#2f1636" />
          </radialGradient>
          <radialGradient id="cx-rbc" cx="50%" cy="50%" r="55%">
            <stop offset="0" stopColor="#7a2f46" stopOpacity=".55" />
            <stop offset=".45" stopColor="#c0617a" stopOpacity=".85" />
            <stop offset="1" stopColor="#8a3350" stopOpacity=".9" />
          </radialGradient>
          <radialGradient id="cx-synapse" cx="50%" cy="50%" r="50%">
            <stop offset="0" stopColor="#bffff0" stopOpacity=".8" />
            <stop offset=".4" stopColor="#58e0c2" stopOpacity=".28" />
            <stop offset="1" stopColor="#58e0c2" stopOpacity="0" />
          </radialGradient>
          <filter id="cx-b1" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.2" /></filter>
          <filter id="cx-b2" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="5" /></filter>
          <filter id="cx-rough" x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="4" result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale="4" />
          </filter>
          <filter id="cx-grain" x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="7" result="n" />
            <feColorMatrix in="n" type="matrix" values="0 0 0 0 .8  0 0 0 0 1  0 0 0 0 .95  0 0 0 .9 -.38" result="g" />
            <feComposite in="g" in2="SourceGraphic" operator="in" />
          </filter>
          <filter id="cx-chrom" x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="3" seed="2" result="n" />
            <feColorMatrix in="n" type="matrix" values="0 0 0 0 .75  0 0 0 0 .85  0 0 0 0 1  0 0 0 1.6 -.62" result="g" />
            <feComposite in="g" in2="SourceGraphic" operator="in" />
          </filter>
          <clipPath id="cx-tclip"><path d={tOutline} /></clipPath>
          <clipPath id="cx-gclip"><path d={gOutline} /></clipPath>
          <path id="cx-travel-a" d="M300,252 C335,246 358,252 378,258" />
        </defs>

        <ellipse cx="300" cy="262" rx="320" ry="250" fill="url(#cx-plasma)" />

        {/* Background red cells */}
        {rbc.map(([x, y, rx, ry, rot, op, blur, dur], i) => (
          <g key={i} className="cx-drift" style={{ animationDuration: \`\${dur}s\`, animationDelay: \`\${-i * 3}s\` }}>
            <g filter={\`url(#cx-\${blur})\`} opacity={op} transform={\`translate(\${x} \${y}) rotate(\${rot})\`}>
              <ellipse rx={rx} ry={ry} fill="url(#cx-rbc)" />
              <ellipse rx={rx * 0.42} ry={ry * 0.4} fill="#4a1a2e" opacity=".5" />
            </g>
          </g>
        ))}

        {/* DNA strand */}
        <g className="cx-helix" fill="none" strokeLinecap="round">
          <path d={helix.rungs} stroke="#58e0c2" strokeOpacity=".16" strokeWidth="1" />
          <path d={helix.a} stroke="#58e0c2" strokeOpacity=".32" strokeWidth="1.4" />
          <path d={helix.b} stroke="#7db9ef" strokeOpacity=".26" strokeWidth="1.4" />
        </g>

        {/* Target cell */}
        <g className="cx-target">
          <g className="cx-breathe cx-breathe-b">
            <path d={gOutline} fill="url(#cx-gbody)" />
            <g clipPath="url(#cx-gclip)">
              <rect x={G.x - 100} y={G.y - 100} width="200" height="200" fill="#fff" filter="url(#cx-grain)" opacity=".5" />
              <ellipse cx={G.x + 10} cy={G.y + 4} rx="40" ry="37" fill="url(#cx-gnuc)" />
              <ellipse cx={G.x + 10} cy={G.y + 4} rx="40" ry="37" fill="#fff" filter="url(#cx-chrom)" opacity=".5" />
              <circle cx={G.x + 2} cy={G.y - 2} r="7" fill="#d79ac0" opacity=".85" />
              <circle cx={G.x + 22} cy={G.y + 14} r="4" fill="#d79ac0" opacity=".6" />
              <ellipse cx={G.x - 38} cy={G.y + 40} rx="13" ry="6" transform={\`rotate(24 \${G.x - 38} \${G.y + 40})\`} fill="#e0a56b" opacity=".6" />
              <ellipse cx={G.x + 44} cy={G.y - 44} rx="12" ry="5.5" transform={\`rotate(-30 \${G.x + 44} \${G.y - 44})\`} fill="#e0a56b" opacity=".55" />
              <path d={gOutline} fill="none" stroke="#2a0f2c" strokeOpacity=".5" strokeWidth="22" />
            </g>
            <path d={gOutline} fill="none" stroke="#f4c3d0" strokeOpacity=".7" strokeWidth="1.6" filter="url(#cx-rough)" />
            <path d={gOutline} fill="none" stroke="#fff" strokeOpacity=".12" strokeWidth="5" transform="translate(-2 -2)" />
          </g>
          {receptors.map((q, i) => (
            <g key={i}>
              <circle cx={q.xG + 3} cy={q.y} r="4.2" fill="#f0b6c8" stroke="#fff" strokeOpacity=".7" strokeWidth=".8" className="cx-antigen" style={{ animationDelay: \`\${q.delay}s\` }} />
            </g>
          ))}
        </g>

        {/* Engineered T cell */}
        <g className="cx-tcell">
          <g className="cx-breathe">
            <g stroke="#6fe0c8" strokeOpacity=".55" strokeWidth="4.2" strokeLinecap="round">
              {villi.map((v, i) => (
                <line key={i} x1={v.x0} y1={v.y0} x2={v.x1} y2={v.y1} />
              ))}
            </g>
            <path d={tOutline} fill="url(#cx-tbody)" />
            <g clipPath="url(#cx-tclip)">
              <rect x={T.x - 120} y={T.y - 120} width="240" height="240" fill="#fff" filter="url(#cx-grain)" opacity=".55" />
              <g className="cx-nucleus">
                <ellipse cx={T.x - 8} cy={T.y - 4} rx="64" ry="59" fill="url(#cx-tnuc)" />
                <ellipse cx={T.x - 8} cy={T.y - 4} rx="64" ry="59" fill="#fff" filter="url(#cx-chrom)" opacity=".55" />
                <ellipse cx={T.x - 8} cy={T.y - 4} rx="64" ry="59" fill="none" stroke="#a9c8f5" strokeOpacity=".55" strokeWidth="1.4" />
                <path d={\`M\${T.x - 46},\${T.y - 38} q16,-14 38,-14\`} stroke="#fff" strokeOpacity=".28" strokeWidth="5" strokeLinecap="round" fill="none" />
                <circle cx={T.x - 18} cy={T.y + 2} r="8" fill="#0f1c47" opacity=".6" />
              </g>
              <g className="cx-mito" fill="#e7a56d" stroke="#ffdcb3" strokeOpacity=".7" strokeWidth=".9">
                <ellipse cx={T.x - 66} cy={T.y + 70} rx="17" ry="7" transform={\`rotate(-28 \${T.x - 66} \${T.y + 70})\`} />
                <ellipse cx={T.x + 52} cy={T.y + 62} rx="15" ry="6.5" transform={\`rotate(24 \${T.x + 52} \${T.y + 62})\`} />
                <ellipse cx={T.x + 66} cy={T.y - 62} rx="13" ry="5.5" transform={\`rotate(-34 \${T.x + 66} \${T.y - 62})\`} />
              </g>
              <g fill="#d6fff2" opacity=".7">
                {[[-84, -28], [-76, 28], [-30, 84], [24, -88], [70, 20], [4, 92], [-58, -70]].map(([dx, dy], i) => (
                  <circle key={i} cx={T.x + dx} cy={T.y + dy} r={i % 3 === 0 ? 2.4 : 1.7} />
                ))}
              </g>
              <path d={tOutline} fill="none" stroke="#052a3a" strokeOpacity=".5" strokeWidth="24" />
            </g>
            <path d={tOutline} fill="none" stroke="#b6fbec" strokeOpacity=".85" strokeWidth="1.8" filter="url(#cx-rough)" />
            <path d={\`M\${T.x - 78},\${T.y - 70} A100,100 0 0 1 \${T.x + 8},\${T.y - 104}\`} stroke="#fff" strokeOpacity=".4" strokeWidth="5" strokeLinecap="round" fill="none" />
          </g>
        </g>

        <ellipse className="cx-synapse" cx="352" cy="262" rx="38" ry="78" fill="url(#cx-synapse)" />

        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          {receptors.map((q, i) => (
            <g key={i} className="cx-car" style={{ animationDelay: \`\${q.delay}s\`, transformOrigin: \`\${q.xT}px \${q.y}px\` }}>
              <path d={q.stalk} stroke="#bffff0" strokeOpacity=".9" strokeWidth="2.4" />
              <path d={q.head} stroke="#58e0c2" strokeWidth="2.6" />
              <circle cx={q.xT} cy={q.y} r="2.6" fill="#e9fffa" stroke="none" />
            </g>
          ))}
        </g>

        {[0, 1, 2].map((i) => (
          <circle key={i} r="3.2" fill="#e7fff8" className="cx-granule" style={{ animationDelay: \`\${-i * 1.7}s\` }} />
        ))}

        <g className="cx-spark" fill="#9ff0dc">
          <circle cx="330" cy="140" r="2" /><circle cx="392" cy="396" r="2.4" /><circle cx="118" cy="132" r="1.8" /><circle cx="150" cy="410" r="2.2" />
        </g>
      </svg>

      <div className="cx-label cx-label-t">
        <b>{fa ? "سلول T مهندسی‌شده" : "Engineered T cell"}</b>
        <span>{fa ? "گیرنده CAR · هسته · میتوکندری" : "CAR receptors · nucleus · mitochondria"}</span>
      </div>
      <div className="cx-label cx-label-g">
        <b>{fa ? "سلول هدف" : "Target cell"}</b>
        <span>{fa ? "آنتی‌ژن سطحی" : "Surface antigen"}</span>
      </div>
      <div className="visual-caption">
        {fa ? "سلول‌درمانی در عمل" : "CELL THERAPY, IN MOTION"}
        <b>PCELL / CELL SCIENCE</b>
      </div>
    </div>
  );
}