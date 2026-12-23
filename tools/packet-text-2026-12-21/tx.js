const R=require('path').join(__dirname,'../..')+'/';const fs=require('fs');const b=require(R+'tools/ingest/build.js');const lm=require('./lm.json');const F=require('../flat2.json');
const pw={};for(const f of fs.readdirSync(R+'data/packet-wording'))Object.assign(pw,JSON.parse(fs.readFileSync(R+'data/packet-wording/'+f)));
const {execFileSync}=require('child_process');
// which ids were relinked in this working copy
const now={},was={};for(const f of execFileSync('git',['diff','--name-only','--','tools/ingest/corrections'],{cwd:R}).toString().trim().split('\n')){const a=JSON.parse(fs.readFileSync(R+f)),o=JSON.parse(execFileSync('git',['show','HEAD:'+f],{cwd:R,maxBuffer:1e9}));global.sample=global.sample||a;now[f]=a;was[f]=o}
fs.writeFileSync('corrsample.txt',JSON.stringify(global.sample).slice(0,900));
const canon=s=>String(s||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'');
const words=s=>String(s||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[’‘']/g,'').split(/[^a-z0-9]+/).filter(Boolean);
const lcs=(a,b)=>{const n=a.length,m=b.length;const d=Array.from({length:n+1},()=>new Uint16Array(m+1));for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)d[i][j]=a[i]===b[j]?d[i+1][j+1]+1:Math.max(d[i+1][j],d[i][j+1]);
 const h=[];let i=0,j=0,cur=null;const push=()=>{if(cur){h.push(cur);cur=null}};while(i<n||j<m){if(i<n&&j<m&&a[i]===b[j]){push();i++;j++}else{cur=cur||{p:[],s:[]};if(j>=m||(i<n&&d[i+1][j]>=d[i][j+1]))cur.p.push(a[i++]);else cur.s.push(b[j++])}}push();return h};
const out=[];
for(const r of F){const l=lm[r.i];if(!l||l[1]<.5)continue;const p=(b.parsedFor(r.u)||[])[l[0]];if(!p)continue;const w=pw[r.i]||{};const s=w.q!=null?w.q:r.q;if(canon(p.q)===canon(s))continue;
 const h=lcs(words(p.q),words(s)).filter(x=>x.p.join('')!==x.s.join(''));if(h.length)out.push({i:r.i,ts:r.ts,sc:l[1],f:r.f,ov:w.q!=null,p:p.q,s,h})}
fs.writeFileSync('tx.json',JSON.stringify(out));console.log(out.length);const c={};for(const x of out){const k=(x.h.every(h=>!h.s.length)?'packet has more':x.h.every(h=>!h.p.length)?'shown has more':'words differ')+(x.sc<.75?' low':'');c[k]=(c[k]||0)+1}console.log(c);
