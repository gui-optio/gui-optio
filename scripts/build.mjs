// Gera as artes do README (assets/*.svg) no mesmo visual do portfólio.
// Os textos viram <path>, então o SVG não depende de fonte instalada.
// Uso: cd scripts && npm install && node build.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import opentype from "opentype.js";
import * as si from "simple-icons";

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const sans = opentype.parse(readFileSync(here("./fonts/Geist-SemiBold.ttf")).buffer);
const mono = opentype.parse(readFileSync(here("./fonts/GeistMono-Regular.ttf")).buffer);

const C = {
  bg: "#07070a",
  surface: "#0e0e13",
  fg: "#ededf2",
  muted: "#8b8b99",
  faint: "#55555f",
  accent: "#8b7bff",
  accent2: "#22d3ee",
  line: "rgba(255,255,255,0.08)",
  lineStrong: "rgba(255,255,255,0.16)",
};

/** Comandos do opentype -> atributo d (o toPathData dele gera NaN em alguns números). */
function pathData(path) {
  const n = (v) => +v.toFixed(2);
  return path.commands
    .map((c) =>
      c.type === "Z" ? "Z"
      : c.type === "Q" ? `Q${n(c.x1)} ${n(c.y1)} ${n(c.x)} ${n(c.y)}`
      : c.type === "C" ? `C${n(c.x1)} ${n(c.y1)} ${n(c.x2)} ${n(c.y2)} ${n(c.x)} ${n(c.y)}`
      : `${c.type}${n(c.x)} ${n(c.y)}`,
    )
    .join("");
}

/** Texto -> path. tracking em em (ex.: -0.045). anchor: start | middle | end. */
function text(font, str, x, y, size, { tracking = 0, anchor = "start" } = {}) {
  const scale = size / font.unitsPerEm;
  const glyphs = font.stringToGlyphs(str);
  const advances = glyphs.map((g, i) => {
    const kern = i < glyphs.length - 1 ? font.getKerningValue(g, glyphs[i + 1]) || 0 : 0;
    return (g.advanceWidth + kern) * scale + tracking * size;
  });
  const width = advances.reduce((a, b) => a + b, 0) - tracking * size;
  let cx = anchor === "middle" ? x - width / 2 : anchor === "end" ? x - width : x;
  let d = "";
  glyphs.forEach((g, i) => {
    d += pathData(g.getPath(cx, y, size));
    cx += advances[i];
  });
  return { d, width };
}

/** Estrelas determinísticas (mesma semente = mesma capa). */
function stars(w, h, n, seed = 7) {
  let s = seed;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  let out = "";
  for (let i = 0; i < n; i++) {
    const x = (rand() * w).toFixed(1);
    const y = (rand() * h).toFixed(1);
    const r = (rand() < 0.85 ? 0.6 + rand() * 0.5 : 1.1 + rand() * 0.5).toFixed(2);
    const twinkle = rand() < 0.35;
    const dur = (3 + rand() * 5).toFixed(1);
    const delay = (rand() * 6).toFixed(1);
    out += twinkle
      ? `<circle class="tw" cx="${x}" cy="${y}" r="${r}" style="animation-duration:${dur}s;animation-delay:-${delay}s"/>`
      : `<circle cx="${x}" cy="${y}" r="${r}" opacity="${(0.12 + rand() * 0.3).toFixed(2)}"/>`;
  }
  return out;
}

const motionCss = `
  .tw { animation: twinkle 5s ease-in-out infinite; }
  @keyframes twinkle { 0%,100% { opacity:.12 } 50% { opacity:.85 } }
  .breathe { transform-box: fill-box; transform-origin: center; animation: breathe 6s ease-in-out infinite; }
  @keyframes breathe { 0%,100% { transform: scale(.8); opacity:.85 } 50% { transform: scale(1.14); opacity:1 } }
  .rise { animation: rise 1.2s cubic-bezier(.22,1,.36,1) both; }
  @keyframes rise { from { opacity:0; transform: translateY(14px) } to { opacity:1; transform:none } }
  @media (prefers-reduced-motion: reduce) { * { animation: none !important; } }`;

/** O "sol distante": ponto branco com flares em cruz e halo violeta/ciano. */
function star(cx, cy, { halo = 220, flare = 280, spike = 60, core = 4 } = {}) {
  return `
  <g transform="translate(${cx} ${cy})">
    <circle r="${halo}" fill="url(#starHalo)"/>
    <g class="breathe">
      <ellipse rx="${flare / 2}" ry="1.4" fill="url(#flareH)"/>
      <ellipse rx="0.8" ry="${spike / 2}" fill="url(#flareV)"/>
      <circle r="${core * 9}" fill="url(#coreGlowOuter)"/>
      <circle r="${core * 3}" fill="url(#coreGlow)"/>
      <circle r="${core}" fill="#fff"/>
    </g>
  </g>`;
}

