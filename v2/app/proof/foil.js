// Coordinates are local design units, with a 400 x 584 pouch.
// The crimp and the front web share one torn boundary until the last fibre breaks.
const clamp = x => Math.max(0,Math.min(1,x));
const smooth = (a,b,t) => { const x=clamp((t-a)/(b-a));return x*x*(3-2*x); };
const {sin,cos,exp,pow,PI}=Math;
function ramp(c,x,y,u,v,values){
  const g=c.createLinearGradient(x,y,u,v);
  values.forEach(([p,color])=>g.addColorStop(p,color));
  return g;
}
function polygon(c,points,fill){
  c.beginPath();
  for(const [x,y] of points)c.lineTo(x,y);
  c.closePath();c.fillStyle=fill;c.fill();
}
const chrome=[[0,"#494b55"],[.05,"#f2fcff"],[.12,"#9298a9"],[.24,"#fff"],[.31,"#acb0ba"],[.49,"#54596a"],[.61,"#e7ebf5"],[.7,"#fff"],[.79,"#858896"],[.95,"#f3f7ff"],[1,"#5f646b"]];

// Paint the tube back to front, with a brushed metal reflection across its normal.
function sculpture(c,n,accent,ink){
  const lobes=[3,4,5,6,3,5,7][n%7],phase=n*2.39996;
  const turns=lobes%2 && n%3!==2 ? 2 : 1;
  const radius=turns===2?33:30-lobes;
  const point=t=>{
    const a=t*turns+phase-PI*.5,b=lobes*t;
    const r=100+(turns===2?35:26+6*sin(phase))*cos(b);
    return [200+1.09*r*cos(a),250+.88*r*sin(a),sin(b+phase*.2)];
  };
  const strip=document.createElement("canvas");strip.width=184;strip.height=18;
  const pen=strip.getContext("2d");
  if(!pen)return;
  pen.fillStyle=ramp(pen,0,0,184,0,[[0,"#fff"],[.022,accent],[.07,"#080912"],[.17,ink],[.23,accent],[.32,"white"],[.38,"#bdd3ff"],[.44,ink],[.46,"#151527"],[.61,"#040511"],[.69,ink],[.73,accent],[.76,"#fff"],[.78,accent],[.92,ink],[.99,"#121328"],[1,"white"]]);
  pen.fillRect(0,0,184,18);
  const segments=[];
  for(let j=0;j<900;j++){
    const t=j*2*PI/900,[x,y,z]=point(t),[u,v]=point(t+.001);
    const a=Math.atan2(v-y,u-x)-PI/2;
    segments.push({x,y,z,a,w:radius*(1+.23*z+.14*cos(t*lobes*2))});
  }
  segments.sort((a,b)=>a.z-b.z);
  c.save();
  for(const {x,y,z,a,w} of segments){
    c.setTransform(2*cos(a),2*sin(a),-2*sin(a),2*cos(a),2*x,2*y);
    c.drawImage(strip,-w,-4,w*2,8);
    c.fillStyle="rgba(4,4,20,"+(.23*(1-z)) +")";c.fillRect(-w,-4,w*2,8);
  }
  c.restore();
}

