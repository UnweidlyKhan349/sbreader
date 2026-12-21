const G=require('./grp.json'),T=require('./tx.json');const fs=require('fs');const R=require('path').join(__dirname,'../..')+'/';const dry=process.argv[2]!=='write';
const names=new Set('Gideon GT TJ MK DY AR AI AP IL EC CH Titus Zhang Kira Replacement EDTW aq'.split(' '));
const junk=t=>{const c=t.slice(1,-1).trim();return names.has(c)||/^\d+\+?$/.test(c)||/\\circ|No, I didn|^wine|^expectationof|^Proton$|^wt \+|^logab|^log37|^120o|^xi -1|^xx$|^sin$|^1 cos$|page|^\W*GT\b|^bad C$/i.test(c)||/^[-\dA-Za-z.,\s+−–=*/^]{1,22}$/.test(c)&&!/[A-Za-z]{3,}|^[A-Z]([ .]|$)|one|two|^[a-z] [a-z]|\bof\b/.test(c)&&/^\(/.test(t)&&!/[A-Za-z]-[A-Za-z]{1,}[-A-Za-z]/.test(c.replace(/^E-Z$/,''))&&c!=='pi'};
const flat=require('../flat2.json');const by=new Map(flat.map(r=>[r.i,r]));
const res=new Map();const dropped={};
for(const x of G){let s=x.s;const ins=x.ins.filter(g=>{if(junk(g.t)){dropped[g.t]=(dropped[g.t]||0)+1;return false}return true}).sort((a,b)=>b.pos-a.pos||-1);
 if(!ins.length||x.i===95186||x.i===71639)continue;
 for(const g of ins){const t=g.t.replace(/([A-Za-z])\s?-\s([A-Za-z])/g,'$1-$2').replace(/([A-Za-z])\s-([A-Za-z])/g,'$1-$2').replace(/^([(\[])\s+/,'$1').replace(/\s+([)\]])$/,'$1');
  if(g.mode==='after'){let p=g.pos;
   // step over what the packet has between the word and the guide: a closing mark, an exponent, a dollar
   const rest=s.slice(p);const m=/^(?:[’'”"]|\^\([^)]*\)|\^\S+|_\([^)]*\)|[+−-](?=[\s,.?)])|[)\]](?!\w))*/.exec(rest);p+=m[0].length;const m2=/^(?: ?[λθπφωαβγδσμτεΔΩ](?![a-z])| ?\((?:θ|x|t)\)|[>′″|°])+/.exec(s.slice(p));if(m2)p+=m2[0].length;
   const comma=/[,;:.?]\s*[”"]?\s*$/.test(g.pre)&&/^[,;:.?]/.exec(s.slice(p));if(comma)p+=1;
   s=s.slice(0,p)+' '+t+(/^[A-Za-z0-9(]/.test(s.slice(p))?' ':'')+s.slice(p)}
  else s=s.slice(0,g.pos)+t+' '+s.slice(g.pos)}
 res.set(x.i,s)}
// "Is it:" and the like at the end of the question
let isit=0;const L=[];
for(const x of T){if(x.sc<.6)continue;const cur=res.get(x.i)||x.s;if(/\b(is|was|are|were) (it|they)\b[^?]*$/i.test(cur))continue;
 const m=/[.?!:]["”]?\s*((?:Is|Was|Are|Were) (?:it|they)\b[^.?]{0,60}?:?)\s*(?=(?:\(?[aA][.)]?\s|\(?[wW]\)|$))/.exec(x.p);if(!m)continue;const c=by.get(x.i).c;if(!c)continue;
 let add=m[1].trim().replace(/\s*:$/,':');res.set(x.i,cur.trim()+' '+add);isit++;L.push(x.i+' '+cur.slice(-45)+' ⟦'+add+'⟧')}
console.log(res.size,'isit',isit);console.log(L.join('\n'));console.log(JSON.stringify(dropped));
const k=[...res.keys()].filter(i=>G.some(g=>g.i===i));for(let n=0;n<k.length;n+=Math.ceil(k.length/45))console.log(k[n],'|',res.get(k[n]).slice(0,330));
fs.writeFileSync('ins.json',JSON.stringify([...res]));
if(!dry){const bank=new Map();for(const f of fs.readdirSync(R+'data/bank')){if(/^(index|aliases)/.test(f))continue;for(const p of JSON.parse(fs.readFileSync(R+'data/bank/'+f)))for(const q of p.q)bank.set(q.i,f)}
 const per={};for(const [i,q] of res){const f=bank.get(i);per[f]??=fs.existsSync(R+'data/packet-wording/'+f)?JSON.parse(fs.readFileSync(R+'data/packet-wording/'+f)):{};(per[f][i]??={}).q=q}
 for(const f in per)fs.writeFileSync(R+'data/packet-wording/'+f,'{\n'+Object.keys(per[f]).sort((a,b)=>a-b).map(i=>JSON.stringify(i)+':'+JSON.stringify(per[f][i])).join(',\n')+'\n}\n');console.log('written')}
