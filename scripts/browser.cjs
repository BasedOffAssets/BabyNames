const fs=require("fs"),path=require("path"),pw=require('playwright'),prefix=process.argv[2],load=n=>require(process.cwd()+'/src/'+n)
process.env.DATA_DIR=fs.mkdtempSync(require('os').tmpdir()+'/qa-');process.env.LOCKER_STORAGE_KEY=require("crypto").randomBytes(32).toString('hex')
load('bitmoji').fetchAvatar=async()=>({gender:1,style:5,option_ids:{...require(process.cwd()+'/studio/base.json'),hat:2869}})
load('bitmoji').saveAvatar=async()=>{throw Error("no")}
const eyeWrites=[]
if(prefix==="eyes"){
 let avatar={gender:1,style:5,option_ids:{...require(process.cwd()+'/studio/base.json'),hat:2869}}
 load("bitmoji").fetchAvatar=async()=>structuredClone(avatar)
 load("bitmoji").saveAvatar=async payload=>{
   avatar=structuredClone(payload)
   eyeWrites.push({at:Date.now(),...avatar.option_ids})
 }
}
const realFetch=global.fetch;
global.fetch=(url,...args)=>{
 if(new URL(url).hostname!=="127.0.0.1")throw Error("Offline fixtures only");
 return realFetch(url,...args)
}
if(prefix==="pilots"){process.env.NODE_ENV="development";process.env.LOCKER_LOCAL_TRIAL="1"}
let fixture={}
if(prefix==="bags"){
 fs.writeFileSync(path.join(process.env.DATA_DIR,"item-finds.json"),JSON.stringify({"1-5":{bag:[12000001,12000002],top:[12000001]}}))
}
if(prefix==="refine"){
 const outfit=[...Array.from({length:600},(_,i)=>9000000+i),1017862]
 fs.writeFileSync(path.join(process.env.DATA_DIR,"item-finds.json"),JSON.stringify({"1-5":{outfit}}))
 fs.writeFileSync(path.join(process.env.DATA_DIR,"finds-review-v2.json"),JSON.stringify(Object.fromEntries(outfit.map(n=>["1-5:outfit:"+n,"verified"]))))
}
if(prefix==="catalogue"||prefix==="precision"){
 const ids=Array.from({length:100000},(_,i)=>9000000+i);
 fs.writeFileSync(path.join(process.env.DATA_DIR,"item-finds.json"),JSON.stringify({"1-5":{hat:ids}}));
 fs.writeFileSync(path.join(process.env.DATA_DIR,"finds-review-v2.json"),
   JSON.stringify(Object.fromEntries(ids.map(id=>["1-5:hat:"+id,"verified"]))));
}
const server=load('web').startWeb({port:0,state:{token:'fixture'},password:'test-only',store:load('store')})
;(async()=>{
const b=await pw.chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']})
try{
let root='http://127.0.0.1:'+server.address().port,origin=root.replace('http','https')
if(!(await (await fetch(root+"/healthz")).json()).ready)throw Error("Not ready")
let login=await fetch(root+'/signin',{method:'POST',redirect:'manual',headers:{origin},body:new URLSearchParams({username:'1',password:'test-only'})})
let cookie=login.headers.get('set-cookie').split(';')[0]
const page=async (w,anon=false)=>{
const p=await b.newPage({viewport:{width:w,height:844},serviceWorkers:'block'});p.setDefaultTimeout(3500);p.on('pageerror',e=>{console.error(e);process.exitCode=1})
await p.route('**/*',async r=>{
let u=new URL(r.request().url())
if(u.origin!==origin)return r.fulfill({path:'studio/mark.svg'})
let res=await fetch(root+u.pathname+u.search,{headers:{origin,cookie:anon?'':cookie,'content-type':'application/x-www-form-urlencoded'},method:r.request().method(),body:r.request().postData()||undefined,redirect:'manual'})
if((prefix==="fixtures"||prefix==="bags")&&u.pathname==="/studio"){
 const html=(await res.text()).replace(/id="account-view">([^<]+)/,(_,json)=>{
   const view=JSON.parse(json)
   const current={...view.current,...fixture.items}
   return 'id="account-view">'+JSON.stringify({...view,...fixture,current})
 })
 return r.fulfill({status:200,contentType:"text/html",body:html})
}
let h=Object.fromEntries(res.headers);delete h['content-encoding'];delete h['content-length'];return r.fulfill({status:res.status,headers:h,body:Buffer.from(await res.arrayBuffer())})
});return p}
const assert=require("node:assert/strict")
const navigate=async(p,name)=>p.goto(origin+'/studio?test='+Math.random()+'#'+name,{waitUntil:'domcontentloaded'})
const button=(p,name)=>p.getByRole('button',{name,exact:true})
if(prefix==="workbench"){
for(const w of [320,1440]){
 const p=await page(w)
 p.setDefaultTimeout(6500)
 await navigate(p,'home')
 const m=p.locator('.mixer43')
 await m.locator('select.mode32').selectOption("Luxury")
 await button(m,'Outfit roulette').click()
 await m.locator('.rolls32 button').first().click()
 await button(m,'Save a copy').click()
 await button(p.locator('dialog'),'Close').click()
 await button(p,'Compare drafts ↗').click()
 const d=p.locator('dialog[open]')
 const url=()=>d.locator('.canvas32 img').first().getAttribute('src')
 assert((await url()).includes('2869'))
 for(let i=1;i<=3;i++)await button(d,'Store draft '+i).click()
 await button(d,'Compare original').click()
 await d.locator('input[type=range]').fill('40')
 assert(await d.locator('.takes32 .shot').first().evaluate(el=>el.clientWidth>40))
 assert(await d.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
 await button(d,'Close').click()
 await navigate(p,'studio')
 await p.locator('.deck32').click()
 await button(d,'Preview draft 1').click()
 await button(d,'Save current face').click()
 await d.locator('summary').filter({hasText:'Colour Lab'}).click()
 await button(d,'Save swatch').click()
 await button(d,'Close').click()
 await navigate(p,'vault')
 await p.locator('.wrapped32 summary').first().click()
 await p.getByLabel('Multiple item IDs').fill('2869,788')
 await p.locator('.wrapped32 button').first().click()
 await button(d,'Add to wishlist').click()
 await button(d,'Close').click()
 await navigate(p,'looks')
 await p.locator('.wrapped32 summary').click()
 await p.getByText('Wishlist · 1').waitFor()
 console.log(w,'new tools passed')
 await p.close()
}
}else if(prefix==="cleanup"){
 const p=await page(390)
 p.setDefaultTimeout(20000)
 await navigate(p,"wardrobe")
 const input=p.getByPlaceholder("Search name or ID")
 await input.focus()
 assert.deepEqual(await input.evaluate(i=>[getComputedStyle(i).outlineStyle,getComputedStyle(i.parentElement).outlineStyle]),["none","solid"])
 await input.fill("#286")
 assert.equal(await p.locator('.product[title*="#2869"]').count(),0)
 await input.fill("#2869")
 await p.locator('.product[title*="#2869"]').waitFor()
 await p.getByLabel("Filter results").selectOption("Worn")
 await button(p,"Studio settings").click()
 const settings=p.getByLabel("Find settings")
 await settings.fill("device sessions")
 await p.locator(".settings19 .tools22 a").first().waitFor()
 assert.equal(await p.getByText("No matching settings").count(),0)
 await settings.fill("id tester")
 await p.locator('.tools22 a[href="/security/tester"]').waitFor()
 await settings.fill("")
 await p.locator(".settings19 aside button").filter({hasText:"Storage"}).click()
 assert.equal(await p.getByText("Clear cached thumbnails").count(),0)
 await p.goBack()
 await p.locator('.product[title*="#2869"]').waitFor()
 assert.equal(await input.inputValue(),"#2869")
 assert.equal(await p.getByLabel("Filter results").inputValue(),"Worn")
 await p.goForward()
 await settings.waitFor()
 console.log("Exact search, Back and Forward, settings passed")
 await navigate(p,"looks")
 await p.getByText(/Save your first look/).waitFor()
 assert.equal(await button(p,"Share collection").count(),0)
 await button(p.locator(".book"),"Favourites").click()
 await p.getByText(/No favourite items yet/).waitFor()
 assert.equal(await p.locator(".runway").count(),0)
 await button(p.locator(".book"),"Saved").click()
 await button(p.locator(".book"),"Save look").click()
 await p.locator("dialog input[name=name]").fill("Sweep test")
 await button(p,"Save to Looks").click()
 await button(p,"Try Sweep test").waitFor()
 await p.getByLabel("Search looks").fill("#286")
 assert.equal(await button(p,"Try Sweep test").count(),0)
 await p.getByLabel("Search looks").fill("#2869")
 await button(p,"Try Sweep test").waitFor()
 await navigate(p,"wardrobe")
 await p.locator('.product[title*="#8598"]').first().click()
 const review=p.locator(".top .review")
 await p.locator(".review:enabled").waitFor({state:"attached"})
 const text=await review.textContent()
 await button(p,"Search Locker").click()
 await p.locator(".finder26 input").fill("Sweep test")
 await p.locator(".finder26 section>button").filter({hasText:"Sweep test"}).first().click()
 await button(p,"Try this look").waitFor()
 await p.keyboard.press("Escape")
 assert.equal(await review.textContent(),text)
 console.log("Empty looks, favourites, exact saved item IDs and non-destructive preview passed")
 await navigate(p,"vault")
 await p.locator(".entry19 button[aria-label^='Select ']").first().click()
 const mode=p.getByLabel("All index filters")
 await mode.selectOption("Selected")
 await p.locator(".tray19").getByRole("button",{name:"Clear",exact:true}).click()
 assert.equal(await mode.inputValue(),"All")
 await navigate(p,"friends")
 const chats=p.getByLabel("Search chats",{exact:true})
 await chats.focus()
 assert.deepEqual(await chats.evaluate(i=>[getComputedStyle(i).outlineStyle,getComputedStyle(i.parentElement).outlineStyle]),["none","solid"])
 await button(p,"Unread").click()
 await p.getByText("No unread chats").waitFor()
 await button(p,"All chats").click()
 await button(p,"Drafts").click()
 await p.getByText("No saved drafts").waitFor()
 console.log("Code index selection and Connect filters passed")
 await p.close()
}else if(prefix==="polish"){
 for(const w of [320,390,430]){
  const p=await page(w)
  p.setDefaultTimeout(15000)
  await navigate(p,"home")
  await p.waitForSelector(".pitLinks button")
  assert.ok(await p.locator(".pitLinks button").evaluateAll(bs=>bs.every(b=>b.scrollWidth<=b.clientWidth+1)))
  await button(p,"Search Locker").click()
  const input=p.locator(".finder26 input")
  await input.fill("#2869")
  await p.locator(".finder26 section>button").first().filter({hasText:"#2869"}).waitFor()
  assert.match(await p.locator(".finder26 h3").first().innerText(),/exact id/i)
  await input.press("ArrowDown")
  assert.equal(await p.locator(".finder26 section>button:focus").count(),1)
  await p.keyboard.press("ArrowUp")
  await input.fill("#987654321")
  await input.press("Enter")
  await p.waitForSelector(".indexModes")
  assert.equal(await p.locator("#indexFilters input").inputValue(),"987654321")
  assert.ok(await p.locator(".indexModes").evaluate(b=>b.scrollWidth<=b.clientWidth+1))
  await button(p,"Reset filters").click()
  await button(p,"New finds").click()
  await button(p,"Tried").click()
  await navigate(p,"settings")
  await p.locator('a[href="/security/tester"]').first().waitFor()
  console.log(w,"tools, exact search, keyboard, index filters and tester passed")
  if(w===390){
    await navigate(p,"wardrobe")
    await p.locator(".edit .grid button[aria-label^='Try ']").nth(2).click()
    await p.locator(".review:enabled").first().click()
    const rows=[{field:"top",matched:true},{field:"hat",matched:false}]
    let writes=0
    await p.route("**/studio/apply",r=>{writes++;return r.fulfill({status:409,json:{verification:{id:"test",rows:[],waiting:true}}})})
    await p.route("**/studio/recheck",r=>r.fulfill({json:{ok:false,rows}}))
    await button(p,"Apply to Bitmoji").click()
    await p.getByText("Waiting for Bitmoji",{exact:true}).waitFor()
    await button(p,"Recheck").click()
    await p.getByText("1 of 2 changes confirmed").waitFor()
    await p.locator(".releaseBox button").filter({hasText:/Edit Hat/i}).click()
    assert.equal(writes,1)
    console.log("pending, partial and edit recovery passed")
  }
  await p.close()
 }
}else if(prefix==="timings"){
 const p=await page(390)
 p.setDefaultTimeout(15000)
 await navigate(p,'wardrobe')
 await p.waitForSelector('.edit .grid button')
 const timings=[],scrolls=[]
 let remote=0
 p.on("request",r=>{if(r.postData()?.includes("lookup"))remote++})
 for(let i=0;i<10;i++){
  scrolls.push(await p.evaluate(async()=>{
   const start=performance.now()
   for(let step=0;step<14;step++){
    window.scrollTo(0,step<13?step*320:0)
    await new Promise(resolve=>requestAnimationFrame(()=>resolve()))
   }
   return Math.round(performance.now()-start)
  }))
  await button(p,"Search Locker").click()
  const start=Date.now()
  await p.locator(".finder26 input").fill("#2869")
  await p.locator(".finder26 button").filter({hasText:"#2869"}).first().waitFor()
  timings.push(Date.now()-start)
  await p.waitForTimeout(450)
  await button(p,"Close search").click()
 }
 const median=a=>(a.sort((x,y)=>x-y)[4]+a[5])/2
 console.log({remote,search:median(timings),scroll:median(scrolls)})
 await p.close()
}else if(prefix==="insights"){
 const p=await page(320)
 let count=0
 await p.route("**/studio/scan-job",async route=>{
   count++;
   const job={style:"1-5",scope:"all",first:1,length:100,keys:["hat","hair"],pos:count*5,added:count,tested:count*5,continuous:false,total:200,startedAt:1,stats:{categories:{},invalid:4*count,inconclusive:0,interruptions:0}}
   await route.fulfill({json:{storage:{serverNow:Date.now()},running:true,history:[],checkpoints:{all:job},job}})
 })
 await p.goto(origin+"/security/tester")
 await p.locator(".insights31 svg").waitFor({timeout:9000})
 await p.locator(".insights31").getByText(/min left/).waitFor({timeout:12000})
 await p.locator(".dash23 .break25 summary").click()
 const progress=await p.locator(".dash23 .rows25 progress").evaluateAll(rows=>rows.map(r=>r.value))
 assert.equal(progress.length,2)
 assert.equal(progress[0]+progress[1],count*5)
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),320)
 console.log("Live rate, chart, ETA, category progress and phone layout passed")
 await p.close()
}else if(prefix==="refine"){
 for(const width of [320,1440]){
   const p=await page(width)
   p.setDefaultTimeout(8000)
   await navigate(p,"wardrobe")
   await button(p,"Select items").click()
   const items=p.locator(".tile .product:enabled")
   await items.nth(0).click()
   await items.nth(1).click()
   // The two viewports share a server account. Its favourites may already have synced.
   await p.getByRole("button",{name:/^(Unf|F)avourite 2$/}).click()
   await p.getByLabel("Sort items").selectOption("Colour")
   await p.locator('.tile .product[aria-pressed=false]:enabled').first().click()
   await p.getByLabel("Filter results").selectOption("Removed")
   await p.locator('.product[title*="#2869"]').first().waitFor()
   await button(p.locator(".rail"),"Outfits").click()
   const response=p.waitForResponse(r=>r.url().endsWith("/studio/discoveries")&&r.request().postData()?.includes("names="))
   await p.getByPlaceholder("Search name or ID").fill("bareft04")
   assert.equal((await response).status(),200)
   await p.locator('.product[title*="#1017862"]').first().waitFor()
   await navigate(p,"studio")
   await p.locator(".wheel31 summary").click()
   await p.locator(".disc31").click({position:{x:32,y:19}})
   await button(p,"Save colour").click()
   await p.locator(".wheel31 button").filter({hasText:"Use #"}).click()
   await button(p,"See original face").click()
   await button(p,"See edits").click()
   await p.getByLabel("Face history").selectOption("0")
   await p.getByLabel("RGB interval").selectOption("5")
   await p.getByLabel("RGB direction").selectOption("reverse")
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width)
   await navigate(p,"home")
   await p.locator(".raceCover").first().waitFor()
   assert.equal(await p.locator(".home31").count(),0)
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width)
   await p.locator(".accountBar16>button").first().click()
   await button(p.locator("dialog.switch16"),"Member pass").click()
   await p.getByRole("dialog",{name:"Member pass"}).waitFor()
   console.log(width,"wardrobe actions, unloaded name search, face edits, home and member pass passed")
   await p.close()
 }
}else if(prefix==="eyes"){
 const mobile=await page(320)
 await navigate(mobile,"wardrobe")
 await mobile.locator('.tile .product[aria-pressed="false"]').first().click()
 await mobile.evaluate(()=>{location.hash="studio"})
 const switchOn=p=>p.getByRole("switch",{name:"RGB eyes"})
 const toggle=switchOn(mobile)
 await toggle.waitFor()
 assert.equal(await toggle.getAttribute("aria-checked"),"false")
 assert.equal(eyeWrites.length,0)
 await toggle.click()
 await mobile.getByText(/Background on · #FF304D/).waitFor()
 assert.equal(eyeWrites.length,1)
 assert.equal(eyeWrites[0].hat,2869)
 assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth),320)
 await mobile.close()
 console.log("Closed the only Locker tab after one verified eye-only save")
 const deadline=Date.now()+68000
 while(eyeWrites.length<2&&Date.now()<deadline)await new Promise(r=>setTimeout(r,250))
 assert.equal(eyeWrites.length,2)
 assert.ok(eyeWrites[1].at-eyeWrites[0].at>=59000)
 assert.equal(eyeWrites[1].pupil_tone,0xff8626)
 assert.equal(eyeWrites[1].hat,2869)
 console.log("Background update after",eyeWrites[1].at-eyeWrites[0].at,"ms")
 for(const width of [390,1440]){
   const p=await page(width)
   await navigate(p,"studio")
   await p.getByText(/Background on · #FF8626/).waitFor()
   assert.equal(await switchOn(p).getAttribute("aria-checked"),"true")
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width)
   if(width===1440){
     await p.evaluate(()=>{location.hash="wardrobe"})
     await button(p,"Stop RGB").click()
     await button(p,"Stop RGB").waitFor({state:"detached"})
     await navigate(p,"studio")
     await switchOn(p).waitFor()
     assert.equal(await switchOn(p).getAttribute("aria-checked"),"false")
     assert.equal(eyeWrites.length,2)
   }
   console.log(width,"RGB persisted across reload and viewport fits")
   await p.close()
 }
}else if(prefix==="bags"){
 for(const width of [320,390,1440]){
  const p=await page(width)
  fixture={extra:{bag:[12000003]}}
  await navigate(p,"wardrobe")
  await button(p,"Bags").click()
  const tiles=p.locator(".tile .product")
  assert.equal(await tiles.count(),1)
  assert.match(await tiles.first().innerText(),/12000003/)
  const view=await p.evaluate(()=>JSON.parse(document.querySelector("#account-view").textContent))
  assert.equal(view.scanKeys,undefined)
  const adminView=await (await fetch(root+"/security/tester",{headers:{cookie}})).text()
  assert.ok(!JSON.parse(adminView.match(/id="account-view">([^<]+)/)[1]).scanKeys.includes("bag"))
  assert.equal(view.itemFinds.bag,undefined)
  await button(p,"Shirts").click()
  assert.equal((await tiles.allInnerTexts()).filter(t=>t.includes("12000001")).length,1)
  const recovered=tiles.filter({hasText:"12000002"})
  assert.match(await recovered.innerText(),/Recovered/i)
  await recovered.scrollIntoViewIfNeeded()
  const image=recovered.locator("img")
  await image.waitFor({state:"attached"})
  const shirt=new URL(await image.getAttribute("src"))
  assert.equal(shirt.searchParams.get("top"),"12000002")
  assert.equal(shirt.searchParams.has("bag"),false)
  fixture={extra:{}}
  await navigate(p,"wardrobe")
  await button(p,"Bags").click()
  await p.getByText(/No bags found in your avatar history/).waitFor()
  assert.equal(await tiles.count(),0)
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width)
  console.log(width,"legacy bag exclusion, worn bags, empty state and shirt isolation passed")
  await p.close()
 }
}else if(prefix==="portrait"){
 for(const width of [320,390,1440]){
  const p=await page(width)
  await navigate(p,"friends")
  await button(p,"My profile").first().click()
  const picker=p.locator(".picker27")
  await picker.waitFor()
  assert.equal(await picker.locator(".frames27 .face11").count(),6)
  for(const choice of await picker.locator("button").all()){
    await choice.click()
    assert.equal(await choice.getAttribute("aria-pressed"),"true")
    assert.ok(await choice.evaluate(b=>b.getBoundingClientRect().right<=innerWidth&&b.getBoundingClientRect().left>=0))
  }
  const owner=picker.locator(".owner29")
  assert.equal(await owner.count(),1)
  await owner.click()
  assert.equal(await p.locator(".portrait27 .prism29").count(),2)
  assert.equal(await p.locator(".portrait27 .prism29").first().evaluate(el=>getComputedStyle(el).animationName),"prism29")
  await p.emulateMedia({reducedMotion:"reduce"})
  assert.equal(await p.locator(".portrait27").first().evaluate(el=>el.getAnimations({subtree:true}).filter(a=>a.effect.target.closest(".scene27,.orn27")).length),0)
  console.log(width,"profile choices, RGB and reduced motion passed")
  await p.close()
 }
}else if(prefix==="fitcheck"){
 for(const w of [414,320,390,600,768,1440]){
  const p=await page(w)
  await navigate(p,"home")
  const model=p.locator(".fit22 .model22")
  await model.scrollIntoViewIfNeeded()
  await p.waitForTimeout(350)
  const box=await model.evaluate(el=>{
   const frame=el.getBoundingClientRect(), bar=el.querySelector("div").getBoundingClientRect()
   const avatar=el.querySelector("img").getBoundingClientRect()
   return {width:frame.width,barWidth:bar.width,gap:bar.left-avatar.right,
     bottom:frame.bottom-bar.bottom,right:frame.right-bar.right,
     center:Math.abs(bar.left+bar.width/2-frame.left-frame.width/2),
     targets:[...el.querySelectorAll("button")].map(b=>[b.offsetWidth,b.offsetHeight])}
  })
  console.log(w,box)
  if(box.width<=610&&w<700){
   assert.ok(box.barWidth<=48&&box.gap>=4&&box.right>0&&box.bottom>0)
   assert.ok(box.targets.every(([x,y])=>x>=44&&y>=44))
  }else if(w===1440)assert.ok(box.center<2)
  await button(model,"Rotate right").click()
  assert.equal(await model.locator("small").textContent(),"45°")
  await button(model,"Rotate left").click()
  assert.equal(await model.locator("small").textContent(),"0°")
  await p.close()
 }
}else if(prefix==="outage"){
 for(const w of [320,1440]){
  const p=await page(w)
  let until=0
  await p.route("**/studio/scan-job",async route=>{
    const now=Date.now()
    until||=now+1800
    const job={style:"1-5",scope:"all",first:10000000,keys:["hat","hair"],pos:0,continuous:true,total:100000,done:false,retryStopped:true,retry:until,message:"Saved checkpoint. Resume when ready."}
    await route.fulfill({json:{storage:{serverNow:now,cooldown:until,reason:"service"},running:false,history:[],checkpoints:{all:job},job}})
  })
  await p.goto(origin+"/security/tester")
  await p.getByText("Preview service unavailable").waitFor()
  assert.equal(await p.getByText(/retry automatically/).count(),0)
  assert.ok(await button(p,"Resume").isDisabled())
  await p.getByText("Preview service unavailable").waitFor({state:"hidden",timeout:5500})
  assert.ok(await button(p,"Resume").isEnabled())
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),w)
  console.log(w,"previously stopped checkpoint stays paused until manually resumed")
  await p.close()
 }
}else if(prefix==="cooldown"){
 for(const w of [320,1440]){
  const p=await page(w)
  let deadline=0
  await p.route("**/studio/scan-job",async route=>{
   const now=Date.now()+3600000
   deadline||=now+1600
   await route.fulfill({json:{storage:{serverNow:now,cooldown:deadline,reviewAfter:deadline+900000,source:"review",reason:"rate",pending:1602},running:false,history:[],checkpoints:{}}})
  })
  await p.goto(origin+"/security/tester")
  await p.getByText("Preview rate limit").waitFor()
  assert.ok(await button(p,"Start testing").isDisabled())
  await p.getByText(/No test is running/).waitFor()
  assert.equal(await p.getByText(/Reviews deferred/).count(),0)
  await p.getByText("Preview rate limit").waitFor({state:"hidden",timeout:5500})
  assert.ok(await button(p,"Start testing").isEnabled())
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),w)
  console.log(w,"cooldown released with 1 hour clock difference, no background review queue")
  await p.close()
 }
}else if(prefix==="precision"){
 for(const w of [320,1440]){
  const p=await page(w)
  p.setDefaultTimeout(8000)
  await navigate(p,"wardrobe")
  const grid=p.locator(".window44")
  await grid.waitFor()
  await grid.evaluate(g=>window.scrollTo(0,g.offsetHeight/2+g.getBoundingClientRect().top+scrollY))
  await p.waitForTimeout(350)
  const stats=await grid.evaluate(g=>[g.children.length,parseFloat(g.style.paddingTop),parseFloat(g.style.paddingBottom)])
  console.log(w,"window",stats)
  assert.ok(stats[0]<120&&stats[1]>0&&stats[2]>0)
  await grid.locator(".shot img[data-ready=yes]").first().waitFor({state:"attached"})
  await navigate(p,"vault")
  await p.locator("#indexFilters").waitFor({state:"attached"})
  assert.equal(await p.locator(".idRunner").count(),0)
  await p.goto(origin+"/security/admin")
  await p.locator('a[href="/security/tester"]').first().click()
  const finder=p.locator(".finder44")
  await p.locator(".history16").click()
  await p.locator(".log16[open]").waitFor()
  await p.keyboard.press("Escape")
  const discovery=p.locator(".find25 .runResults button").first()
  await discovery.click()
  await p.locator(".studyAdmin[open]").waitFor()
  await p.keyboard.press("Escape")
  await p.locator(".studyAdmin").waitFor({state:"detached"})
  assert.ok(await discovery.evaluate(el=>el===document.activeElement))
  for(const name of ["Coverage","Checkpoints","Health","Live"]){
   await button(finder,name).click()
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),w)
   if(name==="Coverage")assert.ok(await finder.locator(".track44").count())
  }
  await p.locator(".safe44 summary").click()
  const pass=p.getByLabel("Backup passphrase")
  await pass.fill("synthetic roundtrip")
  // Verify the actual bytes handed to the browser, even on headless builds
  // where the download event fires but filesystem downloads are disabled.
  await p.evaluate(()=>{
   const create=URL.createObjectURL.bind(URL)
   URL.createObjectURL=blob=>{window.lastBackup=blob;return create(blob)}
  })
  const download=async(name)=>{
   const [file]=await Promise.all([p.waitForEvent("download"),button(p,name).click()])
   assert.ok(file.suggestedFilename().startsWith("Locker-"))
   const data=await p.evaluate(()=>new Promise(resolve=>{
     const reader=new FileReader()
     reader.onload=()=>resolve(reader.result.split(",")[1])
     reader.readAsDataURL(window.lastBackup)
   }))
   return Buffer.from(data,"base64")
  }
  const buffer=await download("Download encrypted copy")
  assert.equal(buffer.subarray(0,8).toString(),"LOCKER01")
  await p.getByLabel("Encrypted backup",{exact:true}).setInputFiles({name:"backup.locker",mimeType:"application/octet-stream",buffer})
  await pass.fill("wrong synthetic pass")
  await button(p,"Verify & download readable JSON").click()
  await p.getByText(/Could not verify the file/).waitFor()
  await pass.fill("synthetic roundtrip")
  const data=JSON.parse(await download("Verify & download readable JSON"))
  assert.equal(data.catalogue.hat.length,100000)
  await navigate(p,"settings")
  await p.getByRole("button",{name:/Performance/}).first().click()
  await p.locator(".pulse44").waitFor()
  console.log(w,"finder, encryption, wrong key rejection, 100K export, diagnostics passed")
  await p.close()
 }
}else if(prefix==="catalogue"){
 for(const width of [320,1440]){
   const p=await page(width)
   await navigate(p,"wardrobe")
   await p.waitForSelector(".rail")
   assert.equal(await p.evaluate(()=>JSON.parse(document.querySelector("#account-view").textContent).itemFinds.hat.length),256)
   assert.equal(await p.getByRole("button",{name:/Load older|Show more/}).count(),0)
   const search=p.getByPlaceholder("Search name or ID")
   const filter=p.getByLabel("Filter results");
   const first=p.locator('.product[title*="#9000000"]').first();
   await first.waitFor();
   const heart=first.locator("..").locator(".heart");
   if(await heart.getAttribute("aria-pressed")!=="true")await heart.click();
   await filter.selectOption("Favourites");
   assert.equal(await p.locator(".tile .product").count(),1);
   await first.click();
   await filter.selectOption("Recent");
   await first.waitFor();
   await filter.selectOption("Worn");
   await p.locator('.product[title*="#2869"]').first().waitFor();
   await filter.selectOption("All");
   await search.fill(" #9000000 ");
   await first.waitFor();
   assert.equal(await p.locator(".tile .product").count(),1);
   await search.fill("")
   const grid=p.locator(".window44")
   const paging=p.waitForResponse(r=>r.url().endsWith("/studio/discoveries")&&r.request().postData()?.includes("category=hat"))
   await grid.evaluate(g=>g.scrollIntoView({block:"end"}))
   assert.equal((await paging).status(),200)
   await search.fill("9099999")
   await p.locator('.product[title*="9099999"]').waitFor()
   await search.fill("9000256")
   await p.locator('.product[title*="9000256"]').waitFor()
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width)
   await navigate(p,"vault")
   await p.locator("#indexFilters").waitFor({state:"attached"})
   assert.equal(await p.locator('input[type="date"]').count(),0)
   await p.getByLabel("Bitmoji avatar URL").fill("https://preview.bitmoji.com/avatar-builder-v3/preview/body?hat=9099998")
   await button(p,"Add missing IDs").click()
   await p.getByText(/Nothing new.*1 already in Locker/).waitFor()
   console.log(width,"100,000-item catalogue paging, lookup and off-page duplicate checks passed")
   await p.close()
 }
}else if(prefix==="controls"){
 for(const width of [320,390,1440]){
   const p=await page(width,true)
   await p.goto(origin+"/signin?switch=1")
   for(const selector of ["[name=username]","#join-password"]){
     const field=p.locator(selector)
     await field.focus()
     await p.waitForTimeout(300)
     assert.deepEqual(await field.evaluate(input=>[getComputedStyle(input).outlineStyle,
       getComputedStyle(input.closest(".field")).borderTopColor]),["none","rgb(255, 252, 0)"])
   }
   await p.close()
   const editor=await page(width)
   await navigate(editor,"wardrobe")
   const toolbar=editor.locator(".edit .panel>.line:first-child")
   const recovery=button(toolbar,"Main account recovery")
   await recovery.waitFor()
   const bounds=await recovery.boundingBox()
   assert.ok(bounds.x>=0&&bounds.x+bounds.width<=width)
   assert.equal(await editor.evaluate(()=>document.documentElement.scrollWidth),width)
   await recovery.click()
   await editor.locator("dialog[open]").getByText("Main account recovery",{exact:true}).first().waitFor()
   await navigate(editor,"studio")
   await editor.waitForSelector(".faceSet")
   assert.equal(await recovery.count(),0)
   await editor.close()
   console.log(width,"single field focus and recovery toolbar passed")
 }
}else if(prefix==="rails"){
 for(const width of [320,390,1440]){
   const p=await page(width)
   await p.emulateMedia({reducedMotion:"reduce"})
   for(const route of ["wardrobe","studio"]){
     await navigate(p,route)
     const prev=button(p,"Previous categories"),next=button(p,"Next categories")
     await next.waitFor()
     assert.equal(await prev.count(),0)
     assert.equal(await button(p,"Neutral check").count(),0)
     const row=p.locator(".rail .strip")
     const height=await row.evaluate(r=>r.offsetHeight)
     for(const step of [next,prev]){
       for(let i=0;i<40&&await step.count();i++){
         assert.ok(await row.evaluate(r=>{
           const strip=r.getBoundingClientRect()
           return [...r.parentElement.querySelectorAll(".railStep")].every(button=>{
             const rect=button.getBoundingClientRect()
             return rect.right<=strip.left-7||rect.left>=strip.right+7
           })
         }),"Category arrows must sit outside the scroll area")
         await step.click()
         await p.waitForTimeout(70)
       }
       assert.equal(await step.count(),0)
       assert.equal(await row.evaluate(r=>r.offsetHeight),height)
     }
     assert.equal(await row.evaluate(r=>r.scrollLeft),0)
     console.log(width,route,"passed")
   }
   await navigate(p,"looks")
   await p.waitForSelector(".book")
   assert.equal(await p.getByText(/presets/i).count(),0)
   await p.close()
 }
}else if(prefix==="fixtures"){
 for(const width of [320,1440]){
   const p=await page(width)
   fixture={profileName:"owner_fixture",appearance:{scene:"Eclipse",frame:"Regalia"}}
   await navigate(p,"home")
   await p.waitForSelector(".owner36",{state:"attached"})
   await p.locator(".mixer43 .try43").click()
   await p.waitForSelector(".edit .grid")
   fixture={profile:"sample",profileName:"sample_very_long_profile_name",firstVisit:true,
     appearance:{scene:"Metro",frame:"Bare"},isAdmin:false,switchable:[]}
   await navigate(p,"home")
   await p.waitForSelector("#mixTitle")
   assert.equal(await p.locator(".releaseBox").count(),0)
   assert.equal(await p.locator(".owner36").count(),0)
   assert.equal(await button(p,"Resume device draft").count(),0)
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width)
   await p.locator(".poster43 button").click()
   await button(p,"Undo last shuffle").waitFor()
   fixture={}
   await navigate(p,"home")
   await p.waitForSelector("#mixTitle")
   assert.equal(await p.locator(".releaseBox").count(),0)
   await p.reload()
   await p.waitForSelector("#mixTitle")
   assert.equal(await button(p,"Resume device draft").count(),0)
   let top
   for(const items of [{hair_tone:0x111111},{hair_tone:0xffffee},{hat:2536},{glasses:1371},
     {clothing_type:1,top:10000329,bottom:10000329},{clothing_type:3,outfit:1018545},{ring:1}]){
     fixture={items}
     await navigate(p,"studio")
     const model=p.locator(".faceSet .model").first()
     await model.waitFor()
     await p.evaluate(()=>document.fonts.ready)
     await p.waitForTimeout(550)
     const pos=await model.boundingBox()
     top??=pos.y
     assert.ok(Math.abs(pos.y-top)<1,"Head stage moved by at least one pixel")
     assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width)
   }
   console.log(width,"first mix, owner isolation, fresh start and seven fixed head-position fixtures passed")
   await p.close()
 }
}else if(prefix==="pilots"){
 for(const w of [320,1440]){
   const p=await page(w)
   await p.route("**/studio/friends",r=>{
     const fields=new URLSearchParams(r.request().postData())
     if(fields.get("action")!=="feed")return r.fallback()
     return r.fulfill({json:{posts:[{id:"example",fit:{hat:1337},author:"very_long_fixture_username",at:Date.now(),
       audience:"Friends",repostable:true,comments:[],reactions:[],following:true}]}})
   })
   await navigate(p,"home")
   await p.locator(".mixer43 .try43").click()
   await p.waitForSelector(".stage .model img")
   const read=()=>p.evaluate(()=>localStorage.getItem("locker2.studio.settings.1-5.draft"))
   const draft=await read()
   assert.ok(draft)
   await p.evaluate(()=>{location.hash="friends"})
   await button(p,"Feed").click()
   await button(p,"Following").click()
   const trial=p.locator(".story36 details summary").first()
   await trial.click()
   await button(p,"Take the hat").click()
   assert.equal(new URL(await p.locator(".photo36 img").first().getAttribute("src")).searchParams.get("hat"),"1337")
   await p.goBack()
   await button(p,"Use draft").waitFor({state:"hidden"})
   assert.equal(await read(),draft)
   assert.equal(await button(p,"Following").getAttribute("aria-pressed"),"true")
   assert.equal(await p.locator('[aria-label="Who can see this post"]').inputValue(),"only")
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),w)
   console.log(w,"remix cancellation kept draft, audience and filter")
   await p.close()
 }
}else if(prefix==="layout"){
 const dir=fs.mkdtempSync(require("os").tmpdir()+"/screens-")
 console.log("Local screenshots",dir)
 const shot=(p,name)=>p.screenshot({path:dir+"/"+name+".png"})
 await Promise.all([320,390,1440].map(async w=>{
   const p=await page(w)
   for(const name of ["home","wardrobe","studio","vault","looks","friends","settings"]){
     await navigate(p,name)
     await p.waitForSelector('main[data-view="'+name+'"]')
     await p.waitForTimeout(250)
     const width=await p.evaluate(()=>document.documentElement.scrollWidth)
     console.log(w,name,width)
     await shot(p,w+name)
     assert.equal(width,w)
     await p.evaluate(()=>{document.documentElement.style.fontSize="200%"})
     const zoomWidth=await p.evaluate(()=>document.documentElement.scrollWidth);console.log("zoom",w,name,zoomWidth);assert.equal(zoomWidth,w)
   }
   await p.close()
 }).concat([(async()=>{
   const p=await page(390,true)
   await p.goto(origin+"/signin?switch=1")
   const start=Date.now()
   let y
   for(const t of [0,7,13,19]){
     await p.waitForTimeout(Math.max(0,start+t*1000-Date.now()))
     await shot(p,"login"+t)
     const pos=await p.locator(".joinNext").boundingBox()
     y??=pos.y
     assert.ok(Math.abs(pos.y-y)<2)
     console.log("poster",t,await p.evaluate(()=>Array.from(document.querySelectorAll(".frame36"),e=>getComputedStyle(e).opacity)))
     if(!t)await p.evaluate(()=>{let form=document.querySelector(".joinForm");form.addEventListener("submit",e=>e.preventDefault());form.dispatchEvent(new Event("submit",{cancelable:true}))})
   }
   await p.close()
 })()]))
}else if(prefix==='speed'){
 for(const w of [390,1440])for(let i=0;i<5;i++){
  const p=await page(w)
  for(const visit of ['cold','repeat']){
   await navigate(p,'home')
   await p.waitForFunction(()=>document.querySelector('.coverControls button:enabled')?.offsetWidth>0)
   const home=await p.evaluate(()=>Math.round(performance.now()))
   await p.waitForFunction(()=>document.querySelector('.poster43 img')?.naturalWidth>0)
   const stats=await p.evaluate(()=>[Math.round(performance.now()),Math.round(performance.getEntriesByType('navigation')[0].responseEnd),Math.round(performance.getEntriesByType('resource').find(r=>r.name===document.querySelector('.poster43 img').src)?.duration||0)])
   await p.locator('.coverControls button').first().evaluate(b=>b.click())
   await p.waitForSelector('.edit .grid button')
   const grid=await p.evaluate(()=>Math.round(performance.now()))
   await p.evaluate(()=>{location.hash='friends'})
   await p.waitForSelector('.cxLayout')
   console.log(w,visit,home,...stats,grid,await p.evaluate(()=>Math.round(performance.now()))-grid)
  }await p.close()
 }
}else{
 for(const w of [320,390,1440]){
  const p=await page(w)
  await navigate(p,'home')
  await p.waitForSelector('#mixTitle')
  if(w<821){
   await p.locator('.mixJump').click()
   assert.equal(await p.evaluate(()=>document.activeElement.id),'mixTitle')
  }else assert.equal(await p.locator('.mixJump').isVisible(),false)
  const mixer=p.locator('.mixer43')
  await button(mixer,'Extras').click()
  const hat=mixer.locator('button[aria-pressed]').filter({hasText:/Hat/i}).first()
  await hat.click()
  const id=await hat.innerText()
  await button(mixer,'Clothes').click()
  const src=()=>mixer.locator('.poster43 img').first().getAttribute('src')
  let prev
  for(let i=0;i<3;i++){
   prev=await src()
   await mixer.locator('.poster43 button').click()
   assert.notEqual(await src(),prev)
  }
  await button(mixer,'Undo last shuffle').click()
  assert.equal(await src(),prev)
  await button(mixer,'Extras').click()
  assert.equal(await hat.innerText(),id)
  await mixer.locator('.try43').click()
  await p.waitForSelector('.edit .grid button')
  const draft=()=>p.locator('.stage .model img').first().getAttribute('src')
  assert.equal(await draft(),prev)
  await p.reload()
  await navigate(p,'home')
  await p.waitForSelector("#mixTitle")
  assert.equal(await p.locator(".releaseBox").count(),0)
  await navigate(p,"looks")
  await button(p.locator(".book"),"History").click()
  await button(p.locator(".gallery article").filter({hasText:"Last device draft"}),"Preview").click()
  await button(p,"Try this look").click()
  assert.equal(await draft(),prev)
  assert.equal(await button(p,"Hold for original").count(),0)
  await button(p,"Inspect").click()
  assert.equal(await p.locator("dialog .audit").getByText(/tone\d/i).count(),0)
  await p.locator(".equippedPalette summary").click()
  const original=await p.evaluate(()=>JSON.parse(localStorage.getItem("locker2.studio.settings.1-5.draft")).v)
  const unique=new Set(Object.entries(original).filter(([field,n])=>/_tone\d*$/.test(field)&&n>=0).map(([,n])=>n))
  assert.ok(unique.size)
  assert.equal(await p.locator(".equippedPalette strong").count(),unique.size)
  await button(p,"View appearance code").click()
  const code=await p.getByLabel("Appearance code",{exact:true}).inputValue()
  assert.deepEqual(JSON.parse(Buffer.from(code.slice(3),"base64").toString()),original)
  await p.keyboard.press("Escape")
  await p.locator(".tile .magnify").nth(2).click()
  await p.getByText("Review on this device",{exact:false}).first().click()
  await button(p,"Looks blank").click()
  await navigate(p,"vault")
  await p.getByText("Review queue · 1",{exact:false}).click()
  await button(p,"Restore suggestion").click()
  await p.getByText("Review queue · 0",{exact:false}).waitFor()
  console.log(w,'lock, three shuffles, undo, draft and resume passed')
  await p.close()
 }
 const p=await page(390,true)
 p.setDefaultTimeout(15000)
 await p.goto(origin+'/signin?switch=1')
 assert.equal(await p.locator(".posterPause").count(),0)
 await p.evaluate(()=>{navigator.credentials.get=async()=>{throw new DOMException("Cancelled","NotAllowedError")}})
 await p.locator("[data-key-login]").click()
 await p.getByText("Passkey unavailable.",{exact:false}).waitFor()
 assert.equal(await p.locator("[data-key-login]").isEnabled(),true)
 const state=await p.evaluate(()=>{window.n=0;const f=document.querySelector('.joinForm');f.addEventListener('submit',e=>{e.preventDefault();window.n++});const label=document.querySelector('.signal').innerText;f.requestSubmit=()=>f.dispatchEvent(new Event('submit',{cancelable:true}));f.requestSubmit();f.requestSubmit();return label})
 await p.waitForTimeout(8100)
 assert.deepEqual(await p.evaluate(()=>[window.n,document.querySelector('.signal').firstChild.textContent]),[1,'Still signing in…'])
 await p.evaluate(()=>window.dispatchEvent(new Event('pageshow')))
 assert.equal(await p.locator('.signal').innerText(),state)
 await p.reload()
 await p.locator("[name=username]").fill("1")
 await p.locator("#join-password").fill("wrong-fixture-password")
 await p.locator(".joinNext").click()
 await p.waitForSelector(".notice")
 assert.equal(await p.locator(".posterPause").count(),0)
 console.log('slow sign-in, duplicate protection, automatic posters and pageshow passed')
}
}finally{await b.close();server.close();fs.rmSync(process.env.DATA_DIR,{recursive:true,force:true})}})().catch(e=>{console.error(e);process.exit(1)})