// Print once at high resolution. A seeded pattern keeps the same creases throughout a pull.
export function foilStock(set,number,svg){
  const [name,edition,accent,ink]=set;
  const stock=document.createElement("canvas");
  stock.width=800;stock.height=1168;
  const c=stock.getContext("2d");
  if(!c)return null;
  c.scale(2,2);
  const art=new Image();
  function print(){
    let seed=38+number;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
    const type=(s,x,y,size,color,font="Anton, Impact, sans-serif")=>{
      c.fillStyle=color;c.font=size+"px "+font;c.fillText(s,x,y);
    };
    const silver=ramp(c,0,0,400,40,chrome);
    box(0,0,400,584,silver);
    c.save();c.beginPath();c.rect(3,32,394,520);c.clip();
    const no=String(number+1).padStart(2,"0");
    const black="#080a13", pearl="#effbff";
    const sky=c.createRadialGradient(193,252,0,201,254,246);
    sky.addColorStop(0,accent);sky.addColorStop(.42,ink);sky.addColorStop(.83,"#131423");sky.addColorStop(1,black);
    box(0,30,400,526,sky);
    c.save();c.translate(200,255);c.rotate(-.36);
    for(let i=0;i<26;i++){
      c.beginPath();c.ellipse(0,0,136+7*i,105+5*i,.018*i,0,2*PI);
      c.strokeStyle=i%6?"#ffffff36":accent+"90";c.lineWidth=i%6?.65:1.4;c.stroke();
    }
    c.restore();
    for(let i=0;i<190;i++){
      const w=random()**4*2+.4;
      box(random()*400,90+random()*324,w,w,"#ffffffba");
    }
    // A different over/under chrome sculpture is projected for every edition.
    sculpture(c,number,accent,ink);
    for(const [x,y,r] of [[314,156,26],[65,326,17],[333,308,9]]){
      const halo=c.createRadialGradient(x,y,0,x,y,r);
      halo.addColorStop(0,"white");halo.addColorStop(1,"#ffffff00");
      box(x-r,y-r,2*r,2*r,halo);
      polygon(c,[[x,y-r*1.3],[x+2,y-2],[x+r,y],[x+2,y+2],[x,y+r*1.3],[x-2,y+2],[x-r,y],[x-2,y-2]],"#fff");
    }
    const block=(word,x,y,w,h,fill)=>{
      c.save();c.translate(x,y);c.transform(1,0,-.11,1,0,0);
      c.font=h+"px Anton, Impact, sans-serif";c.scale(w/c.measureText(word).width,1);
      c.lineJoin="round";c.strokeStyle=black;c.lineWidth=7;c.strokeText(word,0,2);
      c.fillStyle=ink;c.fillText(word,0,3);c.fillStyle=fill;c.fillText(word,0,0);c.restore();
    };
    block("LOCKER",28,105,136,52,silver);
    type("COLLECTOR SERIES",196,81,15,pearl,"monospace");
    type("Nº "+no+"  /  76",233,103,16,accent,"monospace");
    box(28,116,344,1,"#ffffffaa");
    const metal=ramp(c,0,-92,0,5,[[0,pearl],[.28,accent],[.48,pearl],[.5,ink],[.65,accent],[1,pearl]]);
    block(name.toUpperCase(),30,467,331,103,metal);
    box(31,478,338,2,accent);
    type(edition.toUpperCase(),32,508,25,pearl);
    type("10 PRINTS + 2 INSERTS",33,531,15,accent,"monospace");
    for(let x=289;x<366;){let w=1+random()*3;box(x,491,w,37,pearl);x+=w+random()*3+1}
    // Tapered folds create discontinuities in the softbox reflections.
    for(let i=0;i<10;i++){
      const x=i*43+random()*18,w=11+random()*25;
      const shading=ramp(c,x,44,x+w,44+w*.04,[[0,"#0000"],[.35,"#0002"],[.44,"#ffffff36"],[.66,"#fff1"],[1,"#fff0"]]);
      box(0,32,400,520,shading);
    }
    c.restore();
    for(const y of [0,550]){
      for(let x=0;x<400;x+=4){
        box(x,y,1,34,"#10101c78");box(x+1,y,1.2,34,"#fff9");
      }
      for(let j=0;j<3;j++){
        const line=y+(y?j*3:33-j*3);
        box(0,line,400,1,"#0008");box(0,line+1,400,1,"#fff8");
      }
    }
    // Fine, tapering stress lines run inward from the heat seals and folded edges.
    for(let j=0;j<142;j++){
      c.save();
      const edge=j%4,dist=random();
      if(edge<2){c.translate(400*dist,edge?550:34);c.rotate(edge?PI:0)}
      else{c.translate(edge===2?0:400,34+dist*516);c.rotate(edge===2?-PI/2:PI/2)}
      const h=8+pow(random(),2)*69,w=1+random()*5,offset=(random()-.5)*h;
      const alpha=.05+random()*.24;
      polygon(c,[[0,0],[w,0],[offset,h]],ramp(c,0,0,0,h,[[0,"rgba(255,255,255,"+alpha+")"],[1,"#fff0"]]));
      polygon(c,[[-w,0],[0,0],[offset,h]],ramp(c,0,0,0,h,[[0,"#0006"],[1,"#0000"]]));
      c.restore();
    }
    for(const side of [0,400]){
      const w=side?-1:1;
      box(0,34,400,516,ramp(c,side,0,side+w*39,0,[[0,"#0008"],[.12,"#fff8"],[.21,"#0008"],[.31,"#fff4"],[.59,"#0003"],[1,"#0000"]]));
    }
  }
  // The existing SVG supplies the small series stamp after decode.
  art.onload=()=>{c.drawImage(art,352,67,31,29)};
  const vector=svg.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="800" height="700" ')
    .replaceAll("currentColor",accent).replaceAll("var(--deep)",ink);
  art.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(vector);
  print();
  return {stock,art};
}

