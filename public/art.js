// Category illustrations. 240x200, 4px ink outline, flat fills with one shade each.
const K = '#12173a';
const scene = (bg, glow, body) =>
  `<svg viewBox="0 0 240 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path fill="${bg}" d="M0 0h240v200H0z"/>${glow}<g stroke="${K}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none">${body}</g></svg>`;
const disc = (c, x = 120, y = 104, r = 84) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const flat = (c, d) => `<path stroke="none" fill="${c}" d="${d}"/>`;

export const ART = {
  football: scene('#7fd08a', flat('#6cc279', 'M0 150h240v50H0z'),
    `<path stroke="#fff" d="M22 152V34h196v118"/><path stroke="#fff" stroke-width="2" opacity=".75" d="M46 34v116M70 34v116M94 34v116M118 34v116M142 34v116M166 34v116M190 34v116M22 58h196M22 82h196M22 106h196M22 130h196"/>
    <ellipse cx="122" cy="178" rx="58" ry="8" fill="#4c9f5b" stroke="none"/>
    <circle cx="120" cy="116" r="60" fill="#fff"/>${flat('#dfe4f2', 'M120 176a60 60 0 0 0 52-90c2 44-30 76-82 82 9 5 19 8 30 8z')}
    <path fill="${K}" d="m120 92 23 17-9 27h-28l-9-27zM104 58.500l16 11 16-11a60 60 0 0 0-32 0zM176 95l-13 10 6 20 11-2a60 60 0 0 0-4-28zM64 95l13 10-6 20-11-2a60 60 0 0 1 4-28zM160 160.500l-10-9-15 10 3 12a60 60 0 0 0 22-13zM80 160.500l10-9 15 10-3 12a60 60 0 0 1-22-13z"/>
    <path d="M120 92V69.500M143 109l20-4M134 136l12 18M106 136l-12 18M97 109l-20-4"/><circle cx="120" cy="116" r="60"/>`),

  'gulf-football': scene('#8a2846', disc('#a03a59'),
    `<path stroke="#f4d9a6" stroke-width="3" d="M-4 24q62 34 124 6t124-6"/><path fill="#f7f0e0" stroke-width="3" d="m22 34 22 4-14 20zM78 41l22-3-8 22zM140 26l22-1-10 22zM194 25l22 1-13 20z"/>
    <path stroke="${K}" stroke-width="16" d="M84 72H60c0 30 12 44 34 46M156 72h24c0 30-12 44-34 46"/><path stroke="#ffc83d" stroke-width="8" d="M84 72H60c0 30 12 44 34 46M156 72h24c0 30-12 44-34 46"/>
    <path fill="#ffc83d" d="M80 60h80v30c0 34-16 52-40 52s-40-18-40-52z"/>${flat('#e39f1c', 'M140 62h18v28c0 32-15 50-38 50 16-10 20-30 20-50z')}<path stroke="#fff0b8" stroke-width="6" d="M93 74v20"/>
    <path fill="#ffc83d" d="M112 142h16v18h-16zM76 60h88"/><path fill="${K}" d="M88 160h64l8 24H80z"/><path fill="#fff" stroke="none" d="M104 168h32v7h-32z"/>
    <path fill="#fff" stroke-width="3" d="m120 78 5.500 11 12 2-9 8.500 2 12-10.500-6-10.500 6 2-12-9-8.500 12-2z"/>`),

  geography: scene('#ffd98a', disc('#ffe6af'),
    `<path fill="#b8703a" d="M84 182h72l-8-14h-56z"/><path stroke-width="13" d="M160 46a72 72 0 0 1-92 106"/><path stroke="#d98d4e" stroke-width="5" d="M160 46a72 72 0 0 1-92 106"/><path d="M116 160v8"/>
    <circle cx="112" cy="94" r="58" fill="#4aa8e8"/><path fill="#5cc070" stroke-width="3" d="M70 54c14-12 32-17 46-14l6 14-14 6 4 14-18 2-6 16-14-4-14 6c0-15 3-29 10-40zM128 82l22-8 18 10c3 18-1 34-9 46l-12 6-8-16-12-6zM84 116l18 2 8 14-6 18c-14-2-26-10-34-20z"/>
    ${flat('rgb(18 23 58 / .13)', 'M112 152a58 58 0 0 0 36-103c10 46-18 82-66 95 9 5 19 8 30 8z')}<circle cx="112" cy="94" r="58"/>
    <path fill="#f04a4a" d="M180 122s-26-28-26-50a26 26 0 0 1 52 0c0 22-26 50-26 50z"/><circle cx="180" cy="72" r="10" fill="#fff"/>`),

  history: scene('#ffb26b', disc('#ffe08a', 66, 62, 32),
    `<path fill="#f4c979" d="M-10 160 48 88l58 72zM114 160 178 34l72 126z" /><path fill="#d79b4c" d="m178 34 72 126h-52zM48 88l58 72H66z"/>
    <path stroke-width="3" d="M156 78h16M146 98h20M134 122h22M162 112h22M150 142h18M30 112h12M20 134h18"/>
    <path fill="#eab264" d="M-6 160h252v46H-6z"/>${flat('#dca052', 'M0 182q60-16 120 0t120-2v20H0z')}
    <path fill="#a86a38" d="M100 172c4-22 4-38-2-56h12c6 20 6 36 4 56z"/>
    <path fill="#4fae68" stroke-width="3.500" d="M104 116c-10-14-28-14-38 0 14-4 26-2 38 0zM104 116c-6-18-22-26-36-20 14 4 26 10 36 20zM104 116c10-14 28-14 38 0-14-4-26-2-38 0zM104 116c6-18 22-26 36-20-14 4-26 10-36 20z"/><circle cx="104" cy="120" r="5" fill="#8c4a22" stroke-width="3"/>`),

  islam: scene('#1d5f73', disc('#2a7489'),
    `<path fill="#ffd566" stroke-width="3.500" d="M60 26a25 25 0 1 0 22 38 21 21 0 0 1-22-38z"/><path stroke="#ffe9ad" stroke-width="5" d="M26 90h.1M106 24h.1M150 40h.1M18 40h.1M222 78h.1"/>
    <path fill="#f6ead2" d="M178 74h24v112h-24z"/><path fill="#e3cfa8" d="M172 96h36v11h-36zM174 68h32v9h-32z"/><path fill="#36a58c" d="M178 68c0-14 12-16 12-28 0 12 12 14 12 28z"/><path d="M190 40V30"/>
    <path fill="#36a58c" d="M58 120c0-36 40-34 46-68 6 34 46 32 46 68z"/>${flat('#27836f', 'M122 118c4-20-4-36-14-50 10 20 39 24 40 50z')}<path d="M104 52V38"/><circle cx="104" cy="34" r="4" fill="#ffd566"/>
    <path fill="#f6ead2" d="M42 120h124v66H42z"/>${flat('#e3cfa8', 'M44 122h120v10H44z')}
    <path fill="${K}" d="M88 186v-24c0-12 12-14 16-22 4 8 16 10 16 22v24z"/><path fill="#ffd566" d="M58 176v-14c0-7 7-8 9-13 2 5 9 6 9 13v14zM132 176v-14c0-7 7-8 9-13 2 5 9 6 9 13v14z"/><path d="M-4 186h248"/>`),

  science: scene('#b9a3f2', disc('#cbbaf7'),
    `<g stroke="#fff"><ellipse cx="172" cy="62" rx="44" ry="16"/><ellipse cx="172" cy="62" rx="44" ry="16" transform="rotate(60 172 62)"/><ellipse cx="172" cy="62" rx="44" ry="16" transform="rotate(120 172 62)"/></g><circle cx="172" cy="62" r="8" fill="#f04a4a"/>
    <path fill="#eef6ff" d="M84 42h34v44l38 78c5 11-2 22-14 22H60c-12 0-19-11-14-22l38-78z"/>
    <path fill="#3fc98e" stroke-width="3.500" d="M68 120q17-10 33 0t33 0l22 44c5 11-2 22-14 22H60c-12 0-19-11-14-22z"/>${flat('#2ba873', 'M132 128l22 38c3 9-3 18-12 18h-32c22-8 28-28 22-56z')}
    <circle cx="82" cy="150" r="9" fill="#a8f0cf" stroke-width="3"/><circle cx="110" cy="164" r="6" fill="#a8f0cf" stroke-width="3"/><circle cx="104" cy="138" r="5" fill="#a8f0cf" stroke-width="3"/>
    <path fill="#fff" d="M76 32h50v12H76z"/><circle cx="96" cy="18" r="6" fill="#3fc98e" stroke-width="3"/><circle cx="112" cy="6" r="4" fill="#3fc98e" stroke-width="3"/><path stroke="#fff" stroke-width="5" d="M94 54v30"/>`),

  screen: scene('#f0625d', disc('#f57d74'),
    `<g transform="rotate(-6 92 120)"><path fill="#2b3160" d="M26 88h126v82a8 8 0 0 1-8 8H34a8 8 0 0 1-8-8z"/><path fill="#fff" d="M26 88h126v22H26z"/><path fill="${K}" stroke="none" d="m40 110 14-22h18l-14 22zM76 110l14-22h18l-14 22zM112 110l14-22h18l-14 22z"/><path fill="#fff" d="m24 78 122-32 6 20L29 98z"/><path fill="${K}" stroke="none" d="m46 73 18-5 9 19-18 5zM82 63l18-4 9 18-18 5zM118 54l18-5 9 19-18 5z"/><path fill="#ffc83d" d="m78 128 28 16-28 16z"/></g>
    <g fill="#fff3c9" stroke-width="3.500"><circle cx="160" cy="92" r="14"/><circle cx="206" cy="92" r="14"/><circle cx="172" cy="76" r="14"/><circle cx="196" cy="74" r="14"/><circle cx="184" cy="92" r="15"/></g>
    <path fill="#fff" d="M144 100h78l-11 84h-56z"/><path fill="#e23b45" stroke="none" d="M158 102h12l3 80h-9zM177 102h12l-1 80h-10zM197 102h12l-7 80h-9z"/><path d="M144 100h78l-11 84h-56z"/>`),

  anime: scene('#ff9ec4', flat('#ffb6d3', 'M120 100 0 20V0h40zM120 100 90 0h50zM120 100 190 0h50v10zM120 100l120-30v50zM120 100l120 70v30h-30zM120 100l30 100h-50zM120 100 40 200H0v-20zM120 100 0 130V80z'),
    `<path fill="#3f56d8" d="M64 204c0-26 20-36 56-36s56 10 56 36z"/><path fill="#fff" d="m98 168 22 24 22-24z"/><path fill="#f3bd95" d="M106 146h28v26l-14 12-14-12z"/>
    <path fill="#ffd9b8" d="M74 86h92v26c0 28-24 50-46 50s-46-22-46-50z"/>
    <path fill="#fff" stroke-width="3.500" d="M84 104q14-10 28 0v12q-14 14-28 0zM128 104q14-10 28 0v12q-14 14-28 0z"/><ellipse cx="99" cy="110" rx="8" ry="11" fill="#3f56d8" stroke-width="3"/><ellipse cx="141" cy="110" rx="8" ry="11" fill="#3f56d8" stroke-width="3"/><path stroke="#fff" stroke-width="5" d="M96 105h.1M138 105h.1"/>
    <path d="M82 94l30 4M158 94l-30 4M110 142q12 8 22-2"/><path stroke="#f08a78" d="M82 130h8M150 130h8"/>
    <path fill="#ffc83d" d="M66 104 44 92l16-8-26-20 28-2-16-28 32 10 2-30 24 20 18-26 14 28 26-18-2 28 32-8-16 26 28 4-26 18 16 10-22 10-6-20-14 6-6-12-16 10-10-12-16 12-10-10-8 10-10-6z"/>
    <path stroke="#e39f1c" d="m92 48 8 18M124 38v22M154 50l-8 16"/>`),

  games: scene('#6a5be0', flat('#7d6fea', 'M20 20h20v20H20zM40 40h20v20H40zM200 20h20v20h-20zM180 40h20v20h-20zM20 160h20v20H20zM200 160h20v20h-20zM110 14h20v20h-20z'),
    `<path stroke-width="5" d="M120 72c0-24 24-14 24-36"/><path fill="#c9cfe6" d="M62 66h34v14H62zM144 66h34v14h-34z"/>
    <path fill="#fff" d="M72 74h96c30 0 42 22 48 56 5 28-2 46-18 46-18 0-24-28-42-28H84c-18 0-24 28-42 28-16 0-23-18-18-46 6-34 18-56 48-56z"/>${flat('#d9ddee', 'M198 174c15 0 21-17 17-43-3-18-8-32-15-42 6 30 4 50-10 54-12 3-22-4-34-4H84c-12 0-22 7-34 4-8-2-12-10-13-20-6 14-15 51 5 51 16 0 24-28 42-28h72c18 0 24 28 42 28z')}
    <path fill="${K}" stroke-width="2" d="M66 90h12v12h12v12H78v12H66v-12H54v-12h12z"/>
    <circle cx="168" cy="92" r="8" fill="#ffc83d" stroke-width="3"/><circle cx="184" cy="108" r="8" fill="#f04a4a" stroke-width="3"/><circle cx="168" cy="124" r="8" fill="#3fc98e" stroke-width="3"/><circle cx="152" cy="108" r="8" fill="#4aa8e8" stroke-width="3"/><path stroke-width="6" d="M108 100h6M126 100h6"/>
    <path d="M72 74h96c30 0 42 22 48 56 5 28-2 46-18 46-18 0-24-28-42-28H84c-18 0-24 28-42 28-16 0-23-18-18-46 6-34 18-56 48-56z"/>`),

  food: scene('#53c2b4', disc('#72d0c4'),
    `<path stroke="#fff" stroke-width="5" d="M84 48c-10-10 10-16 0-30M120 40c-10-10 10-16 0-30M156 48c-10-10 10-16 0-30"/>
    <path fill="#ffcf5c" d="M40 142c4-46 40-66 80-66s76 20 80 66z"/>${flat('#eeb03a', 'M150 82c28 10 44 30 48 58h-40c10-20 6-42-8-58z')}
    <path stroke="#fff3c9" d="M58 128l8-5M74 108l8 3M178 122l7 5M90 134l9-3M150 134l8-4M66 142l5-3"/>
    <path fill="#b5622d" d="M92 116c-8-24 10-46 34-44 20 2 32 20 26 38-5 16-22 22-34 18-8-2-10 4-16 4-6 0-8-8-10-16z"/>${flat('#96491c', 'M150 108c-5 14-20 19-31 16 14-6 24-18 24-38 7 6 10 14 7 22z')}<path stroke="#e39a5e" stroke-width="5" d="M106 98c2-8 8-12 14-13"/><path fill="#fff" d="m96 122-16 10c-8-4-14 4-8 9-1 8 9 9 12 2l18-11z"/>
    <path fill="#f04a4a" stroke-width="3" d="M160 128a11 11 0 1 1 22 0 11 11 0 0 1-22 0z"/><path fill="#4fae68" stroke-width="3" d="M136 132c2-10 12-12 18-8-2 8-10 12-18 8z"/>
    <path fill="#fff" d="M18 142h204c-6 26-28 40-54 40H72c-26 0-48-14-54-40z"/>${flat('#d5dcec', 'M218 146c-7 22-27 34-50 34H72c-8 0-16-2-23-5 70 4 130 0 169-29z')}<path stroke="#1f3fd6" d="M46 160h.1M66 166h.1M88 169h.1M110 170h.1M132 170h.1M154 168h.1"/>`),

  cars: scene('#8fd0f5', disc('#ffe08a', 188, 48, 24) + flat('#f3c77c', 'M0 130q60-44 130-14t110-10v94H0z'),
    `<path d="M-4 130q64-44 134-14t114-10"/><path stroke="none" fill="#e3ad58" d="M0 168q120-14 240 0v32H0z"/>
    <path fill="#e23b45" d="M24 154v-38c0-6 4-9 10-10l28-4 22-34c2-4 6-6 11-6h82c6 0 10 3 11 8l8 32c12 2 20 6 20 16v36z"/>${flat('#b92835', 'M26 134h188v18H26z')}
    <path fill="#d8f1ff" d="M76 100 95 72h28v28zM134 72h36l7 28h-43z"/><path stroke="#fff" d="m92 92 10-14M146 92l8-12"/>
    <path fill="#c9cfe6" d="M92 52h82v10H92zM12 142h34v14H12zM200 142h26v14h-26z"/><path fill="#ffe08a" d="M24 116h14v12H24zM208 114h8v14h-8z"/><path stroke-width="5" d="M136 112h10"/><path d="M128 62v72"/>
    <path fill="#c9cfe6" d="M216 96h12v36h-12z"/>
    <circle cx="68" cy="156" r="25" fill="${K}"/><circle cx="68" cy="156" r="11" fill="#c9cfe6"/><circle cx="174" cy="156" r="25" fill="${K}"/><circle cx="174" cy="156" r="11" fill="#c9cfe6"/>`),

  riddles: scene('#f7a14a', disc('#fbb769'),
    `<path fill="#fff" d="M130 18h76a16 16 0 0 1 16 16v44a16 16 0 0 1-16 16h-38l-24 20 2-20h-16a16 16 0 0 1-16-16V34a16 16 0 0 1 16-16z"/><path stroke="#1f3fd6" stroke-width="9" d="M182 42c-4-10-26-10-26 4 0 12 16 8 14 20"/><path stroke="#1f3fd6" stroke-width="10" d="M170 80h.1"/>
    <path stroke-width="15" d="M50 104c-34-8-38 44-2 56"/><path stroke="#ffc83d" stroke-width="7" d="M50 104c-34-8-38 44-2 56"/>
    <path fill="#ffc83d" d="M96 112c14 2 22-8 40-10l10 6c-14 4-24 24-46 30z"/>
    <path fill="#ffc83d" d="M56 92h42l-4 20c20 14 24 40 10 72H50c-14-32-10-58 10-72z"/>${flat('#e39f1c', 'M92 114c18 14 22 38 10 68H84c14-24 16-46 4-68z')}<path d="M60 112h34M46 146h62"/><path fill="#ffc83d" d="M54 92c2-16 12-18 16-34h14c4 16 14 18 16 34z"/><circle cx="77" cy="50" r="8" fill="#ffc83d"/><path stroke="#fff0b8" stroke-width="6" d="M58 132c1-6 4-9 7-12"/><path fill="${K}" d="M46 184h62"/>`),
};
