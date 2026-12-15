// Decorative wall mounts. No device or media APIs.
module.exports = ["west","east"].map(id=>`<svg aria-hidden="true" class="guard9 ${id}" viewBox="0 0 222 158">
<defs>
<linearGradient id="${id}shell" x2="0" y2="1"><stop stop-color="#fff"/><stop offset=".25" stop-color="#eef2f4"/><stop offset=".56" stop-color="#a4afb9"/><stop offset=".9" stop-color="#596372"/><stop offset="1" stop-color="#d9dbdf"/></linearGradient>
<radialGradient id="${id}glass" cx=".35" cy=".28"><stop stop-color="#a7deea"/><stop offset=".18" stop-color="#4b688b"/><stop offset=".56" stop-color="#191929"/><stop offset=".89" stop-color="#070c11"/><stop offset="1" stop-color="#414157"/></radialGradient>
</defs>
<g fill="url(#${id}shell)" stroke="#515864">
<rect x="-9" y="0" width="37" height="88" rx="9"/><path d="M21 22L78 27V61L21 69Z"/><circle cx="65" cy="43" r="22"/><circle cx="65" cy="43" r="8" fill="#242931"/>
<path d="M7 10h10M7 78h10" stroke-width="3"/>
<g class="barrel9"><g transform="rotate(28 78 49)">
<rect x="53" y="9" width="130" height="83" rx="25"/><path d="M73 13V88M81 13V88" opacity=".6"/>
<path d="M50 45Q48 2 76 2H185Q206 3 210 35L170 27Z"/>
<ellipse cx="173" cy="51" rx="31" ry="41" stroke-width="3" fill="#12171c"/>
<ellipse cx="174" cy="51" rx="25" ry="34" fill="#0a0c10" stroke="#757e85" stroke-dasharray="1 3" stroke-width="5"/>
<ellipse cx="175" cy="51" rx="19" ry="26" stroke-width="4" fill="url(#${id}glass)"/>
<ellipse cx="175" cy="51" rx="10" ry="14" fill="#060712" stroke="#496484"/>
<ellipse cx="169" cy="42" rx="4" ry="6" fill="white" opacity=".63"/>
<path d="M147 32Q166 2 202 37L155 73Z" fill="#cdf4ff" stroke="none" opacity=".1"/>
<path d="M98 60h25m-25 4h25m-25 4h25" stroke-width="2"/>
<circle cx="134" cy="60" r="3.2" fill="#fa5240" stroke="#491e22"/></g></g></g></svg>`).join("");
