"use client"
import {createPortal} from "react-dom"
import dynamic from "next/dynamic"
import {useState,useEffect} from "react"
import skins from "./skins"
const Locker=dynamic(()=>import("./Locker"),{ssr:false})
const sleep=n=>new Promise(r=>setTimeout(r,n))
export default function Proof(){
 const [status,out]=useState("loading"),[sample,set]=useState(false)
 useEffect(()=>{if(location.search)set(true);else out("testing")},[])
 const [root,mount]=useState(null)
 async function check(e){
 const frame=e.target,w=frame.contentWindow,d=w.document,issues={},counts={}
 mount(d.body)
 for(let i=0;i<100&&!d.querySelector(".lead7");i++)await sleep(120)
 if(!d.querySelector(".lead7"))return out(d.body.innerText.slice(0,250)||"no app")
 await d.fonts.ready
 let n=0
 for(const tab of ["home","wardrobe","studio","vault","collection"]){
 location.hash=tab;await sleep(500)
 for(const size of [360,390,768,1280,1680]){
 frame.width=size;frame.style.width=size+"px"
 for(const theme of ["original","orbit","mint","heat","flash"]){
 d.documentElement.dataset.finish=theme
 await sleep(80)
 const flag=s=>{const key=tab+" "+s;issues[key]??=[];if(!issues[key].includes(size))issues[key].push(size);counts[theme]=(counts[theme]||0)+1}
 if(d.documentElement.scrollWidth>size+2)flag("page width")
 const seen=new Map()
 for(const b of d.querySelectorAll("button,h1,h2,label,summary")){
 const r=b.getBoundingClientRect()
 if(!r.width||!r.height||!b.innerText.trim()||r.top>2200)continue
 const a=b.parentElement,desc=a.className+"."+b.className
 if(b.scrollWidth>b.clientWidth+4&&b.clientWidth>20&&!b.querySelector("img,svg,canvas")&&w.getComputedStyle(b).textOverflow!=="ellipsis")flag("overflow "+desc.slice(0,44))
 if(!seen.has(a))seen.set(a,[])
 for(const t of seen.get(a))if(Math.min(r.right,t.right)-Math.max(t.left,r.left)>4&&Math.min(r.bottom,t.bottom)-Math.max(r.top,t.top)>4)flag("intersection "+desc.slice(0,44))
 seen.get(a).push(r)
 }
 out(JSON.stringify({n:++n,counts,issues}))
 }
 }
 }
 }
 return sample?<><style>{skins+" *{animation:none!important;transition:none!important}"}</style><Locker/></>:<><pre style={{whiteSpace:"pre-wrap"}}>{status}</pre>{status!=="loading"&&<iframe title="sample" height="850" width="1280" style={{maxWidth:"none",border:0}} ref={el=>{if(el&&!el.dataset.ran){el.dataset.ran="1";setTimeout(()=>check({target:el}),100)}}}/>} {root&&createPortal(<><style>{skins+" *{animation:none!important;transition:none!important;box-sizing:border-box}body{margin:0}"}</style><Locker/></>,root)}</>
}
