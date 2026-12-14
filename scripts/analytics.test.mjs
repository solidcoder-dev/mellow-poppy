import test from "node:test";
import assert from "node:assert/strict";
import {createTracker,analyticsCookieNames} from "../assets/js/analytics.mjs";

function harness(initial=false,bookId="better-together") {
  let allowed=initial;
  const calls=[];
  const tracker=createTracker({
    allowed:()=>allowed,start:()=>calls.push(["start"]),stop:()=>calls.push(["stop"]),
    send:(name,params)=>calls.push([name,params]),
    page:{page_location:"https://example.test/books/better-together/"},bookId
  });
  return {tracker,calls,choose:value=>{allowed=value;tracker.sync();}};
}
test("no analytics before accepting or after rejection",()=>{
  const {tracker,calls,choose}=harness();
  assert.equal(tracker.sync(),false);
  assert.equal(tracker.track("click_amazon",{book_id:"better-together"}),false);
  choose(false);
  assert.deepEqual(calls,[]);
});
test("accept sends one page view and one book view, without duplicates",()=>{
  const {tracker,calls,choose}=harness();
  choose(true);tracker.sync();choose(true);
  assert.deepEqual(calls.map(c=>c[0]),["start","page_view","view_book"]);
});
test("track stable IDs and stop on withdrawal; do not recount the page",()=>{
  const {tracker,calls,choose}=harness(true);
  tracker.sync();
  assert.equal(tracker.track("download_coloring_page",{book_id:"better-together",sample_id:"reading-a-story"}),true);
  assert.equal(tracker.track("click_amazon",{book_id:"better-together"}),true);
  choose(false);assert.equal(tracker.track("click_amazon",{book_id:"better-together"}),false);
  choose(true);
  assert.deepEqual(calls.map(c=>c[0]),["start","page_view","view_book","download_coloring_page","click_amazon","stop","start"]);
});
test("unknown events and missing identifiers are not sent",()=>{
  const {tracker,calls}=harness(true,"");
  tracker.sync();
  assert.equal(tracker.track("purchase",{}),false);
  assert.equal(tracker.track("download_coloring_page",{book_id:"x"}),false);
  assert.deepEqual(calls.map(c=>c[0]),["start","page_view"]);
});
test("cookie cleanup is scoped to the website's analytics prefix",()=>{
  assert.deepEqual(analyticsCookieNames("other=1; _ga=2; mp_ga=3; mp_ga_XJERV357RY=4; mp_gaevil=5"),["mp_ga","mp_ga_XJERV357RY"]);
});
