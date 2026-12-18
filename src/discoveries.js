"use strict";
const fs=require("node:fs"),path=require("node:path");
const {DatabaseSync,backup}=require("node:sqlite");
const PAGE=256;

function legacy(root,name,validate=x=>x){
  try{
    const value=JSON.parse(fs.readFileSync(path.join(root,name),"utf8"));
    if(!value||typeof value!=="object"||Array.isArray(value))throw Error("Invalid "+name);
    return validate(value);
  }catch(e){if(e.code==="ENOENT")return null;throw e}
}
function validate(rows){
  for(const [style,groups] of Object.entries(rows)){
    if(!/^\d+-\d+$/.test(style)||!groups||typeof groups!=="object"||Array.isArray(groups))throw Error("Invalid style");
    for(const [key,ids] of Object.entries(groups)){
      if(!/^[a-z][a-z0-9_]*$/.test(key)||!Array.isArray(ids)||ids.some(id=>!Number.isSafeInteger(id)||id<0))
        throw Error("Invalid category");
    }
  }
  return rows;
}
function migrate(db,root){
  db.exec("BEGIN IMMEDIATE");
  try{
    const version=db.prepare("PRAGMA user_version").get().user_version;
    if(version===1){db.exec("COMMIT");return}
    if(version!==0)throw Error("Unsupported discoveries version");
    let source,recovered=false;
    try{source=legacy(root,"item-finds.json",validate)}
    catch(e){source=legacy(root,"item-finds.json.bak",validate);if(!source)throw e;recovered=true}
    if(!source){source=legacy(root,"item-finds.json.bak",validate);recovered=!!source}
    const dates=legacy(root,"discovery-times.json")||{};
    const decisions=legacy(root,"finds-review-v2.json")||{};
    db.exec(`
      CREATE TABLE finds(
        seq INTEGER PRIMARY KEY,style TEXT NOT NULL,category TEXT NOT NULL,
        id INTEGER NOT NULL,found INTEGER,decision TEXT CHECK(decision IN ('verified','invalid')),
        visible INTEGER GENERATED ALWAYS AS (
          NOT(category='hat' AND id=2009 AND style LIKE '%-5')
          AND COALESCE(decision,'')!='invalid'
          AND (category!='outfit' OR COALESCE(decision,'')='verified')
        ) STORED,
        UNIQUE(style,category,id)
      );
      CREATE TABLE metadata(recovered INTEGER NOT NULL);
    `);
    db.prepare("INSERT INTO metadata VALUES(?)").run(+recovered);
    const put=db.prepare("INSERT INTO finds(style,category,id,found,decision) VALUES(?,?,?,?,?)");
    for(const [style,groups] of Object.entries(source||{})){
      for(const [key,ids] of Object.entries(groups)){
        for(const id of Array.from(new Set(ids)).reverse()){
          const tag=key+":"+id,at=dates[style]?.[tag];
          put.run(style,key,id,Number.isSafeInteger(at)?at:null,decisions[style+":"+tag]??null);
        }
      }
    }
    db.exec(`
      CREATE INDEX pages ON finds(style,category,seq DESC) WHERE visible=1;
      CREATE INDEX waiting ON finds(style,category,seq) WHERE decision IS NULL;
      CREATE TABLE totals(style TEXT PRIMARY KEY,count INTEGER NOT NULL,pending INTEGER NOT NULL);
      INSERT INTO totals SELECT style,sum(visible),sum(decision IS NULL) FROM finds GROUP BY style;
      CREATE TRIGGER added AFTER INSERT ON finds BEGIN
        INSERT INTO totals VALUES(new.style,new.visible,new.decision IS NULL)
          ON CONFLICT(style) DO UPDATE SET count=count+new.visible,pending=pending+(new.decision IS NULL);
      END;
      CREATE TRIGGER reviewed AFTER UPDATE OF decision ON finds BEGIN
        UPDATE totals SET count=count+new.visible-old.visible,
          pending=pending+(new.decision IS NULL)-(old.decision IS NULL) WHERE style=new.style;
      END;
      PRAGMA user_version=1;
      COMMIT;
    `);
  }catch(e){db.exec("ROLLBACK");throw e}
}