const starDefs = `
    <radialGradient id="starHalo">
      <stop offset="0" stop-color="${C.accent}" stop-opacity=".16"/>
      <stop offset=".55" stop-color="${C.accent2}" stop-opacity=".05"/>
      <stop offset="1" stop-color="${C.accent2}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="flareH">
      <stop offset="0" stop-color="#fff" stop-opacity=".95"/>
      <stop offset=".45" stop-color="${C.accent}" stop-opacity=".35"/>
      <stop offset="1" stop-color="${C.accent}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="flareV">
      <stop offset="0" stop-color="#fff" stop-opacity=".6"/>
      <stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="coreGlow">
      <stop offset="0" stop-color="#fff"/>
      <stop offset=".35" stop-color="#fff" stop-opacity=".8"/>
      <stop offset="1" stop-color="${C.accent}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="coreGlowOuter">
      <stop offset="0" stop-color="${C.accent}" stop-opacity=".7"/>
      <stop offset=".5" stop-color="${C.accent2}" stop-opacity=".18"/>
      <stop offset="1" stop-color="${C.accent2}" stop-opacity="0"/>
    </radialGradient>`;

// ---------------------------------------------------------------- capa (hero)
function banner() {
  const W = 1280, H = 440, PAD = 72;
  const name1 = text(sans, "Guilherme", PAD, 196, 124, { tracking: -0.045 });
  const name2 = text(sans, "Melo.", PAD, 306, 124, { tracking: -0.045 });
  const role = text(mono, "// Desenvolvedor Full Stack", PAD + 4, 362, 21);

  // janela whoami.ts, digitando como no hero
  const K = { kw: "#f472b6", id: C.fg, key: "#a78bfa", str: "#86efac", bool: "#fbbf24", p: C.muted };
  const code = [
    [[K.kw, "const "], [K.id, "guilherme"], [K.p, " = {"]],
    [[K.key, "  role"], [K.p, ": "], [K.str, '"full stack"'], [K.p, ","]],
    [[K.key, "  stack"], [K.p, ": ["], [K.str, '"TS"'], [K.p, ", "], [K.str, '"Next"'], [K.p, ", "], [K.str, '"Node"'], [K.p, ", "], [K.str, '"Postgres"'], [K.p, "],"]],
    [[K.key, "  focus"], [K.p, ": ["], [K.str, '"Open Finance"'], [K.p, ", "], [K.str, '"IA"'], [K.p, "],"]],
    [[K.key, "  shipping"], [K.p, ": "], [K.bool, "true"], [K.p, ","]],
    [[K.p, "} "], [K.kw, "satisfies "], [K.id, "Dev"], [K.p, ";"]],
  ];
  const FS = 14.5, CW = FS * 0.6, LH = 27;
  const winW = 470, winH = 252, winX = 752, winY = 74;
  const codeX = 22, codeY = 74;
  // Digitação como no site: começa em 1,6s e escreve um caractere a cada 18ms.
  // A quebra de linha também conta como caractere, e o cursor anda junto com cada letra.
  const CHAR_MS = 18, START = 1.6;
  const lens = code.map((tokens) => tokens.reduce((n, [, str]) => n + str.length, 0));
  const offs = lens.map((_, i) => lens.slice(0, i).reduce((n, l) => n + l + 1, 0));
  const TOTAL = offs.at(-1) + lens.at(-1);
  const T = (TOTAL * CHAR_MS) / 1000;
  const key = (g) => f(g / TOTAL);
  let lines = "", clips = "";
  code.forEach((tokens, li) => {
    let col = 0, g = "";
    for (const [color, str] of tokens) {
      const t = text(mono, str, codeX + col * CW, codeY + li * LH, FS);
      g += `<path d="${t.d}" fill="${color}"/>`;
      col += str.length;
    }
    // a linha cresce um caractere por vez, no instante global de cada um
    const widths = [0], times = ["0"];
    for (let i = 1; i <= col; i++) {
      widths.push((i * CW + (i === col ? 2 : 0)).toFixed(1));
      times.push(key(offs[li] + i));
    }
    clips += `<clipPath id="ln${li}"><rect x="${codeX}" y="${codeY + li * LH - 18}" height="${LH}" width="0">
        <animate attributeName="width" calcMode="discrete" values="${widths.join(";")}" keyTimes="${times.join(";")}" begin="${START}s" dur="${T.toFixed(3)}s" fill="freeze"/>
      </rect></clipPath>`;
    lines += `<g clip-path="url(#ln${li})">${g}</g>`;
  });
  // cursor: depois do caractere g, fica logo à direita do texto já escrito
  const caretXs = [], caretYs = [], caretTimes = [];
  for (let g = 0; g <= TOTAL; g++) {
    let li = offs.findLastIndex((o) => o <= g);
    const k = g - offs[li];
    caretXs.push((codeX + k * CW + 1).toFixed(1));
    caretYs.push(codeY + li * LH - 14);
    caretTimes.push(key(g));
  }
  const fileName = text(mono, "whoami.ts", 74, 27, 11.5);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Guilherme Melo — Desenvolvedor Full Stack">
  <title>Guilherme Melo — Desenvolvedor Full Stack</title>
  <style>${motionCss}
    .caret { animation: pulse 2s cubic-bezier(.4,0,.6,1) infinite; }
    @keyframes pulse { 50% { opacity: .5 } }
    .float { animation: float 7s ease-in-out infinite; }
    @keyframes float { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-6px) } }
  </style>
  <defs>${starDefs}
    <clipPath id="frame"><rect width="${W}" height="${H}" rx="18"/></clipPath>
    <linearGradient id="nameGrad" gradientUnits="userSpaceOnUse" x1="${PAD}" y1="0" x2="${PAD + name2.width}" y2="0">
      <stop offset=".2" stop-color="${C.fg}"/>
      <stop offset=".6" stop-color="${C.accent}"/>
      <stop offset="1" stop-color="${C.accent2}"/>
    </linearGradient>
    <radialGradient id="glow">
      <stop offset="0" stop-color="${C.accent}" stop-opacity=".13"/>
      <stop offset="1" stop-color="${C.accent}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="fadeDown" x1="0" y1="0" x2="0" y2="1">
      <stop offset=".6" stop-color="#fff"/>
      <stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
    <mask id="starMask"><rect width="${W}" height="${H}" fill="url(#fadeDown)"/></mask>
    ${clips}
  </defs>

  <g clip-path="url(#frame)">
    <rect width="${W}" height="${H}" fill="${C.bg}"/>
    <g fill="#fff" mask="url(#starMask)">${stars(W, H, 110)}</g>
    <ellipse cx="420" cy="200" rx="520" ry="300" fill="url(#glow)"/>
    ${star(1086, 372)}

    <g class="rise">
      <path d="${name1.d}" fill="${C.fg}"/>
      <path d="${name2.d}" fill="url(#nameGrad)"/>
    </g>
    <g class="rise" style="animation-delay:.5s">
      <path d="${role.d}" fill="${C.accent}"/>
    </g>

    <g class="rise" style="animation-delay:.9s">
      <g transform="translate(${winX} ${winY}) rotate(2 ${winW / 2} ${winH / 2})">
        <g class="float">
          <ellipse cx="${winW / 2}" cy="${winH / 2 + 30}" rx="${winW * 0.62}" ry="${winH * 0.62}" fill="url(#glow)"/>
          <rect width="${winW}" height="${winH}" rx="12" fill="${C.surface}" fill-opacity=".92" stroke="${C.lineStrong}"/>
          <line x1="0" y1="40" x2="${winW}" y2="40" stroke="${C.line}"/>
          <circle cx="20" cy="20" r="5" fill="#ff5f57" fill-opacity=".8"/>
          <circle cx="38" cy="20" r="5" fill="#febc2e" fill-opacity=".8"/>
          <circle cx="56" cy="20" r="5" fill="#28c840" fill-opacity=".8"/>
          <path d="${fileName.d}" fill="${C.muted}"/>
          ${lines}
          <rect class="caret" x="${codeX}" y="${codeY - 14}" width="7.5" height="17" fill="${C.accent}">
            <animate attributeName="x" calcMode="discrete" values="${caretXs.join(";")}" keyTimes="${caretTimes.join(";")}" begin="${START}s" dur="${T.toFixed(3)}s" fill="freeze"/>
            <animate attributeName="y" calcMode="discrete" values="${caretYs.join(";")}" keyTimes="${caretTimes.join(";")}" begin="${START}s" dur="${T.toFixed(3)}s" fill="freeze"/>
          </rect>
        </g>
      </g>
    </g>
  </g>
  <rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="18" fill="none" stroke="${C.line}"/>
