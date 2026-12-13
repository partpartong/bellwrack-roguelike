// art.js — hand-drawn inline SVG portraits for the keeper and the drowned
// things. Flat shapes, thick outlines, one silhouette per creature so an
// enemy is recognisable at screenshot size. No image files, no network.

const OUTLINE = "#10222b";

/** The bell keeper: hooded, lantern in one hand, rope in the other. */
export function keeperArt() {
  return `<svg viewBox="0 0 200 220" class="portrait" aria-label="The bell keeper">
    <ellipse cx="100" cy="206" rx="58" ry="10" fill="#000" opacity="0.35"/>
    <path d="M100 22 L146 84 L158 200 L42 200 L54 84 Z" fill="#1d5c63" stroke="${OUTLINE}" stroke-width="5"/>
    <path d="M100 22 L146 84 L158 200 L100 200 Z" fill="#17494f"/>
    <circle cx="100" cy="66" r="30" fill="#0d2b33" stroke="${OUTLINE}" stroke-width="5"/>
    <circle cx="89" cy="64" r="4.5" fill="#ffd98a"/>
    <circle cx="111" cy="64" r="4.5" fill="#ffd98a"/>
    <path d="M70 40 Q100 18 130 40 L124 58 Q100 44 76 58 Z" fill="#c9973f" stroke="${OUTLINE}" stroke-width="4"/>
    <path d="M54 96 L18 150" stroke="#1d5c63" stroke-width="17" stroke-linecap="round"/>
    <path d="M146 96 L178 140" stroke="#17494f" stroke-width="17" stroke-linecap="round"/>
    <g>
      <rect x="2" y="146" width="34" height="44" rx="6" fill="#2b2b2b" stroke="${OUTLINE}" stroke-width="4"/>
      <rect x="9" y="154" width="20" height="28" rx="4" fill="#ffca6a"/>
      <circle cx="19" cy="168" r="16" fill="#ffca6a" opacity="0.35"/>
      <path d="M19 146 L19 136" stroke="${OUTLINE}" stroke-width="4"/>
    </g>
    <path d="M178 140 L178 196" stroke="#c9973f" stroke-width="6" stroke-linecap="round"/>
    <circle cx="178" cy="200" r="7" fill="#c9973f" stroke="${OUTLINE}" stroke-width="3"/>
    <path d="M72 128 Q100 142 128 128" fill="none" stroke="#c9973f" stroke-width="6"/>
    <path d="M100 136 L88 162 L112 162 Z" fill="#e0aa4e" stroke="${OUTLINE}" stroke-width="4"/>
    <circle cx="100" cy="166" r="5" fill="#8a5a1e"/>
  </svg>`;
}

/** Portrait for an enemy art kind: rat, gull, brute, eel, acolyte, crab,
 *  wraith or the bell-shaped warden. */
