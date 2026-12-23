// For every question: is the linked packet question the right one, and is there a better one in the same packet?
const fs=require('fs');const ROOT=require('path').join(__dirname,'../..');const b=require(ROOT+'/tools/ingest/build.js');
const flat=new Map(require('../flat2.json').map(r=>[r.i,r]));
const [part,parts]=[+process.argv[2],+process.argv[3]];const D=ROOT+'/tools/ingest/corrections/';
const pw={};for(const f of fs.readdirSync(ROOT+'/data/packet-wording'))Object.assign(pw,JSON.parse(fs.readFileSync(ROOT+'/data/packet-wording/'+f)));
const files=fs.readdirSync(D).filter(f=>f.endsWith('.json')).sort((a,c)=>fs.statSync(D+c).size-fs.statSync(D+a).size).filter((f,i)=>i%parts===part);
const memo=new Map();const words=s=>{if(memo.has(s))return memo.get(s);const w=new Set(String(s||'').toLowerCase().normalize('NFKC').replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(Boolean));memo.set(s,w);return w};
const jac=(a,c)=>{a=words(a);c=words(c);if(!a.size||!c.size)return 0;let n=0;for(const x of a)if(c.has(x))n++;return n/(a.size+c.size-n)};
const txt=(q,c)=>q+' '+(c?Object.values(c).join(' '):'');
const out=[];const pks=new Map();
for(const f of files){const es=[];const rec=x=>{if(Array.isArray(x))x.forEach(rec);else if(x&&typeof x==='object'){if(x.i!=null)es.push(x);else Object.values(x).forEach(rec)}};rec(JSON.parse(fs.readFileSync(D+f)));
 for(const e of es){const r=flat.get(e.i);if(!r)continue;const u=String(r.u||'').split('#')[0];const P=b.parsedFor(r.u)||[];
  if(!P.length){out.push([e.i,-1,0,e.m]);continue}
  const w=pw[e.i]||{};const T=[txt(r.q,r.c),txt(w.q||r.q,w.c||r.c)];
  const sc=p=>Math.max(...T.map(t=>jac(t,txt(p.q,p.c))),...T.map((_,k)=>jac(k?w.q||r.q:r.q,p.q)));
  const cur=e.m>=0&&P[e.m]?sc(P[e.m]):0;if(cur>=0.8){out.push([e.i,e.m,cur,e.m]);continue}
  if(!pks.has(u)){const inv=new Map();P.forEach((p,k)=>{for(const x of words(txt(p.q,p.c)))if(x.length>4){if(!inv.has(x))inv.set(x,[]);inv.get(x).push(k)}});pks.set(u,inv)}
  const inv=pks.get(u);const cand=new Map();for(const t of T)for(const x of words(t)){const l=inv.get(x);if(l&&l.length<400)for(const k of l)cand.set(k,(cand.get(k)||0)+1)}
  let best=e.m,bs=cur;for(const [k] of [...cand].sort((a,c)=>c[1]-a[1]).slice(0,25)){const s=sc(P[k]);if(s>bs+0.05){bs=s;best=k}}
  out.push([e.i,best,bs,e.m])}}
fs.writeFileSync(`rem${part}.json`,JSON.stringify(out));