</svg>`;
}

// ---------------------------------------------------------- stack em órbita
// Ritmo da órbita, como no portfólio: um cometa por anel, um anel por vez.
const SWEEP = 3.2; // s que o cometa leva pra cruzar a parte visível do anel
const REST = 0.6; // s de pausa antes do próximo anel
const CYCLE = 3 * (SWEEP + REST); // s, volta completa pelos 3 anéis
const RISE = 0.12; // s que o ícone leva pra acender quando o cometa chega
const AFTERGLOW = 1.1; // s: o brilho que fica apaga em exponencial, como no site
const EASE = [0.33, 0, 0.67, 1]; // cubic-bezier ~ smoothstep: acelera e freia
const f = (v) => v.toFixed(4);

/**
 * Brilho do ícone (SMIL, no mesmo relógio do cometa): acende quando o cometa chega
 * e apaga em exponencial, como no site.
 */
function litAnim(begin) {
  const ks = [0, 0.3, 0.7, 1.2, 2, 3];
  const values = [0, ...ks.map((k) => Math.exp(-k / AFTERGLOW).toFixed(3)), 0, 0];
  const times = [0, ...ks.map((k) => f((RISE + k) / CYCLE)), f((RISE + 3.6) / CYCLE), 1];
  return `<animate attributeName="opacity" values="${values.join(";")}" keyTimes="${times.join(";")}" dur="${CYCLE}s" begin="${begin.toFixed(2)}s" repeatCount="indefinite"/>`;
}

/** Ponto da curva de easing no parâmetro s. */
const bez = (s, p1, p2) => 3 * (1 - s) ** 2 * s * p1 + 3 * (1 - s) * s ** 2 * p2 + s ** 3;
/** Tempo (0–1) em que o easing chega no progresso p (0–1). */
function timeAt(p) {
  let lo = 0, hi = 1;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (bez(mid, EASE[1], EASE[3]) < p) lo = mid;
    else hi = mid;
  }
  return bez(lo, EASE[0], EASE[2]);
}
/** Progresso (0–1) de um cubic-bezier qualquer no tempo u (0–1). */
function ease(u, [x1, y1, x2, y2]) {
  let lo = 0, hi = 1;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (bez(mid, x1, x2) < u) lo = mid;
    else hi = mid;
  }
  return bez(lo, y1, y2);
}

/** Progresso (0–1) do easing no tempo u (0–1). */
function progressAt(u) {
  let lo = 0, hi = 1;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (bez(mid, EASE[0], EASE[2]) < u) lo = mid;
    else hi = mid;
  }
  return bez(lo, EASE[1], EASE[3]);
}

/** Fração do comprimento do arco (da esquerda pro topo e à direita) até o ponto em x = cx + dx. */
function arcFraction(ring, dx) {
  const N = 2000;
  const pt = (i) => {
    const a = Math.PI - (i / N) * Math.PI;
    return [ring.rx * Math.cos(a), -ring.ry * Math.sin(a)];
  };
  let total = 0, upTo = 0, prev = pt(0);
  for (let i = 1; i <= N; i++) {
    const p = pt(i);
    total += Math.hypot(p[0] - prev[0], p[1] - prev[1]);
    if (p[0] <= dx) upTo = total;
    prev = p;
  }
  return upTo / total;
}

function stack({ globe = true } = {}) {
  const W = 1280, H = 340;
  const cx = W / 2, cy = 520; // centro abaixo da arte: só os topos dos anéis aparecem
  const rings = [
    { rx: 300, ry: 330, color: "#8b7bff", reverse: false, items: [["TypeScript", -200], ["React", -70], ["Next.js", 70], ["Node.js", 200]] },
    { rx: 520, ry: 400, color: "#22d3ee", reverse: true, items: [["PostgreSQL", -380], ["Drizzle", -140], ["Supabase", 140], ["React Native", 380]] },
    { rx: 740, ry: 470, color: "#f472b6", reverse: false, items: [["AI SDK", -560], ["Tailwind", -240], ["Turborepo", 240], ["GitHub Actions", 560]] },
  ];
  const icon = {
    TypeScript: si.siTypescript, React: si.siReact, "Next.js": si.siNextdotjs, "Node.js": si.siNodedotjs,
    PostgreSQL: si.siPostgresql, Drizzle: si.siDrizzle, Supabase: si.siSupabase, "React Native": si.siExpo,
    "AI SDK": si.siVercel, Tailwind: si.siTailwindcss, Turborepo: si.siTurborepo, "GitHub Actions": si.siGithubactions,
  };
  // ícones muito escuros somem no fundo: clareia
  const tint = (hex) => {
    const n = parseInt(hex, 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    return 0.299 * r + 0.587 * g + 0.114 * b < 90 ? C.fg : `#${hex}`;
  };

  let arcs = "", icons = "", comets = "";
  const label = (s, x, y) => text(mono, s, x, y, 14, { anchor: "middle" }).d;
  rings.forEach((ring, ri) => {
    const arc = `M ${cx - ring.rx} ${cy} A ${ring.rx} ${ring.ry} 0 0 1 ${cx + ring.rx} ${cy}`;
    // o cometa só percorre o trecho visível do anel (entra e sai pela borda de baixo)
    const edge = ring.rx * Math.sqrt(Math.max(0, 1 - ((cy - H - 12) / ring.ry) ** 2));
    const from = arcFraction(ring, -edge), to = 1 - from;
    arcs += `<path id="ring${ri}" d="${arc}" fill="none" stroke="url(#ringGrad)" stroke-width="1"/>`;
    ring.items.forEach(([name, dx], ii) => {
      const x = cx + dx;
      const y = cy - ring.ry * Math.sqrt(1 - (dx / ring.rx) ** 2);
      const ic = icon[name];
      const S = 28;
      // acende no instante em que o cometa do anel passa pelo ícone
      const along = (arcFraction(ring, dx) - from) / (to - from);
      const p = ring.reverse ? 1 - along : along;
      const t = ri * (SWEEP + REST) + timeAt(p) * SWEEP;
      icons += `
      <g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">
        <circle r="28" fill="${C.bg}" stroke="${C.lineStrong}"/>
        <g transform="translate(${-S / 2} ${-S / 2}) scale(${S / 24})">
          <path d="${ic.path}" fill="${C.faint}"/>
          <path d="${ic.path}" fill="${tint(ic.hex)}" opacity="0">${litAnim(t - RISE)}</path>
        </g>
        <path d="${label(name, 0, 50)}" fill="${C.muted}"/>
      </g>`;
    });
    const begin = ri * (SWEEP + REST);
    // brilho do cometa = sen(progresso·π), como no site
    const N = 12;
    const fade = Array.from({ length: N + 1 }, (_, i) => Math.sin(progressAt(i / N) * Math.PI).toFixed(3));
    const fadeTimes = Array.from({ length: N + 1 }, (_, i) => f(((i / N) * SWEEP) / CYCLE));
    // rastro: um arco curto atrás da cabeça, no sentido do movimento (rotate="auto"),
    // curvado pro centro do anel e com degradê do transparente até a cor, como no site
    const TAIL = 110;
    const R = Math.sqrt(ring.rx * ring.ry);
    // rotate="auto" segue a direção do traçado do anel (esquerda -> direita), não a do movimento:
    // no anel que corre ao contrário, "atrás" fica do lado +x
    const back = ring.reverse ? 1 : -1;
    const tx = back * R * Math.sin(TAIL / R), ty = R * (1 - Math.cos(TAIL / R));
    const keyPoints = ring.reverse ? `${f(to)};${f(from)};${f(from)}` : `${f(from)};${f(to)};${f(to)}`;
    comets += `
      <linearGradient id="cometTail${ri}" gradientUnits="userSpaceOnUse" x1="${tx.toFixed(1)}" y1="${ty.toFixed(1)}" x2="0" y2="0">
        <stop offset="0" stop-color="${ring.color}" stop-opacity="0"/><stop offset="1" stop-color="${ring.color}"/>
      </linearGradient>
      <g opacity="0">
        <animate attributeName="opacity" values="${fade.join(";")};0" keyTimes="${fadeTimes.join(";")};1" dur="${CYCLE}s" begin="${begin}s" repeatCount="indefinite"/>
        <path d="M ${tx.toFixed(1)} ${ty.toFixed(1)} A ${R.toFixed(0)} ${R.toFixed(0)} 0 0 ${ring.reverse ? 0 : 1} 0 0" fill="none" stroke="url(#cometTail${ri})" stroke-width="1.5" stroke-linecap="round"/>
        <circle r="13" fill="url(#cometGlow${ri})"/>
        <circle r="3" fill="${ring.color}"/>
        <animateMotion dur="${CYCLE}s" begin="${begin}s" repeatCount="indefinite" rotate="auto" calcMode="spline" keyPoints="${keyPoints}" keyTimes="0;${f(SWEEP / CYCLE)};1" keySplines="${EASE.join(" ")};0 0 1 1"><mpath href="#ring${ri}"/></animateMotion>
      </g>`;
  });
  // brilho da cabeça: box-shadow 0 0 10px 2px da cor do anel
  const cometDefs = rings
    .map(
      (r, i) =>
        `<radialGradient id="cometGlow${i}"><stop offset=".2" stop-color="${r.color}" stop-opacity=".85"/><stop offset=".5" stop-color="${r.color}" stop-opacity=".3"/><stop offset="1" stop-color="${r.color}" stop-opacity="0"/></radialGradient>`,
    )
    .join("");
  const title = text(mono, "~/stack", 40, 46, 16);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Stack: TypeScript, React, Next.js, Node.js, PostgreSQL, Drizzle, Supabase, React Native, AI SDK, Tailwind, Turborepo, GitHub Actions">
  <title>Stack</title>
  <style>${motionCss}
  </style>
  <defs>
    <clipPath id="frame"><rect width="${W}" height="${H}" rx="18"/></clipPath>
    <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#fff" stop-opacity="0"/>
      <stop offset=".5" stop-color="#fff" stop-opacity=".22"/>
      <stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="globe" cx=".5" cy="0" r=".6">
      <stop offset="0" stop-color="${C.accent}" stop-opacity=".35"/>
      <stop offset=".5" stop-color="${C.accent2}" stop-opacity=".08"/>
      <stop offset="1" stop-color="${C.accent2}" stop-opacity="0"/>
    </radialGradient>
    ${cometDefs}
    <linearGradient id="ringFadeGrad" gradientUnits="userSpaceOnUse" x1="0" y1="200" x2="0" y2="${H}">
      <stop offset="0" stop-color="#fff"/>
      <stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
    <mask id="ringFade" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#ringFadeGrad)"/></mask>
  </defs>
  <g clip-path="url(#frame)">
    <rect width="${W}" height="${H}" fill="${C.bg}"/>
    <g fill="#fff">${stars(W, H, 60, 23)}</g>
    ${globe ? `<ellipse cx="${cx}" cy="${H + 30}" rx="520" ry="130" fill="url(#globe)" opacity=".7"/>` : ""}
    <g mask="url(#ringFade)">${arcs}</g>
    ${comets}
    ${icons}
    <path d="${title.d}" fill="${C.faint}"/>
  </g>
  <rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="18" fill="none" stroke="${C.line}"/>