export function enemyArt(kind) {
  switch (kind) {
    case "rat":
      return svg(`
        <ellipse cx="100" cy="196" rx="66" ry="10" fill="#000" opacity="0.35"/>
        <path d="M34 168 Q16 120 60 96 Q104 72 142 96 Q176 118 168 160 Q160 196 100 196 Q44 196 34 168Z" fill="#5d6b73" stroke="${OUTLINE}" stroke-width="5"/>
        <circle cx="66" cy="92" r="17" fill="#5d6b73" stroke="${OUTLINE}" stroke-width="5"/>
        <circle cx="66" cy="92" r="8" fill="#c98a94"/>
        <circle cx="140" cy="86" r="15" fill="#5d6b73" stroke="${OUTLINE}" stroke-width="5"/>
        <circle cx="140" cy="86" r="7" fill="#c98a94"/>
        <path d="M150 150 Q196 158 190 196" fill="none" stroke="#c98a94" stroke-width="8" stroke-linecap="round"/>
        ${eyes(84, 124, 128)}
        <path d="M92 152 L100 168 L108 152" fill="#f4ead2" stroke="${OUTLINE}" stroke-width="3"/>
        <path d="M56 140 L22 132 M58 152 L26 154 M144 140 L178 132" stroke="#d8e2e6" stroke-width="3"/>`);
    case "gull":
      return svg(`
        <ellipse cx="100" cy="202" rx="52" ry="9" fill="#000" opacity="0.35"/>
        <path d="M100 78 Q34 30 12 74 Q52 84 66 116 Q40 108 30 128 Q70 132 84 152 L116 152 Q130 132 170 128 Q160 108 134 116 Q148 84 188 74 Q166 30 100 78Z" fill="#cfd8dc" stroke="${OUTLINE}" stroke-width="5"/>
        <ellipse cx="100" cy="146" rx="34" ry="44" fill="#eef3f4" stroke="${OUTLINE}" stroke-width="5"/>
        <circle cx="100" cy="94" r="27" fill="#eef3f4" stroke="${OUTLINE}" stroke-width="5"/>
        <path d="M100 104 L82 128 L118 128 Z" fill="#e8a33d" stroke="${OUTLINE}" stroke-width="4"/>
        ${eyes(88, 112, 90)}
        <path d="M86 190 L82 204 M114 190 L118 204" stroke="#e8a33d" stroke-width="6" stroke-linecap="round"/>`);
    case "brute":
      return svg(`
        <ellipse cx="100" cy="204" rx="70" ry="10" fill="#000" opacity="0.35"/>
        <path d="M38 200 L30 110 Q34 52 100 46 Q166 52 170 110 L162 200 Z" fill="#7a6a53" stroke="${OUTLINE}" stroke-width="5"/>
        <path d="M30 120 L6 176 M170 120 L194 176" stroke="#6b5c46" stroke-width="24" stroke-linecap="round"/>
        ${barnacles([[58, 84, 15], [138, 76, 18], [100, 140, 20], [56, 160, 13], [146, 152, 14], [82, 104, 11]])}
        ${eyes(80, 120, 108)}
        <path d="M74 142 Q100 128 126 142 L120 158 Q100 148 80 158 Z" fill="#3a2f22"/>
        <path d="M84 146 L88 160 L94 146 M106 146 L112 160 L117 146" fill="#f4ead2"/>`);
    case "eel":
      return svg(`
        <ellipse cx="100" cy="204" rx="58" ry="9" fill="#000" opacity="0.35"/>
        <path d="M64 202 Q40 140 78 108 Q116 76 92 40 Q84 26 100 18 Q122 30 122 62 Q122 96 96 122 Q66 152 92 202 Z" fill="#2e7d6b" stroke="${OUTLINE}" stroke-width="5"/>
        <path d="M78 108 Q60 128 66 158 M96 122 Q116 140 112 172" fill="none" stroke="#1f5c4e" stroke-width="7"/>
        <circle cx="104" cy="34" r="17" fill="#2e7d6b" stroke="${OUTLINE}" stroke-width="5"/>
        <path d="M118 26 Q142 8 150 30" fill="none" stroke="#2e7d6b" stroke-width="6"/>
        <circle cx="152" cy="34" r="11" fill="#ffe08a" stroke="${OUTLINE}" stroke-width="4"/>
        <circle cx="152" cy="34" r="20" fill="#ffe08a" opacity="0.3"/>
        ${eyes(98, 114, 32)}
        <path d="M94 50 Q106 58 118 48" fill="none" stroke="${OUTLINE}" stroke-width="4"/>
        <path d="M100 52 L104 64 L109 51" fill="#f4ead2"/>`);
    case "acolyte":
      return svg(`
        <ellipse cx="100" cy="206" rx="54" ry="9" fill="#000" opacity="0.35"/>
        <path d="M100 30 L140 92 L150 202 L50 202 L60 92 Z" fill="#3d4a7a" stroke="${OUTLINE}" stroke-width="5"/>
        <path d="M100 30 L140 92 L150 202 L100 202 Z" fill="#323e66"/>
        <circle cx="100" cy="74" r="28" fill="#10182e" stroke="${OUTLINE}" stroke-width="5"/>
        <circle cx="89" cy="72" r="4.5" fill="#9fd8ff"/>
        <circle cx="111" cy="72" r="4.5" fill="#9fd8ff"/>
        <path d="M62 104 L28 156 M138 104 L172 156" stroke="#3d4a7a" stroke-width="16" stroke-linecap="round"/>
        <path d="M100 118 L86 150 L114 150 Z" fill="#c9973f" stroke="${OUTLINE}" stroke-width="4"/>
        <circle cx="100" cy="154" r="5" fill="#8a5a1e"/>
        <path d="M70 176 Q100 188 130 176" fill="none" stroke="#9fd8ff" stroke-width="4" opacity="0.7"/>
        <circle cx="28" cy="162" r="8" fill="#9fd8ff" opacity="0.8"/>
        <circle cx="172" cy="162" r="8" fill="#9fd8ff" opacity="0.8"/>`);
    case "crab":
      return svg(`
        <ellipse cx="100" cy="200" rx="78" ry="10" fill="#000" opacity="0.35"/>
        <path d="M40 168 L14 196 M58 180 L40 204 M160 168 L186 196 M142 180 L160 204" stroke="#8c3b2e" stroke-width="11" stroke-linecap="round"/>
        <ellipse cx="100" cy="138" rx="66" ry="48" fill="#b44a36" stroke="${OUTLINE}" stroke-width="5"/>
        <path d="M44 122 Q100 96 156 122" fill="none" stroke="#8c3b2e" stroke-width="7"/>
        <path d="M38 104 Q6 84 14 48 Q44 40 56 74 Q62 96 38 104Z" fill="#c95a41" stroke="${OUTLINE}" stroke-width="5"/>
        <path d="M162 104 Q194 84 186 48 Q156 40 144 74 Q138 96 162 104Z" fill="#c95a41" stroke="${OUTLINE}" stroke-width="5"/>
        <path d="M84 96 L80 70 M116 96 L120 70" stroke="${OUTLINE}" stroke-width="6"/>
        <circle cx="79" cy="64" r="10" fill="#f4ead2" stroke="${OUTLINE}" stroke-width="4"/>
        <circle cx="121" cy="64" r="10" fill="#f4ead2" stroke="${OUTLINE}" stroke-width="4"/>
        <circle cx="79" cy="64" r="4" fill="${OUTLINE}"/>
        <circle cx="121" cy="64" r="4" fill="${OUTLINE}"/>
        ${barnacles([[70, 140, 12], [128, 150, 14], [100, 118, 10]])}
        <path d="M78 162 Q100 174 122 162" fill="none" stroke="${OUTLINE}" stroke-width="5"/>`);
    case "wraith":
      return svg(`
        <ellipse cx="100" cy="206" rx="50" ry="9" fill="#000" opacity="0.3"/>
        <path d="M100 24 Q150 40 146 104 L138 196 L118 172 L100 200 L82 172 L62 196 L54 104 Q50 40 100 24Z" fill="#b9cdd6" opacity="0.92" stroke="${OUTLINE}" stroke-width="5"/>
        <circle cx="100" cy="76" r="30" fill="#e8f1f4" stroke="${OUTLINE}" stroke-width="4"/>
        <ellipse cx="87" cy="74" rx="6" ry="10" fill="#17303c"/>
        <ellipse cx="113" cy="74" rx="6" ry="10" fill="#17303c"/>
        <ellipse cx="100" cy="100" rx="8" ry="13" fill="#17303c"/>
        <path d="M58 118 L20 150 M142 118 L180 150" stroke="#b9cdd6" stroke-width="15" stroke-linecap="round"/>
        <path d="M20 150 L8 138 M20 150 L10 158 M180 150 L192 138 M180 150 L190 158" stroke="#b9cdd6" stroke-width="7" stroke-linecap="round"/>
        <path d="M74 140 Q100 154 126 140" fill="none" stroke="#7fa3b3" stroke-width="5"/>`);
    case "warden":
      return svg(`
        <ellipse cx="100" cy="208" rx="76" ry="10" fill="#000" opacity="0.4"/>
        <path d="M100 14 L118 40 L132 44 Q150 96 158 150 L166 186 L34 186 L42 150 Q50 96 68 44 L82 40 Z" fill="#a87c33" stroke="${OUTLINE}" stroke-width="6"/>
        <path d="M100 14 L118 40 L132 44 Q150 96 158 150 L166 186 L100 186 Z" fill="#8f6828"/>
        <rect x="28" y="182" width="144" height="18" rx="7" fill="#c9973f" stroke="${OUTLINE}" stroke-width="5"/>
        <circle cx="100" cy="208" r="11" fill="#5d431a" stroke="${OUTLINE}" stroke-width="4"/>
        <path d="M46 110 L10 168 M154 110 L190 168" stroke="#8f6828" stroke-width="22" stroke-linecap="round"/>
        <circle cx="10" cy="174" r="13" fill="#a87c33" stroke="${OUTLINE}" stroke-width="5"/>
        <circle cx="190" cy="174" r="13" fill="#a87c33" stroke="${OUTLINE}" stroke-width="5"/>
        <path d="M64 84 L92 96 M136 84 L108 96" stroke="${OUTLINE}" stroke-width="7" stroke-linecap="round"/>
        <circle cx="80" cy="104" r="7" fill="#ffdf8a"/>
        <circle cx="120" cy="104" r="7" fill="#ffdf8a"/>
        <path d="M72 140 Q100 124 128 140 L122 158 Q100 146 78 158 Z" fill="#3a2a10"/>
        <path d="M84 140 L89 156 L95 139 M106 139 L112 156 L117 140" fill="#f4ead2"/>
        <path d="M58 60 L74 92 L62 118 M140 56 L128 88 L142 112" fill="none" stroke="#5d431a" stroke-width="4"/>`);
    default:
      return svg(`<circle cx="100" cy="110" r="70" fill="#456" stroke="${OUTLINE}" stroke-width="5"/>`);
  }
}

