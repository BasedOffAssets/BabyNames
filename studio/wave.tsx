import {useId} from "react";

// A fine line print, resized independently of the heading and controls.
export function Wave(){
 const id="wave"+useId().replace(/[^a-z0-9]/gi,"");
 return <svg className="wave34" aria-hidden="true" viewBox="0 0 800 160" preserveAspectRatio="none" fill="none">
   <defs><linearGradient id={id}>
     <stop stopColor="currentColor" stopOpacity="0"/><stop offset=".45" stopColor="currentColor"/>
     <stop offset=".74" stopColor="#fff" stopOpacity=".65"/><stop offset="1" stopColor="currentColor" stopOpacity=".08"/>
   </linearGradient></defs>
   <g stroke={"url(#"+id+")"} strokeWidth=".85">
    {Array.from({length:36},(_,i)=><path key={i} d={`M0 ${160-i*2} C180 ${260-i*8} 225 ${-140+i*9} 397 ${60+i*3} S586 ${-10+i*5} 825 ${i*4-60}`}/>)}
   </g>
 </svg>
}
