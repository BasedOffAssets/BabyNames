// Shared engraved landscapes. A reprint uses the same sky and skyline on every device.
export function landscape(c,number,variant,light,ink){
  let seed=170391+number*847+variant*23;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const mode=(number+variant)%4;
  const night="#0b0c26";
  const grad=(a,b,...colors)=>{
    const g=c.createLinearGradient(0,a,0,b);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  };
  function shape(fill,...pts){
    c.fillStyle=fill;c.beginPath();
    for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
    c.closePath();c.fill();
  }
  function disc(x,y,r,color){
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill();
  }
  c.save();
  c.fillStyle=grad(60,480,night,ink,light,ink,night);
  c.fillRect(0,0,400,584);
  const x=variant? (variant%2?103:290):200,y=mode===1?239:253;
  const glow=c.createRadialGradient(x,y,25,x,y,222);
  glow.addColorStop(0,"#fff");glow.addColorStop(.48,light+"99");glow.addColorStop(1,light+"00");
  disc(x,y,222,glow);
  for(let j=0;j<140;j++){
    const a=rand()*400,b=rand()*315,d=rand()**6*6+.5;
    shape("#fffd",a-d,b,a-.65,b-.7,a,b-d*1.6,a+.65,b-.7,a+d,b,a+.65,b+.7,a,b+d*1.6,a-.65,b+.7);
  }
  for(let j=0;j<10;j++){
    const a=rand()*530,b=rand()*280;
    shape("#ffffff85",a,b,a-100,b+76,a-2,b);
  }
  const eclipse=mode===1||mode===3;
  disc(x,y,93,"#fffde3");
  if(eclipse)disc(x+2,y-3,92,grad(y-92,y+94,night,ink));
  for(let j=0;j<6;j++){
    c.strokeStyle=j===2?"#fffc":"#ffffff55";c.lineWidth=j===2?1.5:.6;
    c.beginPath();c.ellipse(x,y,eclipse?173+j*12:102+j*10,eclipse?28+j*3:102+j*10,-.44,0,Math.PI*2);c.stroke();
  }
  if(mode===1||mode===2){
    // Distant windows, aerials and the sweeping viaduct.
    for(let k=0;k<3;k++){
      for(let i=-8;i<400;){
        const w=10+rand()*30,h=335+42*k-rand()*(55+Math.abs(200-i)*.48);
        c.fillStyle=[ink+"a0",night+"cf",night][k];c.fillRect(i,h,w,500-h);
        c.fillRect(i+w*.6,h-32,1,36);disc(i+w*.6,h-32,1.3,"white");
        c.fillStyle=light;c.fillRect(i,h,1,375-h);
        for(let a=i+4;a<i+w-3;a+=5)for(let b=h+5;b<423;b+=7)
          if(rand()>.72)c.fillRect(a,b,2,3);
        i+=w-1;
      }
    }
    for(let j=0;j<6;j++){
      c.beginPath();c.moveTo(-10,470+j*5);c.bezierCurveTo(73,345+j*3,272,456+j*3,420,310+j*5);
      c.strokeStyle=j%2?night:light;c.lineWidth=j%2?5:2;c.stroke();
    }
  }else{
    for(let k=0;k<3;k++){
      const floor=336+k*62;
      for(let i=-100;i<560;i+=68){
        const h=floor-28-rand()*117;
        shape(grad(h,floor,k===0?ink:night,ink),i-120,floor,i,h,i+120,floor);
        const s=i<x?1:-1;
        shape(k===2?ink:light,i,h,i+120*s,floor,i+33*s,floor-21,i+47*s,floor-13,i+10*s,h+43,i+14*s,h+55);
        shape("#fffc",i,h,i+37*s,h+(floor-h)*.31,i+8*s,h+14,i-13*s,h+26);
      }
      c.fillStyle=k===2?night:ink;c.fillRect(0,floor,400,584-floor);
    }
    for(let j=0;j<80;j++){
      const a=rand()*400,b=453-rand()*(15+Math.abs(200-a)*.36);
      for(let k=0;k<4;k++)shape(night,a,b+k*11,a+5+k*3,b+27+k*12,a-5-k*3,b+27+k*12);
    }
  }
  c.fillStyle=grad(357,535,night+"00",night);c.fillRect(0,357,400,227);
  c.restore();
}
