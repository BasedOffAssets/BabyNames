"use strict";

// Compare whole choices locally. Never transform the password used for sign-in.
const common = new Set([
  "password", "password1", "p4ssw0rd", "passw0rd", "letmein", "iloveyou",
  "iloveyouforever", "qwerty", "qwertyuiop", "qwertyuiopasdfghjkl",
  "qwertyuiopasdfghjklzxcvbnm", "abcdefghijklmnopqrstuvwxyz",
  "1234567890", "123456789", "12345678", "123456", "12345", "1234",
  "correcthorsebatterystaple", "thisismypassword", "thisisapassword",
  "mysecretpassword", "changeme", "welcome", "administrator", "admin",
  "locker", "lockerpassword", "snapchat", "snapchatpassword", "bitmoji",
]);
const simplify = s => s.normalize("NFKC").toLowerCase().replace(/[\s\p{P}\p{S}]/gu,"");
function predictable(value, username = "") {
  const word = simplify(value);
  const name = simplify(username);
  const base = word.replace(/[0-9]+$/, "");
  if (common.has(word) || common.has(base) ||
      (name.length >= 3 && word.startsWith(name) && /^[0-9]*$/.test(word.slice(name.length)))) return true;
  // Include repeated short strings even when separated by spaces or punctuation.
  const sample = word || value.trim();
  for (let size = 1; size <= Math.min(12, sample.length / 2); size++) {
    if (sample.length % size === 0 && sample.slice(0,size).repeat(sample.length / size) === sample)
      return true;
  }
  return false;
}
const guidance = "Choose a less predictable password. Try several unrelated words or a password manager.";
module.exports = { predictable, guidance };
