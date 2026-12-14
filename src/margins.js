"use strict";

// All display pieces are public artwork, independent of wardrobe data.
module.exports = (covers) => `
<div class="marginArt kit" aria-hidden="true">
  <div class="kitShot">
    <div class="kitBackdrop">
      <svg viewBox="0 0 220 220" fill="none" stroke="#16161a" stroke-width="4" stroke-linejoin="round">
        <path d="M80 26L46 39 10 99 50 119 65 95 59 194Q110 203 161 194L155 95 170 119 210 99 174 39 140 26Q110 46 80 26Z" fill="var(--dye)"/>
        <path d="M80 26Q110 72 140 26Q110 37 80 26ZM18 87L55 106M165 106L202 87M60 182Q110 189 160 182" stroke-width="7"/>
        <path d="M47 40L65 95 69 156M173 40L155 95 151 156" opacity=".28" stroke-dasharray="3 3"/>
        <text x="110" y="83" text-anchor="middle" stroke="none" fill="#141416" style="font:italic 22px Anton">LOCKER</text>
        <text x="110" y="157" text-anchor="middle" stroke="none" fill="#141416" style="font:74px Anton">03</text>
      </svg>
    </div>
    <b>HOME KIT</b><small>LKR® / 03</small>
  </div>
  <div class="keychain"><div class="keyring"></div><div class="fob"><b>LOCKER</b><span>✦</span><small>STUDIO CLUB</small></div></div>
</div>
<div class="marginArt goods">
  <div class="sampleBook">
    <b>COLOUR INDEX</b>
    ${covers.map(([name,icon,,colour,,id])=>`<label for="edition${id}" style="--chip:${colour}"><span>${icon}</span>${name}<small>${id}</small></label>`).join("")}
  </div>
  <div class="shoe" aria-hidden="true">
    <svg viewBox="0 0 260 155" stroke="#151519" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
      <path fill="#fff" stroke="#fff" stroke-width="16" d="M17 113L24 43Q29 21 55 44L77 51 103 17Q113 6 121 23Q151 61 183 76L227 90Q251 97 246 123Q239 137 181 139L31 132Q11 130 17 113Z"/>
      <path fill="var(--dye)" d="M17 113L24 43Q29 21 55 44L77 51 103 17Q113 6 121 23Q151 61 183 76L227 90Q251 97 246 123L31 132Z"/>
      <path fill="#faf7ed" d="M24 54Q64 82 88 64L110 44 166 81 140 111 62 107 46 78 21 74Z"/>
      <path fill="#18181b" d="M75 51L106 22 181 75 163 93 112 55 95 68Z"/>
      <path d="M115 36L99 51M131 47L116 62M147 59L133 73M162 70L149 84" stroke="#fff" stroke-width="6"/>
      <path fill="#f9f7eb" d="M17 104Q42 98 118 109Q196 122 246 107L246 123Q239 137 181 139L31 132Q11 130 17 104Z"/>
      <path fill="none" d="M29 118L68 119M180 123L221 120M183 103Q190 91 206 88"/>
      <path fill="#16161a" stroke="none" d="M84 85Q104 82 111 66Q110 84 132 87Q111 88 105 103Q103 88 84 85"/>
    </svg>
    <b>SOLE CLUB ✳</b>
  </div>
</div>`;
