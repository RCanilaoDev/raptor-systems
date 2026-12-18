const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const code=fs.readFileSync(__dirname+'/../assets/consultation-form.js','utf8');

function make(path='/contact/',{analytics=true,preview=false,ok=true}={}) {
  class Node {
    constructor(tag='input',value=''){this.tag=tag;this.value=value;this.textContent='';this.dataset={};this.children=[];this.listeners={};this.attributes={};this.checked=false;this.required=false;this.disabled=false;this.validity='';}
    append(x){this.children.push(x);}
    add(x){this.children.push(x);if(x.selected)this.value=x.value;}
    querySelector(selector){return selector==='span'?this.marker:undefined;}
    closest(){return this.label;}
    setCustomValidity(v){this.validity=v;}
    setAttribute(k,v){this.attributes[k]=v;}
    removeAttribute(k){delete this.attributes[k];}
    addEventListener(event,fn){this.listeners[event]=fn;}
    focus(){this.focused=true;}
    insertBefore(node){this.children.push(node);this.inserted=node;}
  }
  const field=(value='',required=false)=>{const f=new Node('input',value);f.required=required;f.label=new Node('label');f.label.marker=new Node('span');f.label.marker.textContent=required?'(required)':'(optional)';return f};
  const fields={name:field('',true),email:field('',true),website:field('',true),phone:field(),message:field('',true),botcheck:field(),access_key:field('MOCK_ONLY'),subject:field('Mock request'),from_name:field('Mock site')};
  fields.namedItem=k=>fields[k];
  const form=new Node('form');form.elements=fields;form.action='https://api.web3forms.com/submit';
  const result=new Node('p'),button=new Node('button'),group=new Node('div');
  button.textContent='Request a Website Consultation';
  form.querySelector=s=>s==='button[type="submit"]'?button:group;
  form.reportValidity=()=>[fields.name,fields.email,fields.website,fields.message].every(f=>!f.validity&&(!f.required||f.value.length>0));
  form.reset=()=>{for(const k of ['name','email','website','phone','message'])fields[k].value='';};
  const events=[],payloads=[],head=new Node('head');
  const doc={head,getElementById:id=>id==='consultation-form'?form:result,createElement:tag=>new Node(tag),dispatchEvent:e=>events.push(e.type)};
  class Option {constructor(text,value,def,selected){Object.assign(this,{text,value,defaultSelected:def,selected});}}
  const window={raptorConsent:{analytics},dataLayer:[]};
  const context={document:doc,window,location:new URL('https://'+(preview?'preview.test':'raptorconsultinggroup.com')+path),URL,URLSearchParams,Option,CustomEvent:class{constructor(type){this.type=type}},AbortController,setTimeout,clearTimeout,fetch:async(url,opts)=>{assert.equal(url,form.action);payloads.push(JSON.parse(opts.body));return {ok,json:async()=>({success:ok})}}};
  vm.runInNewContext(code,context);
  const select=group.inserted.children.find(x=>x.tag==='select');
  const change=(field,value)=>{field.value=value;form.listeners.input({target:field});};
  const fill=({website='',interest='ai_training',message='Mock QA request'}={})=>{change(fields.name,'Mock Person');change(fields.email,'mock@example.test');change(fields.website,website);change(select,interest);change(fields.message,message);};
  const submit=()=>form.listeners.submit({preventDefault(){}});
  return {form,fields,select,window,events,payloads,button,result,fill,change,submit};
}
(async()=>{
 const a=make();assert.equal(a.fields.website.required,false);assert.equal(a.fields.website.label.marker.textContent,'(optional)');assert.equal(a.select.value,'not_sure');
 a.fill();await a.submit();assert.equal(a.payloads.length,1);assert.equal(a.payloads[0].service_interest,'AI training and integration');assert.equal(a.payloads[0].inquiry_source,'contact_page');assert(!('website' in a.payloads[0]));
 assert.deepEqual(a.window.dataLayer.map(x=>x.event),['raptor_lead_started','raptor_lead_confirmed']);assert.equal(a.window.dataLayer[1].service_interest,'ai_training');
 assert(!/Mock Person|mock@example|Mock QA/.test(JSON.stringify(a.window.dataLayer)));assert.equal(a.events.filter(x=>x==='raptor:consultation-success').length,1);assert.equal(a.button.disabled,true);await a.submit();assert.equal(a.payloads.length,1);
 console.log('PASS contact optional website, categorized lead, no PII in analytics, old success event, duplicate guard');
 const denied=make('/contact/?source=website-optimization',{analytics:false});assert.equal(denied.select.value,'website_optimization');denied.fill({interest:'website_optimization'});await denied.submit();assert.equal(denied.payloads[0].inquiry_source,'website_optimization_referral');assert.equal(denied.window.dataLayer.length,0);
 console.log('PASS consent denied still accepts lead without analytics');
 const opt=make('/website-optimization/');assert.equal(opt.fields.website.required,true);assert.equal(opt.select.value,'website_optimization');opt.fill({website:'ftp://example.test'});await opt.submit();assert.equal(opt.payloads.length,0);opt.change(opt.fields.website,'https://example.test');await opt.submit();assert.equal(opt.payloads[0].inquiry_source,'website_optimization_page');
 console.log('PASS dedicated optimization URL requirement and HTTP(S) validation');
 const fail=make('/contact/',{ok:false});fail.fill();await fail.submit();assert.equal(fail.window.dataLayer.filter(x=>x.event==='raptor_lead_confirmed').length,0);assert.equal(fail.fields.name.value,'Mock Person');assert.equal(fail.button.disabled,false);
 console.log('PASS failed provider response preserves inputs and suppresses conversion');
 const bot=make();bot.fill();bot.fields.botcheck.checked=true;await bot.submit();assert.equal(bot.payloads.length,0);bot.fields.botcheck.checked=false;bot.change(bot.fields.message,'  ');await bot.submit();assert.equal(bot.payloads.length,0);
 console.log('PASS honeypot and blank message rejection');
 const preview=make('/contact/',{preview:true});preview.fill();await preview.submit();assert.equal(preview.window.dataLayer.length,0);
 console.log('PASS preview analytics exclusion');
 const malformed=make('/contact/?source=some-private-string');malformed.fill({interest:'invalid'});await malformed.submit();assert.equal(malformed.payloads[0].service_interest,'Not sure yet');assert.equal(malformed.payloads[0].inquiry_source,'contact_page');assert(!JSON.stringify(malformed.window.dataLayer).includes('some-private-string'));
 console.log('PASS unknown categories and query values not exported');
})().catch(e=>{console.error(e);process.exitCode=1});
