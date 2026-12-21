const fs=require('fs');const ROOT=require('path').join(__dirname,'../..');const b=require(ROOT+'/tools/ingest/build.js');
const lm=require('./lm.json');const R=require('../flat2.json');const kh=new Map(require('../pt/khist.json'));
const pw={};for(const f of fs.readdirSync(ROOT+'/data/packet-wording'))Object.assign(pw,JSON.parse(fs.readFileSync(ROOT+'/data/packet-wording/'+f)));
const canon=s=>String(s||'').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[−–—‐]/g,'-').replace(/[×⋅·*∗]/g,'x').replace(/⁄/g,'/').replace(/&/g,'and').replace(/[{}()\[\]^_"'’“”`\s,.;:$\\]/g,'').replace(/^the/,'').replace(/degrees?|°/g,'');
const out=[];const cnt={};const c=k=>cnt[k]=(cnt[k]||0)+1;
for(const r of R){const l=lm[r.i];if(!l){c('nolink');continue}const p=(b.parsedFor(r.u)||[])[l[0]];if(!p||!p.a){c('nokey');continue}
 const w=pw[r.i]||{};const cur=w.t!=null?w.t:r.a.t;const pk=String(p.a.t||'').trim();
 if(r.f==='MC'||r.f==='Multiple Choice'){
  const pl=p.a.l||((pk.match(/^\s*\(?([WXYZ])\)?(?:[).:\s-]|$)/)||[])[1]);
  if(!pl){c('mc-noletter');continue}if(pl===r.a.l){c('mc-same');continue}c('mc-diff');out.push({k:'mc',i:r.i,ts:r.ts,s:l[1],pl,pk,l:r.a.l,t:r.a.t,c:r.c,wc:w.c,pc:p.c,q:w.q||r.q,pq:p.q,h:!!(kh.get(r.i))});continue}
 if(!pk){c('sa-empty');continue}
 if(canon(pk)===canon(cur)){c('sa-same');continue}
 out.push({k:'sa',i:r.i,ts:r.ts,s:l[1],pk,cur,t:r.a.t,ac:w.ac||r.a.ac,bac:r.a.ac,ax:r.a.ax,rj:r.a.rj,pac:p.a.ac,prj:p.a.rj,w:w.t!=null,q:w.q||r.q,h:(kh.get(r.i)||[]).some(v=>canon(v.v)===canon(pk)&&v.v!==r.a.t)});c('sa-diff')}
console.log(cnt);fs.writeFileSync('s2.json',JSON.stringify(out));
