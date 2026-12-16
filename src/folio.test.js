"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const path=require("node:path");
const studio=require("./private-studio");
test("Friends replaces Card Room without exposing retired assets, while supporting piercing fields",()=>{
 const root=path.join(__dirname,"..");
 const bundle=require("esbuild").buildSync({
   entryPoints:[path.join(root,"studio/main.tsx")],bundle:true,metafile:true,write:false,
   platform:"browser",jsx:"automatic",target:"es2021"
 });
 const inputs=Object.keys(bundle.metafile.inputs);
 assert.ok(inputs.some(file=>file.endsWith("studio/friends.tsx")));
 assert.ok(inputs.some(file=>file.endsWith("studio/club-tools.tsx")));
 assert.ok(inputs.some(file=>file.endsWith("studio/swatches.tsx")));
 assert.ok(!inputs.some(file=>/studio\/(editions|room|lab|foil|series|avatar-prints|selfie-render)\.js$/.test(file)));
 assert.equal(studio.assets["/studio/prints.js"],undefined);
 assert.deepEqual(studio.filter({top:15,footwear:574,nosering_septum:29,earringL_lobe1:2,browringL_ATop_tone1:123,browringL_ATop_tone9:10}),{top:15,footwear:574,nosering_septum:29,earringL_lobe1:2,browringL_ATop_tone1:123});
});
