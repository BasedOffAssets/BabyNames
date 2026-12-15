"use client";
import {openEditions} from "../editions"
export default function Cards(){
 function start(destination){
 localStorage.setItem("locker.editions.1.fixture9","[0,1,2,3]")
 openEditions({label:(k,n)=>k+" "+n,style:"fixture9",catalog:{},locks:[],wear:()=>{},sound:()=>{},options:{destination,grading:true,canWear:()=>false,image:()=>""}})
 }
 return <div>{["binder","lab","boxes","desk"].map(x=><button key={x} onClick={()=>start(x)}>{x}</button>)}</div>
}
