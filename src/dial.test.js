"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {parse}=require("./handles");
test("Unified login handle policy preserves short owner names and blocks ambiguous identities",()=>{
  for(const raw of ["main","MA_IN","Admin","pRoTotYpe","constructor","__proto__","hasOwnProperty","___","toString","nаme","Kate","a b","a.b","name/","abc\n","a\u200bb","<script>","@user","abc\0"]){
    assert.equal(parse(raw),null,raw);
    assert.equal(parse(raw,true),null,raw);
  }
  for(const raw of ["1","a","aa","001","a".repeat(33)])assert.equal(parse(raw),null);
  assert.equal(parse("1",true),"1");
  assert.equal(parse("X".repeat(64),true),"x".repeat(64));
  assert.equal(parse("Nine_9"),"nine_9");
});
