"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const {predictable}=require("./password-policy");
const {valid}=require("./access");

test("new passwords use code points and reject predictable whole choices",()=>{
  const short="😀".repeat(8);
  assert.equal(valid(short,short),false);
  for(const weak of ["Locker-Password-2026!", "ＡＢＣＤＥＦＧＨＩＪＫＬＭＮＯＰＱＲＳＴＵＶＷＸＹＺ",
    "River_42-123456789", "abc abc abc abc abc", "correct horse battery staple"])
    assert.equal(predictable(weak,"river_42"),true);
  const phrase="locker meadow velvet station";
  assert.equal(valid(phrase,phrase),true);
  assert.equal(predictable(phrase,"locker"),false);
});
