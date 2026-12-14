// Coordinates are in CSS pixels so the bulbs keep their proportions on narrow screens.
function winterStrand(width,mode){
  const w=Math.max(240,Math.round(width)),spans=Math.max(1,Math.round(w/365));
  const span=w/spans,per=Math.max(4,Math.round(span/47));
  const colours=mode==='warm'?['#ffbc52','#ffdc90']:['#ff4145','#ffc460','#34dda0','#ffd485','#6eaaff','#ffb74b'];
  let defs='',wire='',lights='';
  for(const [i,c] of colours.entries()){
    defs+='<radialGradient id="lamp'+i+'" cx=".42" cy=".52" r=".57"><stop stop-color="#ffffe0"/><stop offset=".3" stop-color="#fff3cb"/><stop offset=".74" stop-color="'+c+'"/><stop offset="1" stop-color="'+c+'" stop-opacity=".53"/></radialGradient>'+
      '<radialGradient id="halo'+i+'"><stop stop-color="'+c+'" stop-opacity=".83"/><stop offset=".32" stop-color="'+c+'" stop-opacity=".28"/><stop offset="1" stop-color="'+c+'" stop-opacity="0"/></radialGradient>';
  }
  for(let s=0;s<spans;s++){
    const start=s*span,sag=s%2?13:16;
    wire+='M'+start+' 2q'+span/2+' '+sag*2+' '+span+' 0';
    for(let j=0;j<per;j++){
      const t=(j+.5)/per,k=s*per+j,i=k%colours.length;
      const x=(start+span*t).toFixed(1),y=(2+4*sag*t*(1-t)).toFixed(1);
      const tilt=Math.round(9*Math.sin(37*k)+6*(.5-t)),drop=3+(k*7)%6;
      lights+='<g transform="translate('+x+' '+y+') rotate('+tilt+')">'+
        '<path d="M0 -1v'+(drop+1)+'" stroke="#101813" stroke-width="2.4"/>'+
        '<g transform="translate(0 '+drop+')">'+
        '<circle class="winterGlow" style="animation-delay:-'+(k*1.37%6).toFixed(2)+'s" cy="13" r="30" fill="url(#halo'+i+')"/>'+
        '<path d="M-3 5C-5 10-6 15-1 21Q0 22 1 21C6 15 5 10 3 5Z" fill="url(#lamp'+i+')" stroke="'+colours[i]+'" stroke-width=".65"/>'+
        '<path d="M-2.5 8q-1.6 4-.6 6" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="1.1" stroke-linecap="round"/>'+
        '<path d="M-1 7L0 16 1 7" fill="none" stroke="#fffbd4" stroke-width=".7"/>'+
        '<rect x="-3.6" width="7.2" height="6.8" rx="1.6" fill="url(#socket)"/>'+
        '<path d="M-3.7 2h7.4M-4 5h8" stroke="#0c1915" stroke-width="1.1"/></g></g>';
    }
  }
  return '<svg viewBox="0 0 '+w+' 56" width="100%" height="56" preserveAspectRatio="none" aria-hidden="true" focusable="false">'+
    '<defs><linearGradient id="socket"><stop stop-color="#0b1613"/><stop offset=".35" stop-color="#718075"/><stop offset=".6" stop-color="#243a33"/><stop offset="1" stop-color="#06110e"/></linearGradient>'+defs+'</defs>'+
    '<g fill="none"><path d="'+wire+'" transform="translate(0 2)" stroke="#000" opacity=".4" stroke-width="4"/><path d="'+wire+'" stroke="#0a1713" stroke-width="3"/><path d="'+wire+'" stroke="#597368" stroke-width=".85" stroke-dasharray="4 2"/></g>'+lights+'</svg>';
}
function installWinter(){
  const root=document.documentElement,art=document.querySelector('.entryArt');
  const strip=document.createElement('div');strip.className='winterStrand';strip.setAttribute('aria-hidden','true');
  (art||document.body).prepend(strip);
  let last='',mode='off';
  function draw(){
    const width=strip.clientWidth;
    if(!width||mode==='off'||last===mode+width)return;
    last=mode+width;strip.innerHTML=winterStrand(width,mode);
  }
  function apply(prefs){
    mode=['off','warm','classic'].includes(prefs.festive)?prefs.festive:'classic';
    root.dataset.winter=mode;
    root.classList.toggle('winterStill',!!prefs.battery||!!prefs.still||['minimal','off'].includes(prefs.motion)||prefs.twinkle===false);
    strip.hidden=mode==='off';draw();
  }
  let options={};
  try{options=JSON.parse(localStorage.getItem('locker2.options'))||{};}catch{}
  apply(options);
  if(typeof ResizeObserver==='function')new ResizeObserver(draw).observe(strip);
  else window.addEventListener('resize',draw);
  return apply;
}
const winterTheme=installWinter();
