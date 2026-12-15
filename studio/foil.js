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

// Print once at high resolution. A seeded pattern keeps the same creases throughout a pull.
export function foilStock(set,number){
  const [name,edition,accent,ink]=set;
  const stock=document.createElement("canvas");
  stock.width=800;stock.height=1168;
  const c=stock.getContext("2d");
  if(!c)return null;
  c.scale(2,2);
  const art=new Image();
  const style=number%4;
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
    const ice="#8df4ff";
    box(0,30,400,526,ramp(c,0,32,400,550,[[0,black],[.5,ink],[1,black]]));
    if(art.naturalWidth && (style===0||style===2)){
      box(0,32,400,520,style===0?"#ffeb1a":accent);
      c.drawImage(art,8,86,384,349);
    } else if(art.naturalWidth && style===1){
      // Each print gets a stable crop and a secondary screen in its own ink.
      const width=Math.min(art.naturalWidth,art.naturalHeight*400/520);
      const height=width*520/400;
      const x=(art.naturalWidth-width)*.5;
      c.drawImage(art,x,(art.naturalHeight-height)/2,width,height,0,32,400,520);
    }
    box(0,32,400,520,ramp(c,0,32,0,552,[[0,"#050c24eb"],[.26,"#050c2400"],[.49,"#050c2400"],[.77,"#040b20d9"],[1,black]]));
    c.save();c.globalCompositeOperation="screen";
    box(0,32,400,520,ramp(c,0,338,316,543,[[0,"#0000"],[1,accent+"54"]]));
    c.restore();
    if(style===3 && art.naturalWidth){
      c.save();
      c.beginPath();c.arc(200,256,144,0,2*PI);c.clip();
      box(50,105,300,300,ramp(c,65,135,327,360,chrome));
      c.beginPath();c.arc(200,256,136,0,2*PI);c.fillStyle="#07142b";c.fill();
      for(let i=0;i<72;i++){
        c.save();c.translate(200,256);c.rotate(i*PI/36);
        box(0,-129,2,i%6?7:16,i%6?"#84c7de":accent);c.restore();
      }
      c.shadowColor=ink;c.shadowBlur=36;
      c.drawImage(art,115,170,170,170);c.restore();
    }
    for(let j=0;j<3;j++){
      const x=36+j*15;
      polygon(c,[[x,110],[x+10,110],[x,127],[x-10,127]],j===2?accent:ice);
    }
    c.save();c.translate(375,134);c.rotate(PI/2);
    type("LKR  /  A F T E R   H O U R S",0,0,12,pearl,"monospace");
    c.restore();
    const block=(word,x,y,w,h,fill)=>{
      c.save();c.translate(x,y);c.transform(1,0,-.11,1,0,0);
      c.font=h+"px Anton, Impact, sans-serif";c.scale(w/c.measureText(word).width,1);
      c.lineJoin="round";c.strokeStyle=black;c.lineWidth=7;c.strokeText(word,0,2);
      c.fillStyle=ink;c.fillText(word,0,3);c.fillStyle=fill;c.fillText(word,0,0);c.restore();
    };
    block("LOCKER",33,98,141,57,silver);
    type("SERIES   03",252,74,16,ice,"monospace");
    type("Nº "+no+"  /  76",244,99,16,pearl,"monospace");
    const metal=ramp(c,0,-72,0,5,[[0,pearl],[.34,"#c0e5ff"],[.62,"#fff"],[1,ice]]);
    block(name.toUpperCase(),32,465,328,78,metal);
    box(30,477,338,2,accent);
    type(edition.toUpperCase(),32,507,23,pearl);
    type("10 PRINTS + 2 INSERTS",33,530,15,ice,"monospace");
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
  print();
  const sheet={stock,art,ready:false};
  art.onload=()=>{print();sheet.ready=true};
  art.src=["/club.svg","/studio/circuit.svg","/club.svg","/studio/mark.svg"][style];
  return sheet;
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
