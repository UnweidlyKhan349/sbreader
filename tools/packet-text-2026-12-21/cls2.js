const S=require('./s2.json').filter(x=>x.k==='sa');
const strip=(s)=>{s=String(s).replace(/`/g,'').replace(/\s+/g,' ').trim();let p;do{p=s;
 s=s.replace(/^\s*(?:ANSWER|ANS)\s*[:.]\s*/i,'').replace(/^[A-DW-Z]\s*(?:--|\))\s*/,'');
 s=s.replace(/\s*[\(\[{]\s*(?:pron|reasoning|solution|solve|note|explanation|read|take in|must|do not|accept|also accept|acceptable|prompt|or equivalent|in any order|any order|either order|in either order|order|need|allow|because|since|see|hint|from|source|author|written)\b[^\]\)]*[\]\)]?\.?$/i,'');
 s=s.replace(/\s*[;,(]?\s*\b(?:do not accept|also accept|accept|solution|explanation|note)\b\s*:?.*$/i,'');
 s=s.replace(/\s*\[[^\]\d=^][^\]]*\]?$/,'').replace(/\s*\[\d+,[^\]]*\]?$/,'').replace(/\s*\($/,'').replace(/[.;,:\s]+$/,'')}while(s!==p);return s};
const canon=s=>String(s||'').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[−–—‐]/g,'-').replace(/[×⋅·*∗]/g,'x').replace(/⁄/g,'/').replace(/&/g,'and').replace(/[{}()\[\]^_"'’‘“”`\s,.;:$\\]/g,'').replace(/^the/,'').replace(/degrees?|°/g,'').replace(/and/g,'');
const spoken=s=>canon(String(s).toLowerCase().replace(/[−–—‐]/g,'-').replace(/\btheta\b/g,'θ').replace(/\bpi\b/g,'π').replace(/(?:the )?square ?root of|squareroot of|\bsqrt\b|\broot\b/g,'√').replace(/ over |divided by/g,'/').replace(/\bnegative |\bminus /g,'-').replace(/ plus /g,'+').replace(/ times /g,' x ').replace(/\bto the (?:power of )?/g,'').replace(/ squared/g,'2').replace(/ cubed/g,'3').replace(/\bpercent\b/g,'%').replace(/\bi{1,3}\b/g,m=>m.length+''))
 .replace(/x/g,'');
function lev(a,b){const d=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){let p=d[0];d[0]=i;for(let j=1;j<=b.length;j++){const t=d[j];d[j]=Math.min(d[j]+1,d[j-1]+1,p+(a[i-1]===b[j-1]?0:1));p=t}}return d[b.length]}
const sub=(a,b)=>{let i=0;for(const ch of b)if(ch===a[i])i++;return i===a.length};
const C={};const put=(k,x)=>(C[k]=C[k]||[]).push(x);
for(const x of S){x.p=strip(x.pk);const a=canon(x.p),b=canon(x.cur);
 if(!a){put('empty',x);continue}
 if(a===b){put('format',x);continue}
 if(spoken(x.p)===spoken(x.cur)){put('math',x);continue}
 const let_=/^[a-z\-\/]+$/;if(let_.test(a)&&let_.test(b)&&Math.min(a.length,b.length)>=4&&lev(a,b)<=2){put('typo',x);continue}
 const mathy=/[\d√πθλμ^=]/.test(x.cur)&&/[^a-z]|^.{1,3}$/.test(a);
 if(mathy&&a.length<b.length&&sub(a,b)&&!(b.replace(/^-/,'')===a)){put(x.h?'lostH':'lost',x);continue}
 if(a.length>=3&&b.startsWith(a)&&!mathy){put(x.h?'shortH':'short',x);continue}
 if(a.includes(b)){put(x.h?'longH':'long',x);continue}
 put(x.h?'diffH':'diff',x)}
for(const k in C)console.log(k,C[k].length);require('fs').writeFileSync('c2.json',JSON.stringify(C));