</svg>`;
}

// ------------------------------------------------------ rodapé (horizonte)
const PHRASE = "Do commit ao deploy.";
function footer() {
  const W = 1280, H = 360;
  const R = 1500, cx = W / 2, rimY = 250, cy = rimY + R;
  const sunDx = W * 0.18; // onde o sol descansa, como no site
  const sunAt = (dx) => [cx + dx, cy - Math.sqrt(R * R - dx * dx)];
  const [sx, sy] = sunAt(sunDx);
  // arco por onde o sol passeia (vai e volta devagar)
  const span = W * 0.3;
  const [ax, ay] = sunAt(-span);
  const [bx, by] = sunAt(span);
  const sunPath = `M ${(ax - sx).toFixed(1)} ${(ay - sy).toFixed(1)} A ${R} ${R} 0 0 1 ${(bx - sx).toFixed(1)} ${(by - sy).toFixed(1)}`;
  const restPoint = (sunDx + span) / (2 * span); // fração do arco onde o sol descansa

  const head = text(sans, PHRASE, cx, 140, 52, { tracking: -0.035, anchor: "middle" });

  // O sol vai e volta pela borda em velocidade constante (tempo proporcional à distância).
  const SUN_DUR = 36;
  const KP = [restPoint, 1, 0, restPoint];
  const dist = [1 - restPoint, 1, restPoint];
  const KT = [0, dist[0] / 2, (dist[0] + dist[1]) / 2, 1];
  const SPLINE = [0.45, 0, 0.55, 1];
  const motion = `<animateMotion dur="${SUN_DUR}s" repeatCount="indefinite" path="${sunPath}" keyPoints="${KP.map(f).join(";")}" keyTimes="${KT.map(f).join(";")}" calcMode="spline" keySplines="${Array(3).fill(SPLINE.join(" ")).join(";")}"/>`;
  const phiMax = Math.asin(span / R);
  const sunPos = (u) => {
    const i = Math.min(2, KT.findLastIndex((k) => k <= u));
    const q = KP[i] + (KP[i + 1] - KP[i]) * ease((u - KT[i]) / (KT[i + 1] - KT[i]), SPLINE);
    const phi = -phiMax + q * 2 * phiMax;
    return [cx + R * Math.sin(phi), cy - R * Math.cos(phi)];
  };

  // Lua pequena no céu, iluminada pelo mesmo sol: o lado claro e o brilho seguem ele, como no site.
  const mx = cx + W * 0.3, my = 64, MR = 15;
  const N = 72;
  const light = Array.from({ length: N + 1 }, (_, i) => {
    const [x, y] = sunPos(i / N);
    const dx = x - mx, dy = y - my, len = Math.hypot(dx, dy) || 1;
    return [dx / len, dy / len];
  });
  const moonTimes = light.map((_, i) => f(i / N)).join(";");
  const track = (attr, fn) =>
    `<animate attributeName="${attr}" values="${light.map(fn).join(";")}" keyTimes="${moonTimes}" dur="${SUN_DUR}s" repeatCount="indefinite"/>`;
  const pctOf = (v) => `${(50 + v * 50).toFixed(1)}%`;
  const moonLit = `
    <radialGradient id="moon" cx="50%" cy="50%" fx="50%" fy="50%" r="90%">
      ${track("cx", ([ux]) => pctOf(ux))}${track("fx", ([ux]) => pctOf(ux))}
      ${track("cy", ([, uy]) => pctOf(uy))}${track("fy", ([, uy]) => pctOf(uy))}
      <stop offset="0" stop-color="#ffffff"/>
      <stop offset=".14" stop-color="#d9d6f5"/>
      <stop offset=".34" stop-color="#8f88c6"/>
      <stop offset=".56" stop-color="#3a3560"/>
      <stop offset=".78" stop-color="#14121e"/>
    </radialGradient>`;
  const moon = `
    <g class="moonfloat">
      <circle r="${MR + 12}" fill="url(#moonGlow)" opacity=".8">
        ${track("cx", ([ux]) => (mx + ux * 6).toFixed(1))}${track("cy", ([, uy]) => (my + uy * 6).toFixed(1))}
      </circle>
      <circle cx="${mx}" cy="${my}" r="${MR}" fill="url(#moon)"/>
      <g opacity=".22">
        <circle cx="${mx - 4}" cy="${my - 3}" r="2.2" fill="#000"/>
        <circle cx="${mx + 4}" cy="${my + 4}" r="2.8" fill="#000"/>
        <circle cx="${mx + 5}" cy="${my - 5}" r="1.4" fill="#000"/>
      </g>
    </g>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${PHRASE}">
  <title>${PHRASE}</title>
  <style>${motionCss}
    .moonfloat { animation: moonfloat 12s ease-in-out infinite; }
    @keyframes moonfloat { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-6px) } }
  </style>
  <defs>${starDefs}
    <clipPath id="frame"><rect width="${W}" height="${H}" rx="18"/></clipPath>
    <clipPath id="planetClip"><circle cx="${cx}" cy="${cy}" r="${R}"/></clipPath>
    <radialGradient id="body" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${rimY}" r="${W * 0.7}">
      <stop offset="0" stop-color="#1b1634"/>
      <stop offset=".25" stop-color="#0d0b17"/>
      <stop offset=".7" stop-color="${C.bg}"/>
    </radialGradient>
    <linearGradient id="rim" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${W}" y2="0">
      <stop offset=".12" stop-color="${C.accent}" stop-opacity="0"/>
      <stop offset=".36" stop-color="${C.accent}"/>
      <stop offset=".5" stop-color="#f4f2ff"/>
      <stop offset=".64" stop-color="${C.accent2}"/>
      <stop offset=".88" stop-color="${C.accent2}" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="atmo" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${W}" y2="0">
      <stop offset=".05" stop-color="${C.accent}" stop-opacity="0"/>
      <stop offset=".35" stop-color="${C.accent}" stop-opacity=".45"/>
      <stop offset=".65" stop-color="${C.accent2}" stop-opacity=".4"/>
      <stop offset=".95" stop-color="${C.accent2}" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="spill">
      <stop offset="0" stop-color="rgb(150,140,255)" stop-opacity=".34"/>
      <stop offset=".45" stop-color="${C.accent2}" stop-opacity=".1"/>
      <stop offset="1" stop-color="${C.accent2}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="haze" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${rimY + 40}" r="${W * 0.55}" gradientTransform="translate(0 ${rimY + 40}) scale(1 .35) translate(0 ${-(rimY + 40)})">
      <stop offset="0" stop-color="${C.accent}" stop-opacity=".28"/>
      <stop offset=".5" stop-color="${C.accent2}" stop-opacity=".06"/>
      <stop offset="1" stop-color="${C.accent2}" stop-opacity="0"/>
    </radialGradient>
    ${moonLit}
    <radialGradient id="moonGlow">
      <stop offset=".4" stop-color="${C.accent}" stop-opacity=".45"/>
      <stop offset=".7" stop-color="${C.accent2}" stop-opacity=".08"/>
      <stop offset="1" stop-color="${C.accent2}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="skyFade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fff"/>
      <stop offset=".7" stop-color="#fff" stop-opacity=".4"/>
    </linearGradient>
    <!-- atmosfera: faixa macia em volta da borda (degradê radial, sem blur, que pesa na animação) -->
    <radialGradient id="atmoFall" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="${R + 34}">
      <stop offset="${f((R - 6) / (R + 34))}" stop-color="#fff" stop-opacity="0"/>
      <stop offset="${f((R + 3) / (R + 34))}" stop-color="#fff" stop-opacity=".95"/>
      <stop offset="${f((R + 12) / (R + 34))}" stop-color="#fff" stop-opacity=".35"/>
      <stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </radialGradient>
    <mask id="atmoMask" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#atmoFall)"/></mask>
    <mask id="skyMask"><rect width="${W}" height="${rimY}" fill="url(#skyFade)"/></mask>
  </defs>

  <g clip-path="url(#frame)">
    <rect width="${W}" height="${H}" fill="${C.bg}"/>
    <g fill="#fff" mask="url(#skyMask)">${stars(W, rimY, 70, 41)}</g>
    <rect width="${W}" height="${H}" fill="url(#haze)"/>

    ${moon}

    <g class="rise">
      <path d="${head.d}" fill="${C.fg}"/>
    </g>

    <!-- atmosfera, corpo e luz do sol na superfície -->
    <rect width="${W}" height="${H}" fill="url(#atmo)" mask="url(#atmoMask)"/>
    <circle cx="${cx}" cy="${cy}" r="${R}" fill="url(#body)"/>
    <g clip-path="url(#planetClip)">
      <g transform="translate(${sx.toFixed(1)} ${sy.toFixed(1)})">
        <g>${motion}
          <ellipse rx="560" ry="260" fill="url(#spill)"/>
          <ellipse rx="340" ry="80" fill="url(#coreGlowOuter)" opacity=".35"/>
        </g>
      </g>
    </g>
    <circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="url(#rim)" stroke-width="1.6"/>

    <!-- o sol, o mesmo da capa, andando pela borda -->
    <g transform="translate(${sx.toFixed(1)} ${sy.toFixed(1)})">
      <g>${motion}
        ${star(0, 0, { halo: 260, flare: 420, spike: 80, core: 5 })}
      </g>
    </g>
  </g>
  <rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="18" fill="none" stroke="${C.line}"/>
