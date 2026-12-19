import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const full=fs.readFileSync(new URL('../assets/site.js',import.meta.url),'utf8');
const source=full.slice(full.indexOf('const callbackForm ='));
const handlers={};
const scripts=[];
let observerCallback, posts=0, token='', resets=0, resumed;
let nextOk=true, hold;
const status={dataset:{},textContent:''};
const button={textContent:'Solicită un apel',disabled:false};
const form={action:'/api/programare',querySelectorAll:()=>[],querySelector:()=>button,
  addEventListener:(type,fn)=>{handlers[type]=fn;},reportValidity:()=>true,reset:()=>resets++,requestSubmit:()=>{resumed=handlers.submit({preventDefault(){}});}};
const fakeWindow={matchMedia:()=>({matches:false,addEventListener(){}}),turnstile:{reset(){token='';}}};
class Observer {constructor(fn,options){observerCallback=fn;assert.equal(options.rootMargin,'1200px');} observe(target){assert.equal(target,form);} disconnect(){}}
fakeWindow.IntersectionObserver=Observer;
vm.runInNewContext(source,{
  document:{querySelector:s=>s==='#callback-form'?form:status,createElement:()=>({}),head:{appendChild:s=>scripts.push(s)}},
  window:fakeWindow,
  IntersectionObserver:Observer,
  FormData:class {get(){return token;}},
  fetch:async()=>{posts++;if(hold)await hold;return {ok:nextOk,json:async()=>({message:'Test gateway unavailable'})};},
  trackConversion(){},
});
assert.equal(scripts.length,0,'No initial anti-spam download');
await handlers.submit({preventDefault(){}});
assert.equal(posts,0,'No request without security token');
assert.equal(status.dataset.state,'');
assert.equal(scripts.length,1);
observerCallback([{isIntersecting:true}]);
handlers.focusin();
assert.equal(scripts.length,1,'Download only once');
token='mock-server-verified-token';
await handlers.submit({preventDefault(){}});
assert.equal(posts,1);
assert.equal(resets,1);
assert.equal(status.dataset.state,'success');
assert.equal(button.disabled,false);
// Submitting before verification resumes only after a genuine widget success.
await handlers.submit({preventDefault(){}});
assert.equal(posts,1);
token='fresh-mock-token';
fakeWindow.appointmentVerified();
await resumed;
assert.equal(posts,2);
assert.equal(status.dataset.state,'success');
fakeWindow.appointmentVerified();
assert.equal(posts,2,'A repeated callback never sends a duplicate');
assert.equal(status.dataset.state,'success','Widget refresh preserves the send confirmation');
// Expiry or errors cancel the pending intent and preserve entered fields.
await handlers.submit({preventDefault(){}});
fakeWindow.appointmentExpired();
token='another-mock-token';fakeWindow.appointmentVerified();
assert.equal(posts,2);
fakeWindow.appointmentProtectionError();assert.equal(status.dataset.state,'error');
fakeWindow.appointmentProtectionTimeout();assert.equal(status.dataset.state,'error');
// Double clicks cannot send concurrent requests; failed requests reset used tokens.
let release;hold=new Promise(resolve=>{release=resolve;});nextOk=false;
const first=handlers.submit({preventDefault(){}});
await handlers.submit({preventDefault(){}});
assert.equal(posts,3);
release();await first;hold=null;
assert.equal(status.dataset.state,'error');assert.equal(token,'');
assert.equal(resets,2,'A failed send preserves form fields');
assert.equal(button.disabled,false);
console.log('PASS: token required; resume after verification; no duplicate sends; expiry/error handling; consumed token reset; fields preserved on failure.');



