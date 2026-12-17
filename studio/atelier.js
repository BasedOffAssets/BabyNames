// Published IDs encode their artwork. Keep existing positions stable across releases.
const families=["Celestial","Infernal","Luxury","Cyberpunk","Nature","Mythical","Christmas","Halloween","Summer"];
const motifs=["Orbit","Ember","Jewel","Circuit","Bloom","Phoenix","Frost","Phantom","Tide"];
const palettes=[
 ["Opal","#0b102b","#5537bc","#59faff","#ff99ef"],
 ["Solar","#220c20","#ba2348","#ffce56","#ff794b"],
 ["Champagne","#120f1d","#714531","#ffea9d","#fff6ee"],
 ["Voltage","#090f27","#2549cf","#29ffd6","#ff53df"],
 ["Jade","#061d23","#007970","#baff80","#6dffdc"],
 ["Orchid","#200f3a","#8731c1","#ffbfea","#89e4ff"],
 ["Glacier","#081737","#276aaa","#aeffff","#e3ebff"],
 ["Cinder","#210e32","#59268a","#ffb447","#ff774a"],
 ["Laguna","#041d38","#066598","#6cfff6","#ffce90"],
 ["Cherry","#240e23","#923463","#ffa4bd","#ffeabc"],
 ["Iris","#0e0e2c","#4b39a0","#cabaff","#74cbff"],
 ["Mint","#081c21","#126044","#70ffd9","#ffe877"]
];
const names=["Rise","Echo","Dusk","Haze","Rush","Drift","Nova","Veil"];
function decode(code){
 if(typeof code!=="string"||!/^A[0-8][0-9ab][0-7][0-8][0-9a-z]{4}$/.test(code))return null;
 const [f,p,v,m]=code.slice(1,5).split("").map(x=>parseInt(x,36));
 const seed=parseInt(code.slice(5),36);
 const [name,dark,mid,light,accent]=palettes[p];
 return {code,f,p,v,m,seed,dark,mid,light,accent,family:families[f],title:name+" "+names[v],decoration:motifs[m]};
}
module.exports={decode,families,palettes};
