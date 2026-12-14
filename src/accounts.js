'use strict';
const {AsyncLocalStorage}=require('node:async_hooks');
const path=require('node:path');
const scope=new AsyncLocalStorage();
const root=process.env.DATA_DIR||'/data';
const id=()=>scope.getStore()||'main';
function dir(){
 const key=id();
 if(key==='main')return root;
 if(!/^[A-Z][A-Z0-9_]{0,23}$/.test(key))throw Error('Invalid account');
 return path.join(root,'accounts',key);
}
module.exports={id,dir,run:(key,fn)=>scope.run(key,fn)};