</svg>`;
}

// ------------------------------------------- stack + horizonte numa arte só
/** Tira o miolo de um SVG (sem título nem borda) e prefixa os ids pra não colidirem. */
function inner(svg, prefix) {
  const body = svg.slice(svg.indexOf(">", svg.indexOf("<svg")) + 1, svg.lastIndexOf("</svg>"));
  return body
    .replace(/<title>.*?<\/title>/s, "")
    .replace(/<rect x="\.5"[^>]*\/>/, "")
    .replace(/id="([^"]+)"/g, `id="${prefix}$1"`)
    .replace(/url\(#([^)]+)\)/g, `url(#${prefix}$1)`)
    .replace(/href="#([^"]+)"/g, `href="#${prefix}$1"`);
}

function closing() {
  const W = 1280, top = 340, bottom = 360, H = top + bottom;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Stack: TypeScript, React, Next.js, Node.js, PostgreSQL, Drizzle, Supabase, React Native, AI SDK, Tailwind, Turborepo, GitHub Actions. ${PHRASE}">
  <title>Stack · ${PHRASE}</title>
  <defs><clipPath id="outer"><rect width="${W}" height="${H}" rx="18"/></clipPath></defs>
  <g clip-path="url(#outer)">
    <rect width="${W}" height="${H}" fill="${C.bg}"/>
    <svg width="${W}" height="${top}">${inner(stack({ globe: false }), "s-")}</svg>
    <svg y="${top}" width="${W}" height="${bottom}">${inner(footer(), "f-")}</svg>
  </g>
  <rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="18" fill="none" stroke="${C.line}"/>
</svg>`;
}

const out = (name, svg) => writeFileSync(here(`../assets/${name}`), svg.replace(/\n\s*\n/g, "\n"));
out("banner.svg", banner());
out("closing.svg", closing());
console.log("ok: assets/banner.svg, assets/closing.svg");