// Draw the lifted seal as connected cross sections. Integrating the tangent
// backwards from the moving tear keeps the ribbon length constant as it curls.
function ribbon(c,fraction,release,t,edge){
  if(release>=1)return;
  const end=400*fraction;
  let x=end,y=0;
  c.save();
  c.translate(400+335*release,-220*release+95*release*release);
  c.rotate(1.65*release);c.translate(-400,0);
  function section(s){
    const d=end-s;
    const angle=(.44+.38*cos(d*.019+t*2)+.24*sin(.037*d))*smooth(0,37,d)+release*sin(d*.028)*.48;
    const twist=(.32+sin(d*.018+t*2)*.92)*smooth(0,91,d)+release*1.65;
    const width=edge(s)*cos(twist);
    const k=(.52+.33*sin(d*.058-t*3)+.14*cos(d*.11)+.10*cos(s*PI/2));
    return {angle,twist,k,top:[x,y],bottom:[x-sin(angle)*width,y+cos(angle)*width]};
  }
  let last=section(end);
  for(let s=end;s>0;s-=2){
    const len=Math.min(2,s);
    x-=len*cos(last.angle);y-=len*sin(last.angle);
    const p=section(s-len);
    const v=Math.round(55+185*clamp(p.k));
    const shine="rgb("+v+","+(v+3)+","+(v+9)+")";
    polygon(c,[last.top,p.top,p.bottom,last.bottom],shine);
    c.strokeStyle=shine;c.lineWidth=1.1;c.stroke();
    c.strokeStyle=s%4<2?"#fff7":"#0004";c.lineWidth=.9;
    c.beginPath();c.moveTo(...p.top);c.lineTo(...p.bottom);c.stroke();
    c.strokeStyle="#fffd";c.beginPath();c.moveTo(...p.bottom);c.lineTo(...last.bottom);c.stroke();
    last=p;
  }
  c.restore();
}

export function drawFoil(c,stock,time,amount,reverse=false){
  const w=c.canvas.width;
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,c.canvas.height);
  c.setTransform(w/800,0,0,w/800,w/4,w*.36);
  const t=time/1000,cut=amount*400;
  const release=smooth(1.32,1.97,t);
  const open=smooth(1.19,1.92,t);
  const crumple=smooth(1.86,2.68,t);
  const strain=sin(PI*amount);
  const edge=x=>48+sin(x*.067)*2+sin(x*.415)*1.5+sin(x*.941)*1.3+.9*sin(x*1.7);
  const at=x=>reverse?400-x:x;
  const lip=x=>{
    const d=at(x);
    const tension=exp(-pow((d-cut+21)/47,2));
    return edge(d)+smooth(0,18,cut-d)*(6+strain*13*tension+open*(12+14*sin(x/400*PI)))+crumple*13*sin(x*.05);
  };
  c.save();
  c.beginPath();
  for(let x=0;x<=400;x+=2)c.lineTo(x,lip(x));
  c.lineTo(400,600);c.lineTo(0,600);c.closePath();c.clip();
  // The front web bows under load and buckles as the rigid cards leave it.
  const lift=x=>sin(PI*x/400)*(3*strain+crumple*(12*sin(x*.048+t*4)-22));
  for(let x=0;x<400;x+=4){
    const dy=lift(x);
    c.drawImage(stock,x*2,0,8,1168,x,dy,4.3,584);
  }
  c.globalCompositeOperation="source-atop";
  const shift=184+115*sin(2.3*t)+52*strain;
  c.fillStyle=ramp(c,shift-215,184,shift+212,323,[[0,"#fff0"],[.11,"#0002"],[.25,"#ffffff05"],[.38,"#96cfff22"],[.44,"#fcfaff5e"],[.50,"#fdbbf12b"],[.59,"#fff0"],[.8,"#0003"],[1,"#fff1"]]);
  c.fillRect(0,0,400,600);
  for(let i=0;i<6;i++){
    const x=at(cut)+20*(i-3),y=lip(x),dx=(i-2.5)*48;
    c.globalAlpha=strain*(.38+.14*sin(i*4));
    polygon(c,[[x-17,y],[x,y],[x+dx,y+164]],ramp(c,0,y,0,y+164,[[0,"#fff9"],[1,"#fff0"]]));
    polygon(c,[[x,y],[x+10,y],[x+dx,y+164]],ramp(c,0,y,0,y+164,[[0,"#000b"],[1,"#0000"]]));
  }
  c.restore();
  // Metallic inner lip, with an occlusion shadow against the stack.
  c.save();c.beginPath();
  for(let x=0;x<=cut;x+=2)c.lineTo(at(x),lip(at(x)));
  c.shadowBlur=12;c.shadowColor="#000d";c.shadowOffsetY=-5;
  c.lineWidth=2.6;c.strokeStyle=ramp(c,0,0,400,0,chrome);c.stroke();c.restore();
  c.save();
  if(reverse){c.translate(400,0);c.scale(-1,1)}
  if(cut<400){
    c.save();c.beginPath();c.moveTo(cut,0);c.lineTo(400,0);
    for(let x=400;x>=cut;x-=2)c.lineTo(x,edge(x)+1);
    c.lineTo(cut,edge(cut)+1);c.closePath();c.clip();
    c.drawImage(stock,0,0,400,584);c.restore();
  }
  if(cut>0)ribbon(c,amount,release,t,edge);
  c.restore();
}

export {smooth};
