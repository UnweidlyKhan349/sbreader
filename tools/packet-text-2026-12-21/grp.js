const T=require('./tx.json');const fs=require('fs');
const W=/[A-Za-z0-9\u00c0-\u024f]+/g;const nw=w=>w.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const toks=s=>[...s.replace(/[’‘']/g,'\u0001').replace(/(\w)\u0001(\w)/g,'$1$2').matchAll(W)]; // positions unreliable with apostrophes, so do own
function tk(s){const o=[];let m;const re=/[A-Za-z0-9\u00c0-\u024f]+(?:[’‘'][A-Za-z]+)*/g;while(m=re.exec(s))o.push({w:nw(m[0].replace(/[’‘']/g,'')),b:m.index,e:m.index+m[0].length});return o}
const out=[];
for(const x of T){if(x.sc<.6)continue;const P=tk(x.p),S=tk(x.s);const n=P.length,m=S.length;const d=Array.from({length:n+1},()=>new Uint16Array(m+1));
 for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)d[i][j]=P[i].w===S[j].w?d[i+1][j+1]+1:Math.max(d[i+1][j],d[i][j+1]);
 const map=new Array(n).fill(-1);let i=0,j=0;while(i<n&&j<m){if(P[i].w===S[j].w){map[i]=j;i++;j++}else if(d[i+1][j]>=d[i][j+1])i++;else j++}
 const re=/\([^()\[\]]{2,160}\)|\[[^\[\]]{2,160}\]/g;let g;const ins=[];while(g=re.exec(x.p)){const a=P.findIndex(t=>t.b>=g.index),z=P.findLastIndex(t=>t.e<=g.index+g[0].length);if(a<0||z<a)continue;
  let all=true;for(let k=a;k<=z;k++)if(map[k]>=0)all=false;if(!all)continue;
  const prev=a?map[a-1]:-2,next=z+1<n?map[z+1]:-3; if(prev===-1&&next===-1)continue;
  // where: after the matched word before it, before any punctuation-less gap
  let pos=prev>=0?S[prev].e:next>=0?S[next].b:null;if(pos==null)continue;
  if(prev>=0&&next>=0&&next!==prev+1)continue;
  const pre=prev>=0?x.p.slice(P[a-1].e,g.index):'';ins.push({t:g[0].replace(/\s+/g,' '),pos,pre,mode:prev>=0?'after':'before'})}
 if(ins.length)out.push({i:x.i,ts:x.ts,s:x.s,p:x.p,ov:x.ov,ins})}
fs.writeFileSync('grp.json',JSON.stringify(out));const u={};for(const x of out)for(const g of x.ins)u[g.t]=(u[g.t]||0)+1;console.log(out.length,Object.keys(u).length);console.log(Object.entries(u).map(([k,v])=>k+(v>1?'×'+v:'')).join(' ').slice(0,60000));
