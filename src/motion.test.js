const test=require('node:test'),assert=require('node:assert/strict');
const source=file=>require('node:fs').readFileSync(require('node:path').join(__dirname,file),'utf8');
const code=source('motion.js');
const level=new Function(code+';return motionLevel')();
test('Motion settings migrate and respect device preferences',()=>{
  assert.equal(level({},false),'smooth');
  assert.equal(level({still:true},false),'off');
  assert.equal(level({motion:'invalid'},false),'smooth');
  for(const motion of ['off','minimal','smooth','cinematic']){
    assert.equal(level({motion},false),motion);
    assert.equal(level({motion},true),'off');
  }
});
test('Reduced motion cancels running effects and stops automatic playback',()=>{
  const root={dataset:{},classList:{toggle(){}}};
  const document=Object.assign(new EventTarget(),{documentElement:root,images:[]});
  const media=Object.assign(new EventTarget(),{matches:false});
  const install=new Function('document','window','matchMedia',code+';return installMotion')(document,new EventTarget(),()=>media);
  const motion=install({$:()=>null,prefs:{}},{});
  let cancelled=0,stops=0;
  document.addEventListener('locker-motion-stop',()=>stops++);
  const node={animate(){return {cancel(){cancelled++;this.oncancel();}}}};
  motion.play(node,[],50);
  media.matches=true;media.dispatchEvent(new Event('change'));
  assert.equal(cancelled,1);assert.equal(stops,1);assert.equal(root.dataset.motion,'off');
  assert.equal(motion.play(node,[],50),undefined);
});
test('Spin visits eight loaded angles, keeps draft and stops on error or manual turn',()=>{
  const s=source('client.js'),part=s.slice(s.indexOf('  const spin='),s.indexOf("  document.querySelector('.turn').hidden"));
  const img=new EventTarget(),doc=Object.assign(new EventTarget(),{getElementById:()=>({before(){}})});
  const Locker={motion:{full:()=>true},button:(text,click)=>({click,setAttribute(){}})};
  const timers=new Map();let id=0;
  const {spin,turn,active}=new Function('img','document','Locker','setTimeout','clearTimeout',`
    const typed=()=>({hat:42}),lookWith=o=>new URL('https://example.org/?'+new URLSearchParams(o)),TURNS=8;
    let rotation=0;function update(){}
    ${part}
    return {spin,turn,active:()=>spinning};
  `)(img,doc,Locker,f=>{timers.set(++id,f);return id;},key=>timers.delete(key));
  spin.click();
  for(let i=1;i<=8;i++){
    const params=new URL(img.src).searchParams;
    assert.equal(params.get('rotation'),String(i%8));assert.equal(params.get('hat'),'42');
    img.dispatchEvent(new Event('load'));assert.equal(timers.size,1);
    const fn=timers.get(id);timers.delete(id);fn();
  }
  assert(!active());spin.click();turn(-1);assert(!active());
  spin.click();img.dispatchEvent(new Event('error'));assert(!active());
  spin.click();doc.dispatchEvent(new Event('visibilitychange'));assert(!active());assert.equal(timers.size,0);
});
