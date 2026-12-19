"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
test("Daily artwork is supplied by the current home, without the retired server worker",()=>{
 const source=fs.readFileSync(require.resolve("../studio/three.tsx"),"utf8");
 assert.match(source,/londonDate/);
 assert.match(source,/Europe\/London/);
 assert.doesNotMatch(fs.readFileSync(require.resolve("./web"),"utf8"),/require\(["']\.\/daily-art/);
});
