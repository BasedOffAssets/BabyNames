"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const crypto=require("node:crypto");
const fs=require("node:fs");
const path=require("node:path");
const {once}=require("node:events");
const dir=fs.mkdtempSync(path.join(require("node:os").tmpdir(),"locker-invite-"));
process.env.DATA_DIR=dir;
process.env.LOCKER_STORAGE_KEY=crypto.randomBytes(32).toString("hex");
delete process.env.RAILWAY_PUBLIC_DOMAIN;
const invites=require("./invitations"), sec=require("./security");
const registry=()=>require("./profiles").registry({},()=>true);
const batch=(limit=1,hours=24,quantity=1)=>invites.batch(new URLSearchParams({limit,hours,quantity}));
test.after(()=>fs.rmSync(dir,{recursive:true,force:true}));

test("Batch bounds, expiry, legacy migration, atomic redemption and persistent limits",t=>{
  const file=path.join(dir,"accounts.json");
  sec.atomic(file,sec.seal([{name:"legacy",id:"abc"}],"locker-accounts-v1"));
  const accounts=registry();
  for(const invalid of [[1,1,101],[1,1,0],[-1],[1,2],[1.2]])assert.equal(batch(...invalid),null);
  const {rows,codes}=batch(2,1,100);
  assert.equal(new Set(codes).size,100);
  assert.equal(invites.status(rows[0],rows[0].created+3600000),"Expired");
  accounts.issue(rows);
  const id=accounts.lookup(codes[0].toLowerCase()).id;
  const mock=t.mock.method(sec,"atomic",()=>{throw Error("Storage unavailable")});
  assert.throws(()=>accounts.add("test","x",{},id));
  mock.mock.restore();
  assert.equal(accounts.available(id).uses.length,0);
  assert.ok(accounts.add("one","x",{},id));
  assert.ok(accounts.add("two","y",{},id));
  assert.equal(registry().add("third","z",{},id),null);
  assert.equal(registry().get("abc").name,"legacy");
  assert.ok(!JSON.stringify(sec.unseal(JSON.parse(fs.readFileSync(file)),"locker-accounts-v1")).includes(codes[0]));
  const forever=batch(0,0);
  accounts.issue(forever.rows);
  for(let i=0;i<4;i++)assert.ok(accounts.add("test"+i,"t"+i,{},forever.rows[0].id));
  accounts.revoke(forever.rows[0].id);
  assert.ok(!registry().lookup(forever.codes[0]));
  assert.ok(registry().lookup(codes[1]));
});

test("Parallel completion only spends one invitation and a revoked pending grant cannot finish",async t=>{
  const accounts=registry();
  const {rows,codes}=batch(1,24,2);
  accounts.issue(rows);
  t.mock.method(require("./bitmoji"),"fetchAvatar",async()=>({gender:1,style:5,option_ids:{hat:10}}));
  const password=crypto.randomUUID();
  const server=require("./web").startWeb({port:0,state:{token:"original"},password,store:require("./store"),persist:()=>true});
  await once(server,"listening");
  t.after(()=>server.close());
  const url="http://127.0.0.1:"+server.address().port;
  function client(){
    const jar=new Map();
    return async (route,data)=>{
      const r=await fetch(url+route,{method:data?"POST":"GET",redirect:"manual",
        headers:{cookie:[...jar.values()].join("; "),origin:url.replace("http:","https:")},
        body:data && new URLSearchParams(data)});
      for(const c of r.headers.getSetCookie())jar.set(c.split("=")[0],c.split(";")[0]);
      return {status:r.status,html:await r.text()};
    };
  }
  async function prepare(i,invite){
    const request=client();
    assert.equal((await request("/join/access",{invite})).status,303);
    const nonce=(await request("/join/token",{token:"synthetic-"+i})).html.match(/name="nonce" value="(\w+)"/)[1];
    return async()=> (await request("/join/finish",{username:"parallel"+i,nonce,password,repeat:password})).status;
  }
  const [a,b,c]=await Promise.all([prepare(1,codes[0]),prepare(2,codes[0]),prepare(3,codes[1])]);
  const main=client();
  await main("/signin",{username:"main",password});
  const csrf=(await main("/security/invitations")).html.match(/name="csrf" content="(\w+)"/)[1];
  assert.equal((await client()("/security/admin")).status,401);
  const dashboard=await main("/security/admin");
  assert.equal(dashboard.status,200);
  assert.match(dashboard.html,/Service health/);
  const visitor=client();
  for(const route of ["/privacy","/cookies","/terms","/contact"]){
    assert.equal((await visitor(route)).status,200);
  }
  const ticket=await visitor("/contact",{email:"visitor@example.org",kind:"Privacy complaint",message:"Test <contact>"});
  assert.equal(ticket.status,200);
  const reference=ticket.html.match(/<code>([0-9a-f]+)<\/code>/)[1];
  assert.ok(!(await visitor("/privacy")).html.includes("visitor@example.org"));
  assert.ok(!fs.readFileSync(path.join(dir,"privacy-office.json"),"utf8").includes("visitor@example.org"));
  assert.match((await main("/security/admin")).html,/Test &lt;contact&gt;/);
  assert.equal((await main("/security/privacy",{ticket:reference,password})).status,403);
  assert.equal((await main("/security/privacy",{ticket:reference,password,_csrf:csrf})).status,303);
  assert.match((await main("/security/admin")).html,/Closed · Privacy complaint/);
  assert.equal((await main("/security/privacy",{owner:"Test studio",email:"sample@example.org",password,_csrf:csrf})).status,303);
  assert.match((await visitor("/privacy")).html,/sample@example.org/);
  assert.equal((await main("/security/controls",{password,account:"site",paused:"yes"})).status,403);
  assert.equal((await main("/security/controls",{_csrf:csrf,account:"site",paused:"yes"})).status,403);
  assert.equal(require("./operations").permissions("member").maintenance,false);
  assert.equal((await main("/security/controls",{_csrf:csrf,password,account:"site",paused:"yes"})).status,303);
  assert.equal(require("./operations").permissions("main").maintenance,undefined);
  assert.equal(require("./operations").permissions("member").maintenance,true);
  assert.equal((await main("/security/controls",{_csrf:csrf,password,account:"site"})).status,303);
  assert.equal((await main("/security/invitation-revoke",{_csrf:csrf,id:rows[1].id,password})).status,303);
  assert.equal(await c(),403);
  const statuses=await Promise.all([a(),b()]);
  assert.equal(statuses.filter(s=>s===303).length,1);
  assert.ok(statuses.some(s=>s===409||s===403));
  assert.equal(registry().all().filter(r=>r.name.startsWith("parallel")).length,1);
});
