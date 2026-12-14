const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const fs=require('node:fs');
const dir=process.env.DATA_DIR=fs.mkdtempSync('./e2e-');
process.env.LOCKER_STORAGE_KEY=crypto.randomBytes(32).toString('hex');
const api=require('./bitmoji');
const values={hat:3,hair:5,hat_tone1:30,glasses:99};
api.fetchAvatar=async()=>({gender:1,style:5,option_ids:{...values}});
api.saveAvatar=async a=>{Object.assign(values,a.option_ids);return {}};
const server=require('./web').startWeb({password:'demo',port:0,items:['hat','hair','glasses'],state:{token:'fake-test-only'},store:require('./store'),persist:()=>true});
server.once('listening',async()=>{
 try{
 const url='http://127.0.0.1:'+server.address().port;
 const headers={origin:url.replace('http:','https:')};
 const read=p=>fetch(url+p,{headers});
 let csrf='';
 const send=(p,obj)=>fetch(url+p,{headers,body:new URLSearchParams({_csrf:csrf,...obj}),method:'POST',redirect:'manual'});
 for(const p of ['/database','/backups'])assert.equal((await read(p)).status,401);
 headers.cookie=(await send('/login',{password:'demo'})).headers.get('set-cookie').split(';')[0];
 for(const p of ['/','/scanner','/results','/security']){
 const res=await read(p);const html=await res.text();
 const js=html.split('<script>')[1].split('</script>')[0];new Function(js);
 assert(res.headers.get('content-security-policy').includes(crypto.createHash('sha256').update(js).digest('base64')));
 csrf=html.match(/name="csrf" content="(.*?)"/)[1];
 }
 assert.equal((await send('/backups',{action:'create',_csrf:'wrong'})).status,403)
 const base=async()=> (await (await read('/')).text()).match(/name="_base" value="([^"]+)"/)[1];
 const _base=await base();
 const save=await send('/save',{hat:24,_base});
 assert.equal(save.status,303);
 const location=save.headers.get('location');
 assert.match(await (await read(location)).text(),/class="msg good"[^>]*>Bitmoji confirms/);
 assert.doesNotMatch(await (await read(location)).text(),/class="msg good"[^>]*>Bitmoji confirms/);
 const stale=await send('/save',{hat:777,_base});
 assert.equal(stale.status,303);
 assert.match(await (await read(stale.headers.get('location'))).text(),/Your avatar changed elsewhere/);
 const fit=await send('/looks',{hat:555,_base:await base(),look_name:'Test'});
 assert.equal(fit.status,303);
 await read(fit.headers.get('location'));await read(fit.headers.get('location'));
 assert.equal(require('./store').looks().length,1);
 assert.equal((await send('/looks',{hat:'9007199254740993'})).status,400);
 assert.equal((await send('/looks',{other:'rotation=1'})).status,400);
 console.log('PASS receipt, stale tab, fit refresh and input validation')
 assert.equal(values.hat,24);
 const backups=await (await read('/backups')).json();
 assert.equal(backups.entries[0].values.hat,3);
 assert.equal(JSON.stringify(backups).includes('fake-test-only'),false);
 assert.equal((await send('/backups',{action:'pin',id:backups.entries[0].id,on:1})).status,200);
 console.log('PASS routes, signed-in save, snapshot, pin, CSP, cross-style index:',(await (await read('/database')).json()).length);
 }finally{server.close();fs.rmSync(dir,{recursive:true,force:true});}
});
