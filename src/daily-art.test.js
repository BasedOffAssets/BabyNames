"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
test("Home prioritises the current avatar without daily covers or their worker",()=>{
 const source=fs.readFileSync(require.resolve("../studio/three.tsx"),"utf8");
 assert.doesNotMatch(source,/londonDate|CoverSlide|raceCover/);
 assert.match(source,/<Art v={activeFit} r={view} priority/);
 assert.doesNotMatch(fs.readFileSync(require.resolve("./web"),"utf8"),/require\(["']\.\/daily-art/);
});
