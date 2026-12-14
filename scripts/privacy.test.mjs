import test from "node:test";
import assert from "node:assert/strict";
import {consentKey, day, parseConsent, createConsentStore, analyticsAllowed} from "../assets/js/privacy.mjs";

const config = {version:1, days:365};
const now = 1700000000000;
const storage = () => { const data=new Map(); return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}; };
test("unknown, malformed and future consent fail closed", () => {
  for (const raw of [null,"{","{}",JSON.stringify({version:1,choice:"accepted",at:now+1})]) assert.equal(parseConsent(raw,config,now),null);
  assert.equal(analyticsAllowed(),false);
});
test("accept, reject and reload share the same record", () => {
  const s=storage(), a=createConsentStore(s,config,()=>now);
  assert.equal(a.current(),null);
  a.choose("accepted");
  const b=createConsentStore(s,config,()=>now);
  assert.equal(b.current().choice,"accepted");
  b.choose("rejected");
  assert.equal(a.read().choice,"rejected");
  assert.equal(JSON.parse(s.getItem(consentKey)).version,1);
});
test("consent expires and policy changes invalidate it", () => {
  const s=storage(); let time=now;
  const a=createConsentStore(s,config,()=>time);
  a.choose("accepted");
  assert.equal(createConsentStore(s,{...config,version:2},()=>time).current(),null);
  time+=365*day;
  assert.equal(a.current(),null);
});
test("blocked storage is page-local and fails closed on reload", () => {
  const s={getItem(){throw Error("blocked")},setItem(){throw Error("blocked")}};
  const a=createConsentStore(s,config,()=>now);
  assert.equal(a.current(),null);
  assert.equal(a.choose("accepted").choice,"accepted");
  assert.equal(a.choose("rejected").choice,"rejected");
  assert.equal(createConsentStore(s,config,()=>now).current(),null);
});
