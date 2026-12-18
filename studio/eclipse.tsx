import {ArtScene,ArtFrame} from "./collection-art";

const prism={dark:"#07051b",mid:"#5120ad",light:"#39ffff",accent:"#ff4ccf",v:5,seed:1517};
export function Eclipse({id}){
 return <ArtScene id={id} art={{...prism,f:13}}/>;
}
export function Regalia({id}){
 return <ArtFrame id={id} art={{...prism,m:14}}/>;
}
