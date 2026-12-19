"use strict";
// This illustration and its controls use only fixed colours, never account state.
module.exports=`<button type="button" id="sampleOpen" class="sampleOpen">Explore a sample outfit ↗</button>
<dialog id="sample4" aria-label="Sample wardrobe">
<div class="sampleBody">
<div class="sampleTop"><b>Locker 4.0</b><button type="button" data-exit>Close</button></div>
<p>Sample · Private to this device</p>
<svg viewBox="0 0 260 360" role="img" aria-label="Sample character in a cap, hoodie and trainers">
<defs><linearGradient id="shade4"><stop stop-color="#fff" stop-opacity=".22"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".23"/></linearGradient></defs>
<ellipse cx="130" cy="342" rx="97" ry="8" fill="#09090a" opacity=".6"/>
<g stroke="#111118" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
<path d="M88 207L80 323H119L131 262L142 323H181L171 205Z" fill="#414657"/>
<path d="M83 311Q49 323 58 339H122L119 312ZM177 311Q211 323 202 339H138L141 312Z" fill="#f8f7ee"/>
<path d="M58 334H121M139 334H202M83 321L91 326M177 321L169 326" fill="none"/>
<g fill="#ac6547"><circle cx="60" cy="223" r="14"/><circle cx="200" cy="223" r="14"/></g>
<g id="sampleJacket" fill="#fffc00">
<path d="M95 130Q64 135 55 167L44 211L74 221L89 189L83 235Q128 243 177 235L171 189L186 221L216 211L205 167Q196 135 165 130Z"/>
<path d="M89 233L91 155L170 155L172 233Z" fill="url(#shade4)" stroke="none"/>
<path d="M108 194H152L164 217H96ZM111 145V177M149 145V172" fill="none"/>
<path d="M130 158Q52 140 84 109H176Q208 140 130 158Z"/></g>
<g fill="#c78260"><circle cx="72" cy="93" r="13"/><circle cx="188" cy="93" r="13"/><rect x="72" y="26" width="116" height="118" rx="53"/></g>
<path d="M75 86Q61 50 84 27Q134 -2 174 31Q201 50 185 85L166 61L155 73L131 52L113 66L98 54Z" fill="#292128"/>
<g fill="#fff"><ellipse cx="104" cy="92" rx="15" ry="16"/><ellipse cx="156" cy="92" rx="15" ry="16"/></g>
<g fill="#15131d"><circle cx="108" cy="94" r="8"/><circle cx="160" cy="94" r="8"/></g>
<path d="M93 72Q106 65 115 72M146 71Q157 65 168 72M126 102Q119 109 133 109" fill="none"/>
<path d="M110 116Q131 123 150 116Q128 144 110 116Z" fill="#fff"/>
<g id="sampleCap" fill="#9d91ff" transform="rotate(-7 130 48)">
<path d="M64 53Q67 6 125 6Q183 6 188 55Z"/><path d="M78 46Q153 35 214 56Q226 71 174 65L72 55Z"/>
<path d="M91 45Q103 18 128 8" fill="none" opacity=".32"/><path d="M135 18L128 30L136 29L132 39L148 24L140 25L144 18Z" fill="white" stroke-width="1"/></g>
</g></svg>
<div class="sampleTop"><button data-piece="0" type="button">Cap</button><button data-piece="1" type="button">Hoodie</button><button type="button" data-lock>Lock</button></div>
<div class="paints4"></div>
<div class="sampleTop"><button data-compare type="button">Compare</button><button type="button" data-keep>Keep local copy</button></div>
<p role="status">Nothing here changes Snapchat.</p></div></dialog>`;
