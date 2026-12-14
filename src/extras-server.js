'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),security=require('./security');
const vault=path.join(process.env.DATA_DIR||'/data','public-editions.json');
const manifest={id:'/',name:'Locker Wardrobe',short_name:'Locker',start_url:'/',scope:'/',display:'standalone',background_color:'#0b0b0d',theme_color:'#0b0b0d',icons:[192,512].map(n=>({src:'/locker-'+n+'.png',sizes:n+'x'+n,type:'image/png'}))};
function icon(n){
  const z=require('node:zlib');
  function bytes(v){const b=Buffer.alloc(4);b.writeUInt32BE(v>>>0);return b;}
  function chunk(name,body){
    const part=Buffer.concat([Buffer.from(name),body]);let crc=-1;
    for(const v of part){crc^=v;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}
    return Buffer.concat([bytes(body.length),part,bytes(~crc)]);
  }
  const image=Buffer.alloc((n*3+1)*n);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const a=x/n+.26*y/n,b=y/n,mark=b>.22&&b<.78&&((a>.39&&a<.55)||(b>.64&&a>.4&&a<.86)||(b<.55&&a>.63&&a<.8));
    image.writeUIntBE(mark?0x101012:0xffed24,y*(n*3+1)+1+x*3,3);
  }
  return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',Buffer.concat([bytes(n),bytes(n),Buffer.from([8,2,0,0,0])])),chunk('IDAT',z.deflateSync(image)),chunk('IEND',Buffer.alloc(0))]);
}
const icons={192:icon(192),512:icon(512)};
const offlineScript=`const list=document.querySelector('main');try{
  for(const r of JSON.parse(localStorage.getItem('locker2.offlineFits')||'[]')){
    const label=document.createElement('h3'),area=document.createElement('textarea');
    label.textContent=r.name;area.readOnly=true;area.value=r.code;area.onclick=()=>area.select();list.append(label,area);
  }
  if(!list.querySelector('textarea'))list.append('No fits pinned. Choose Settings → Advanced tools → Install & offline when online.');
}catch{}`;
const offline='<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width, initial-scale=1"><title>Locker offline</title><style>body{background:#101012;color:white;font:16px system-ui;margin:8vw auto;padding:0 6vw;max-width:700px}h1{font:900 58px/.96 Arial;letter-spacing:-.07em;color:#ffed24}textarea{width:100%;background:#212124;padding:15px;border:0;border-radius:18px;box-sizing:border-box;color:white}a{background:#ffed24;color:#111;padding:12px 24px;border-radius:30px;text-decoration:none;font-weight:bold;display:inline-block}</style><h1>Offline fits</h1><p>Copy a fit code to import when online.</p><main></main><p><a href="/">Reconnect</a></p><script>'+offlineScript+'</script>';
const worker=`self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.mode!=='navigate'||e.request.method!=='GET'||u.origin!==self.location.origin||u.pathname!=='/')return;
  e.respondWith(fetch(e.request).catch(()=>new Response(${JSON.stringify(offline)},{headers:{'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; script-src 'sha256-${crypto.createHash('sha256').update(offlineScript).digest('base64')}'"}})));
});`;
function read(){
  try{return security.unseal(JSON.parse(fs.readFileSync(vault,'utf8')),'shared-fits').filter(r=>r.until>Date.now());}
  catch(e){if(e.code==='ENOENT')return [];throw e;}
}
function serve(url,res,send,esc,preview){
  const reply=(data,mime)=>{send(res,200,data,{'Content-Type':mime});return true;};
  if(url==='/app.webmanifest')return reply(JSON.stringify(manifest),'application/manifest+json');
  if(url==='/locker-worker.js')return reply(worker,'text/javascript');
  const png=/^\/locker-(192|512)\.png$/.exec(url);if(png)return reply(icons[png[1]],'image/png');
  if(!/^\/showcase\/[a-f0-9]{48}$/.test(url))return false;
  const row=read().find(r=>r.id===url.slice(10));
  const html=row?'<title>Locker showcase</title><style>body{font:18px system-ui;color:white;background:#101012;text-align:center;margin:6vw}body:before{content:"Locker";font:1000 32px Arial;letter-spacing:-2px;color:#ffed24}h1{font:950 clamp(42px,7vw,110px)/1 Arial;letter-spacing:-.08em;border-bottom:2px solid '+row.tint+';padding:.45em;overflow-wrap:anywhere}img{border:1px solid #fff3;border-radius:32px;margin:7px;max-width:94%;width:320px;object-fit:contain;height:56vh;background:radial-gradient('+row.tint+'55,transparent 68%)}</style><h1>'+esc(row.name)+'</h1>'+row.fits.map(v=>'<img alt="Shared look" referrerpolicy="no-referrer" src="'+esc(preview({gender:row.gender,style:row.style,option_ids:v}))+'">').join(''):'This link is unavailable.';
  send(res,row?200:404,'<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">'+html,{'X-Robots-Tag':'noindex, nofollow, noarchive','Referrer-Policy':'no-referrer'});return true;
}
function share(form,res,send){
  let rows=read();
  const action=form.get('action');
  if(action==='create'){
    if(rows.length>=12)return send(res,409,'Revoke an older link first.');
    let data;try{data=JSON.parse(form.get('profile'));}catch{}
    if(!data||!/^\d-\d{1,2}$/.test(data.style)||!/^#[a-f0-9]{6}$/i.test(data.tint)||!Array.isArray(data.fits)||data.fits.length<1||data.fits.length>3)return send(res,400,'Invalid profile');
    const fits=data.fits;
    for(const v of fits)if(!v||typeof v!=='object'||Array.isArray(v)||!Object.keys(v).length||Object.entries(v).some(([k,id])=>!/^[a-z][a-z0-9_]{0,48}$/.test(k)||/token|secret|user|cookie|owner|session|password|constructor|prototype/.test(k)||!Number.isSafeInteger(id)||id< -1))return send(res,400,'Invalid look');
    const [gender,style]=data.style.split('-').map(Number);
    rows.unshift({id:crypto.randomBytes(24).toString('hex'),gender,style,fits,tint:data.tint,name:String(data.name||'My wardrobe').slice(0,40),until:Date.now()+604800000});
  }else if(action==='revoke')rows=rows.filter(r=>r.id!==form.get('id'));
  else if(action!=='list')return send(res,400,'Unknown action');
  if(action!=='list')security.atomic(vault,security.seal(rows,'shared-fits'));
  return send(res,200,JSON.stringify(rows.map(({id,name,until})=>({id,name,until}))),{'Content-Type':'application/json'});
}
module.exports={serve,share};
