(() => {
  document.addEventListener("pointerdown", e => {
    const mode=document.documentElement.dataset;
    if(!e.isPrimary || e.button!==0 || mode.motion==="true" || mode.lite==="true" ||
       (mode.effects!=="true" && matchMedia("(prefers-reduced-motion: reduce)").matches) ||
       !Element.prototype.animate)return;
    const dot=document.createElement("i");
    dot.setAttribute("aria-hidden","true");
    const layer=e.target.closest("dialog[open]") || document.body;
    dot.style.cssText="position:fixed;pointer-events:none;border-radius:50%;background:#fff9;border:1px solid white;box-shadow:0 0 4px #0005;width:14px;height:14px;z-index:2147483647";
    layer.append(dot);
    dot.style.left=e.clientX-7+"px";
    dot.style.top=e.clientY-7+"px";
    const anim=dot.animate([{transform:"scale(.45)",opacity:.95},{transform:"scale(2.9)",opacity:0}],{duration:410,easing:"ease-out"});
    anim.oncancel=anim.onfinish=()=>dot.remove();
  },{capture:true,passive:true});
})();
