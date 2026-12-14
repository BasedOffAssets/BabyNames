const foilStyles={
 'Cosmos Holo':['#8883ff','repeating-radial-gradient(circle at 29% 32%,#6861f5 0 3px,#cafdfa 4px,#20276a 6px 16px)'],
 'Cracked Ice':['#69e1ef','repeating-conic-gradient(from 12deg at 63% 15%,#e7ffff 0deg,#4b90cf 9deg,#b5edff 14deg,#f5ffff 16deg)'],
 'Gold Etched':['#edb649','repeating-linear-gradient(123deg,#966120 0px,#ffdf78 2px,#ffffca 3px,#b78828 5px)'],
 'Black Diamond':['#727987','repeating-conic-gradient(from 45deg,#0a0a10 0 25%,#5a6077 25% 50%)'],
 'Rainbow Secret':['#fa9def','repeating-linear-gradient(127deg,#ff9898,#ffff9d 5px,#9bfbb1 11px,#86e3ff 17px,#d195ff 23px,#ff9898 28px)'],
 'Reverse Holo':['#a3dfff','conic-gradient(#93faf9,#ac88ff,#fff,#f188c5,#a7f8ff)'],
 Platinum:['#e2e5ed','repeating-linear-gradient(7deg,#767e89 0px,#bbc3d1 1px,#f7faff 2px,#d5d6d9 3px)'],
 'Manga Edition':['#eeeeee','repeating-conic-gradient(at 50% 35%,#181820 0deg 1deg,#fff 1deg 6deg)'],
 'Ghost Rare':['#f8fcff','linear-gradient(148deg,#c6d9ff,#fff,#aec4f3,#fae5ff)']
};
const editionCSS=`
.vaultSlab .shell{box-shadow:inset 1.2cqw 1cqw 1.5cqw #fffe, inset -1.4cqw -1.5cqw 1cqw #8296b566,0 1.2cqw #a1acba,0 1.7cqw #525964,0 4cqw 8cqw #0008;backdrop-filter:blur(1.6px)}
.vaultSlab .shell:after{content:'';position:absolute;inset:1.15%;pointer-events:none;border-radius:inherit;border:1px solid #ffffff8f;box-shadow:inset 0 0 .6cqw #fff8;opacity:.65;background:radial-gradient(circle at var(--fleck) 72%,#fff9 0 .13cqw,transparent .25cqw),linear-gradient(106deg,transparent 88%,#ffffff2a 89%,transparent 90%)}
.vaultSlab .backPrint{background:repeating-radial-gradient(ellipse at 50% 50%,#272536 0 .45cqw,#464262 .55cqw,#171425 .69cqw);color:#fff}
.vaultSlab.newFoil .stock:after{background-image:var(--metal);background-size:145% 145%;mix-blend-mode:soft-light;opacity:.84}
.vaultSlab[data-finish="Black Diamond"] .stock:after,.vaultSlab[data-finish="Black Diamond"] .sleeve{background-size:8cqw 12cqw}
.vaultSlab[data-finish="Reverse Holo"] .stock:after{display:none}
.vaultSlab[data-finish="Reverse Holo"] .land{background-image:var(--metal)}
.vaultSlab[data-finish="Manga Edition"] .land{background:var(--metal)}
.vaultSlab[data-finish="Manga Edition"] .portrait{filter:grayscale(1) contrast(1.35)}
.vaultSlab[data-finish="Ghost Rare"] .portrait{opacity:.28;filter:grayscale(1) brightness(1.7)}
.vaultSlab[data-finish="Gold Etched"] .nameplate{text-shadow:0 .35cqw #ffe5a3,0 -.22cqw #241101}
.vaultSlab[data-finish="Cosmos Holo"] .stock:after{background-size:22cqw 26cqw}
.arcPano{display:flex;gap:0;overflow:auto;align-items:center;padding:18px 0}
.arcPano .vaultSlab{flex:1 0 145px;width:auto;min-width:0;margin:0}
.arcPano .vaultSlab .land{background-image:var(--wide);background-size:var(--span) 100%;background-position:var(--place) 0}
`;
function cardExtras(frame,ctx){
  const {el,button,group,input,field,opened,serial,chosen,finish,title,download,tell,draw,Locker,card,fits,book,box,vista}=ctx;
  const grade=input('text',opened?.grade||'GEM MT','Grade label');grade.maxLength=10;
  const edition=opened?.edition||crypto.randomUUID().split('-')[0].toUpperCase();
  const pano=el('div','arcPano');
  const light=e=>{
    if(!Locker.motion.full())return;
    const node=frame.querySelector('.vaultSlab');if(!node)return;
    const x=Math.max(0,Math.min(100,50+(e.gamma||0)*1.7));
    node.style.setProperty('--gx',x+'%');node.style.setProperty('--gy',Math.min(100,Math.abs(e.beta||0))+'%');node.style.setProperty('--glint',100-x+'%');
  };
  let watching=false,disposed=false;
  const tilt=button('Enable tilt',async()=>{
    if(watching){window.removeEventListener('deviceorientation',light);watching=false;tilt.textContent='Enable tilt';return;}
    try{
      if(!window.DeviceOrientationEvent||!Locker.motion.full())throw Error();
      if(DeviceOrientationEvent.requestPermission&&await DeviceOrientationEvent.requestPermission()!=='granted')throw Error();
      if(disposed)return;
      window.addEventListener('deviceorientation',light);watching=true;tilt.textContent='Stop tilt';
    }catch{tell('Tilt needs a supported phone, sensor permission and Smooth or Cinematic motion.');}
  });
  grade.oninput=draw;
  const cert=button('Export certificate',()=>{
    const p=[...chosen][0];if(!p)return tell('Select a look.');
    const text=el('section');text.append(el('small','','LOCKER  /  PRIVATE COLLECTION'),el('h1','',title.value),el('p','',finish.value+' · '+grade.value),el('h2','',serial(p.values)+' / '+state.edition),el('p','','Local design record · decorative grade · no third-party authentication'));
    download('locker-'+state.edition+'.html','<!doctype html><meta charset=utf-8><title>Locker certificate</title><style>body{background:#10131c;color:#f6da9b;padding:6%;font:20px Georgia}section{border:5px double;padding:8%}h1{font-size:52px}</style>'+text.outerHTML);
  });
  const reveal=button('Reveal',()=>Locker.motion.play(frame,[{opacity:0,transform:'perspective(900px) rotateY(-76deg) scale(.72)'},{opacity:1,transform:'none'}],950));
  const build=button('Panoramic set',()=>{
    const set=book?[...chosen]:fits;
    if(set.length<3)return tell('Use three or more looks. Select them in Lookbook to control the order.');
    const wide=vista(serial(set[0].values),'#9778fc'),batch=set.slice(0,9);
    pano.replaceChildren();
    batch.forEach((p,i)=>{
      const n=card(p);n.style.setProperty('--wide',wide);n.style.setProperty('--span',batch.length*100+'%');n.style.setProperty('--place',i/(batch.length-1)*100+'%');
      pano.append(n);Locker.motion.play(n,[{opacity:0,translate:'0 30px'},{opacity:1,translate:'0 0'}],450+i*150);
    });
  });
  box.append(group(field('Grade',grade),tilt,reveal,...(book?[]:[cert]),build),pano);
  const state={grade,edition,stop(){disposed=true;window.removeEventListener('deviceorientation',light);}};return state;
}
const boothLayouts={strip:'Photo booth strip',football:'Player announcement',campaign:'Fashion campaign',cinema:'Movie poster',wallpaper:'Phone wallpaper',cutout:'Transparent portrait',stickers:'Sticker sheet',duo:'Duo poster'};
function paintBooth(c,layout,images,w,h,title,scale){
  const put=(pic,x,y,width,height,angle=0)=>{
    if(!pic)return;
    const k=Math.min(width/pic.width,height/pic.height)*scale;
    c.save();c.translate(x+width/2,y+height/2);c.rotate(angle);c.drawImage(pic,-pic.width*k/2,-pic.height*k/2,pic.width*k,pic.height*k);c.restore();
  };
  const label=(s,y,size,font='Arial',color='#fff')=>{
    c.textAlign='center';c.fillStyle=color;c.font='900 '+size+'px '+font;c.fillText(s,w*.5,h*y,w*.91);
  };
  c.save();
  if(layout==='cutout'){
    c.clearRect(0,0,w,h);
    if(images[0]){const pic=images[0],k=Math.min(w/pic.width,h/(pic.height*.46))*scale;
      c.drawImage(pic,(w-pic.width*k)/2,0,pic.width*k,pic.height*k);}
  }else if(layout==='stickers'||layout==='strip'){
    const strip=layout==='strip',cols=strip?1:3,rows=strip?3:4;
    if(strip){c.fillStyle='#fff8ef';c.fillRect(0,0,w,h);}else c.clearRect(0,0,w,h);
    const W=w/cols,H=h*(strip?.91:1)/rows;
    for(let i=0;i<rows*cols;i++){
      const x=i%cols*W,y=Math.floor(i/cols)*H;
      if(strip){c.fillStyle=['#c0b1fa','#ffc19f','#9ddebd'][i];c.fillRect(24,y+24,W-48,H-28);}
      c.shadowColor='#fff';c.shadowBlur=12;
      put(images[i%images.length],x+18,y+25,W-36,H-48,(i%3-1)*.095);
    }
    if(strip)label(title,.968,54,'monospace','#171820');
  }else if(layout==='duo'){
    put(images[0],0,h*.08,w*.54,h*.87);put(images[1],w*.46,h*.08,w*.54,h*.87);label(title,.15,w*.075);
  }else if(layout==='wallpaper'){
    put(images[0],0,h*.22,w,h*.76);
  }else{
    if(layout==='football'){
      c.fillStyle='#35ffa6';c.beginPath();c.moveTo(0,h*.35);c.lineTo(w,h*.09);c.lineTo(w,h*.38);c.lineTo(0,h*.65);c.fill();
      label('SIGNED',.23,w*.25);put(images[0],0,h*.08,w,h*.8);label(title,.9,w*.115);label('OFFICIAL ANNOUNCEMENT',.96,w*.032,'monospace');
    }else if(layout==='campaign'){
      c.strokeStyle='#ecdcc3';c.lineWidth=5;c.strokeRect(38,38,w-76,h-76);put(images[0],0,h*.18,w,h*.69);
      label(title,.15,w*.122,'Georgia','#ecdcc3');label('C O L L E C T I O N    /    0 1',.925,w*.027,'Georgia','#ecdcc3');
    }else{
      put(images[0],0,0,w,h*.82);label('A   L O C K E R   P R O D U C T I O N',.075,w*.027);
      label(title,.87,w*.115,'Georgia');label('C O M I N G    S O O N',.94,w*.032,'monospace','#ffce84');
    }
  }
  c.restore();
}