function svg(inner) {
  return `<svg viewBox="0 0 200 220" class="portrait">${inner}</svg>`;
}

/** A pair of angry eyes at (x1,y) and (x2,y). */
function eyes(x1, x2, y) {
  return `
    <circle cx="${x1}" cy="${y}" r="7" fill="#f4ead2" stroke="${OUTLINE}" stroke-width="3"/>
    <circle cx="${x2}" cy="${y}" r="7" fill="#f4ead2" stroke="${OUTLINE}" stroke-width="3"/>
    <circle cx="${x1}" cy="${y}" r="3.2" fill="#b3312a"/>
    <circle cx="${x2}" cy="${y}" r="3.2" fill="#b3312a"/>
    <path d="M${x1 - 10} ${y - 13} L${x1 + 8} ${y - 7} M${x2 + 10} ${y - 13} L${x2 - 8} ${y - 7}" stroke="${OUTLINE}" stroke-width="5" stroke-linecap="round"/>`;
}

/** Clusters of pale barnacle shells at [x, y, r] triples. */
function barnacles(spots) {
  return spots
    .map(
      ([x, y, r]) => `
      <circle cx="${x}" cy="${y}" r="${r}" fill="#d9cfb8" stroke="${OUTLINE}" stroke-width="3"/>
      <circle cx="${x}" cy="${y}" r="${Math.round(r * 0.45)}" fill="#8a7c5f"/>`,
    )
    .join("");
}
