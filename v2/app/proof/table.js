// Closed, two-sided pouch. Its heat seals meet at the perimeter, with a
// shallow bulge over the deck and corrugation along the two crimped ends.
export function mesh(){
 const verts=[],indices=[],nx=96,ny=42;
 for(const side of [1,-1]){
   const base=verts.length/5;
   for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
     const u=i/nx,v=j/ny,edge=Math.min(u,1-u),end=Math.min(v,1-v);
     const h=Math.min(1,edge*24)*Math.min(1,end*15);
     const fold=.003*Math.sin(u*144+v*15)*Math.exp(-end*13);
     verts.push((u-.5)*1.37,1-2*v,side*h*(.049+.011*Math.sin(Math.PI*u)+fold),side===1?u:1-u,v);
     if(j&&i){
       const q=base+j*(nx+1)+i;
       indices.push(q-nx-2,q-1,q,q-nx-2,q,q-nx-1);
     }
   }
 }
 return {verts:new Float32Array(verts),indices:new Uint16Array(indices)};
}
export function mountDesk(canvas,stock,set){
 let gl,draw,dispose=()=>{},yaw=-.14,pitch=-.15,grab,frame=0,spin=0;
 const rear=document.createElement("canvas");rear.width=800;rear.height=1168;
 const c=rear.getContext("2d");
 if(c){
   if(stock)c.drawImage(stock.stock,0,0);
   else{c.fillStyle="#bbc1ca";c.fillRect(0,0,800,1168)}
   const foil=c.createLinearGradient(0,0,800,0);
   ["#090911","#464655","#0c0e1a","#141420","#080913","#343444","#10121a"].forEach((v,i)=>foil.addColorStop([0,.035,.07,.38,.86,.97,1][i],v));
   c.fillStyle=foil;c.fillRect(6,68,788,1032);
   c.fillStyle=set[2];c.font="112px Anton, Impact, sans-serif";c.fillText("LOCKER",58,227);
   c.fillRect(59,259,470,4);
   c.fillStyle="#fff";c.font="58px Anton, Impact, sans-serif";c.fillText(set[0].toUpperCase(),60,348);
   c.font="bold 26px monospace";c.fillText(set[1].toUpperCase(),60,394);
   c.font="23px monospace";
   ["COLLECTOR SERIES","", "10   ACCESSORY PRINTS","     INCLUDES 3 FOILS","02   COLOUR + DNA INSERTS"].forEach((s,i)=>c.fillText(s,60,514+i*44));
   c.fillStyle=set[2];c.fillRect(60,751,470,2);
   c.fillStyle="#eee";c.fillText("FIXED EDITION   /   LKR",60,801);
   c.fillRect(60,855,470,168);c.fillStyle="#080913";
   for(let i=80;i<516;i+=9)c.fillRect(i,874,(i%7)+1,131);
   const seal=c.createLinearGradient(556,0,668,0);
   ["#030409","#ffffff77","#35323d","#9898a5","#131420","#030409"].forEach((v,i)=>seal.addColorStop([0,.07,.13,.84,.88,1][i],v));
   c.fillStyle=seal;c.fillRect(556,68,112,1032);
   for(let i=70;i<1098;i+=7){c.fillStyle="#0005";c.fillRect(572,i,74,3)}
   c.save();c.translate(712,134);c.rotate(Math.PI/2);
   c.fillStyle=set[2];c.font="bold 23px monospace";
   c.fillText("L O C K E R    /    "+set[0].toUpperCase()+"    /    P E R S O N A L   E D I T I O N",0,0);
   c.restore();
 }
 const fallback=()=>{
   canvas.hidden=true;
   const face=canvas.nextElementSibling;face.hidden=false;
   face.style.touchAction="none";
   if(c&&stock)face.replaceChildren(stock.stock.cloneNode());
   const print=face.querySelector("canvas");
   if(print){print.style.cssText="width:100%;height:100%;object-fit:contain";draw=()=>{print.getContext("2d")?.drawImage(Math.cos(yaw)>0?stock.stock:rear,0,0);print.style.transform="perspective(800px) rotateY("+Math.asin(Math.sin(yaw))+"rad) rotateX("+pitch+"rad)"}}
   else draw=()=>face.style.transform="rotateY("+yaw+"rad)";
   return face;
 };
 let target=canvas;
 try{
   gl=canvas.getContext("webgl",{alpha:true,antialias:true});
   if(!gl||!stock||!c)throw Error();
   const program=gl.createProgram();
   function shader(kind,src){
     const s=gl.createShader(kind);gl.shaderSource(s,src);gl.compileShader(s);
     if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error("Shader unavailable");
     gl.attachShader(program,s);gl.deleteShader(s);
   }
   shader(gl.VERTEX_SHADER,`attribute vec3 p;attribute vec2 tex;uniform vec2 angle;uniform float aspect;varying vec2 uv;varying float shine;
   void main(){
    float a=angle.x,b=angle.y;
    vec3 q=vec3(p.x*cos(a)+p.z*sin(a),p.y,p.z*cos(a)-p.x*sin(a));
    q.yz=mat2(cos(b),sin(b),-sin(b),cos(b))*q.yz;
    float s=min(.8,aspect*1.08);
    gl_Position=vec4(q.x*s/aspect,q.y*s,-q.z*.4,1.-q.z*.24);
    uv=tex;shine=sin(a)*1.7+p.x+.28*p.y;
   }`);
   shader(gl.FRAGMENT_SHADER,`precision mediump float;varying vec2 uv;varying float shine;uniform sampler2D img;
   void main(){vec3 rgb=texture2D(img,uv).rgb;
     float d=min(uv.x,1.-uv.x);
     float spec=.25*exp(-14.*abs(shine))+.12*exp(-18.*abs(shine+.35));
     gl_FragColor=vec4(rgb*(.71+.29*smoothstep(.0,.055,d))+spec,1.);
   }`);
   gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error();
   gl.useProgram(program);gl.enable(gl.DEPTH_TEST);
   const {verts,indices}=mesh(),vb=gl.createBuffer(),ib=gl.createBuffer();
   gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,verts,gl.STATIC_DRAW);
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
   for(const [name,n,offset] of [["p",3,0],["tex",2,12]]){
      const loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,n,gl.FLOAT,false,20,offset);
   }
   const textures=[stock.stock,rear].map(source=>{
     const tx=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tx);
     for(const param of [gl.TEXTURE_WRAP_T,gl.TEXTURE_WRAP_S])gl.texParameteri(gl.TEXTURE_2D,param,gl.CLAMP_TO_EDGE);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
     gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);return tx;
   });
   const a=gl.getUniformLocation(program,"angle"),r=gl.getUniformLocation(program,"aspect");
   draw=()=>{
     const scale=Math.min(devicePixelRatio||1,document.documentElement.dataset.speed==="low"?1:document.documentElement.dataset.speed==="ultra"?3:2);
     const w=Math.max(1,Math.round(canvas.clientWidth*scale)),h=Math.max(1,Math.round(canvas.clientHeight*scale));
     if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
     gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
     gl.uniform2f(a,yaw,pitch);gl.uniform1f(r,w/h);
     textures.forEach((tx,i)=>{gl.bindTexture(gl.TEXTURE_2D,tx);gl.drawElements(gl.TRIANGLES,indices.length/2,gl.UNSIGNED_SHORT,i*indices.length)});
   };
   const refresh=()=>{gl.bindTexture(gl.TEXTURE_2D,textures[0]);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,stock.stock);draw()};
   stock.art.addEventListener("load",refresh,{once:true});
   dispose=()=>{stock.art.removeEventListener("load",refresh);textures.forEach(t=>gl.deleteTexture(t));gl.deleteBuffer(vb);gl.deleteBuffer(ib);gl.deleteProgram(program);gl.getExtension("WEBGL_lose_context")?.loseContext()};
 }catch{target=fallback()}
 const observer=new ResizeObserver(()=>draw());observer.observe(target);
 target.onpointerdown=e=>{cancelAnimationFrame(frame);grab=[e.clientX,e.clientY];target.setPointerCapture(e.pointerId)};
 target.onpointermove=e=>{
   if(!grab)return;
   spin=(e.clientX-grab[0])*.013;yaw+=spin;pitch=Math.max(-.85,Math.min(.85,pitch+(e.clientY-grab[1])*.008));grab=[e.clientX,e.clientY];draw();
 };
 function coast(){spin*=.88;yaw+=spin;draw();if(Math.abs(spin)>.001)frame=requestAnimationFrame(coast)}
 target.onpointercancel=()=>{grab=null};
 target.onpointerup=()=>{grab=null;coast()};
 draw();
 return {flip(){cancelAnimationFrame(frame);pitch=0;spin=Math.PI*(1-.88)/.88;coast()},dispose(){cancelAnimationFrame(frame);observer.disconnect();dispose()}};
}
