import {useEffect,useRef} from "react";

// Observe the end of the rendered results, including virtual grid spacers.
export function CatalogueEnd({advance,failed,loading,exact,delay=0}) {
  const anchor=useRef<HTMLDivElement>(null);
  const latest=useRef(advance);
  latest.current=advance;
  useEffect(()=>{
    if(loading||failed)return;
    if(exact){
      const timer=setTimeout(()=>latest.current(),250);
      return ()=>clearTimeout(timer);
    }
    const el=anchor.current;
    if(!el)return;
    if(!window.IntersectionObserver){
      const check=()=>{if(el.getBoundingClientRect().top<innerHeight+700)latest.current()};
      window.addEventListener("scroll",check,true);
      check();
      return ()=>window.removeEventListener("scroll",check,true);
    }
    let timer=0;
    const observer=new IntersectionObserver(entries=>{
      if(entries.some(e=>e.isIntersecting)){
        observer.disconnect();
        timer=window.setTimeout(()=>latest.current(),delay);
      }
    },{rootMargin:"700px 0px"});
    observer.observe(el);
    return ()=>{clearTimeout(timer);observer.disconnect()};
  },[loading,failed,exact,delay]);
  return <div ref={anchor} className="catalogueEnd" role="status">
    {failed?<button onClick={advance}>Couldn’t load items. Retry</button>:loading?"Loading items…":null}
  </div>
}