function open(root){
  fs.mkdirSync(root,{recursive:true});
  const file=path.join(root,"discoveries.sqlite");
  const db=new DatabaseSync(file);
  try{
    db.exec("PRAGMA busy_timeout=3000; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL;");
    migrate(db,root);
    if(!db.prepare("PRAGMA table_info(finds)").all().some(c=>c.name==="fingerprint"))
      db.exec("ALTER TABLE finds ADD COLUMN fingerprint TEXT");
    const recovered=!!db.prepare("SELECT recovered FROM metadata").get().recovered;
    const lookup=db.prepare("SELECT visible,decision,found FROM finds WHERE style=? AND category=? AND id=?");
    const write=db.prepare(`INSERT INTO finds(style,category,id,found,decision,fingerprint) VALUES(?,?,?,?,?,?)
      ON CONFLICT(style,category,id) DO UPDATE SET decision=excluded.decision,fingerprint=excluded.fingerprint
      RETURNING found`);
    const stats=db.prepare("SELECT count,pending FROM totals WHERE style=?");
    const rows=db.prepare("SELECT category,id,visible,found FROM finds WHERE style=? ORDER BY seq DESC");
    const waiting=db.prepare("SELECT category AS key,id FROM finds WHERE style=? AND decision IS NULL ORDER BY seq DESC");
    const reviewBatch=db.prepare(`SELECT seq,id FROM finds
      WHERE style=? AND category=? AND decision IS NULL AND seq>? ORDER BY seq LIMIT 64`);
    const batch=db.prepare(`SELECT seq,id,found FROM finds WHERE style=? AND category=? AND visible=1 AND seq<?
      ORDER BY seq DESC LIMIT ?`);
    // Merge by the original sequence so shirt pagination remains stable.
    // Real top decisions (including rejected IDs) take precedence. Never
    // write a recovered ID as a successful top test.
    const recoverable=`b.category='bag' AND b.visible=1 AND b.id BETWEEN 1 AND 16777215
      AND NOT EXISTS (SELECT 1 FROM finds t WHERE t.style=b.style AND t.category='top' AND t.id=b.id)
      AND NOT EXISTS (SELECT 1 FROM finds d WHERE d.style=b.style AND d.category='dress' AND d.id=b.id AND d.visible=1)`;
    const shirts=db.prepare(`SELECT seq,id,found,0 AS recovered FROM finds
        WHERE style=:style AND category='top' AND visible=1 AND seq<:before
      UNION ALL SELECT b.seq,b.id,b.found,1 AS recovered FROM finds b
        WHERE b.style=:style AND b.seq<:before AND ${recoverable}
      ORDER BY seq DESC LIMIT :limit`);
    const recoveredShirt=db.prepare(`SELECT b.found FROM finds b WHERE b.style=? AND b.id=? AND ${recoverable}`);
    let dirty=true,copying=false,lastCopy=0,failed=false;
    let checkedAt=0,corrupt=false,groups={};
    async function snapshot(idle=()=>true){
      if(copying||(!dirty&&Date.now()-checkedAt<86400000)||Date.now()-lastCopy<300000)return;
      copying=true;dirty=false;lastCopy=Date.now();
      const tmp=file+".tmp";
      try{
        await backup(db,tmp,{rate:64});
        if(!idle()){dirty=true;return}
        const result=await new Promise((resolve,reject)=>{
          const {Worker}=require("node:worker_threads");
          const worker=new Worker(require.resolve("./audit-worker"),{workerData:tmp});
          let report;
          worker.once("message",value=>{report=value});
          worker.once("error",reject);
          worker.once("exit",code=>code||!report?reject(Error("Audit stopped")):resolve(report));
        });
        if(result.failed){corrupt=dirty=true;return}
        fs.renameSync(tmp,file+".bak");failed=corrupt=false;
        checkedAt=Date.now();groups=result.groups;
        if(idle())db.exec("PRAGMA wal_checkpoint(PASSIVE)");
      }catch{failed=dirty=true;console.warn("Discovery snapshot unavailable")}
      finally{copying=false}
    }
    function page(style,key,before=Number.MAX_SAFE_INTEGER){
      const list=key==="top"?shirts.all({style,before,limit:PAGE+1}):batch.all(style,key,before,PAGE+1);
      const more=list.length>PAGE;
      if(more)list.pop();
      return {ids:list.map(x=>x.id),...(key==="top"?{recovered:list.filter(x=>x.recovered).map(x=>x.id)}:{}),dates:Object.fromEntries(list.filter(x=>x.found!=null).map(x=>[key+":"+x.id,x.found])),
        cursor:more?list.at(-1).seq:null};
    }
    return {
      reviewBatch:(style,key,after)=>reviewBatch.all(style,key,after),
      recoveredShirt:(style,id)=>recoveredShirt.get(style,id),
      page,snapshot,get corrupt(){return corrupt},close:()=>db.close(),
      get:(style,key,id)=>lookup.get(style,key,id),
      set(style,key,id,verdict,at=null,fingerprint=null){
        if(corrupt)throw Error("Catalogue integrity check failed");
        const row=write.get(style,key,id,at,verdict,fingerprint);
        dirty=true;
        return row.found??undefined;
      },
      health(style){return {...(stats.get(style||"")||{count:0,pending:0}),checkedAt,corrupt,matches:groups[style],recovered:recovered||failed}},
      pending:style=>waiting.all(style).map(({key,id})=>({key,id})),
      all(style){
        const items={},dates={};
        for(const {category,id,visible,found} of rows.iterate(style)){
          const ids=items[category]??=[];
          if(visible)ids.push(id);
          if(found!=null)dates[category+":"+id]=found;
        }
        return {items,dates};
      }
    };
  }catch(e){db.close();throw e}
}
module.exports={open,PAGE};
