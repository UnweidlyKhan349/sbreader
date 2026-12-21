const R=require('path').join(__dirname,'../..')+'/';const fs=require('fs');const {execFileSync}=require('child_process');
const dry=process.argv[2]!=='write';
let D=require('./dec.json');const mc=require('./mc2.json');
const ids=s=>new Set(s.trim().split(/[\s,]+/).map(Number));
const xk=ids(`124976 92139 92150 104666 106564 92680 115021 94459 92702 90464 90902 92467 91426 92562 92617 90482 92251 92181 49982 126039 108925 56695 30068 89491 114066 103719 35151 30193 31925 92804 93009 3348 6134 51541 34774 91350 103719`);
const names=x=>x.i>=30155&&x.i<=30205&&/\([A-Za-z ]+\)p?$/.test(x.p);
D=D.filter(x=>!xk.has(x.i)&&!names(x));
const tag=s=>s.replace(/\s*\[[^\]]*\]\s*(?:<\w+>|[A-Z][a-z]+)?\s*$/,'').replace(/\s*<\w+>\s*$/,'').trim();
// bank as it is now
const bank=new Map();for(const d of ['data/bank','data/removed'])for(const f of fs.readdirSync(R+d)){if(!f.endsWith('.json')||f==='aliases.json'||f==='index.json')continue;const j=JSON.parse(fs.readFileSync(R+d+'/'+f));if(Array.isArray(j))for(const p of j)for(const q of p.q||[])bank.set(q.i,{slug:f.slice(0,-5),q})}
const ov={};for(const f of fs.readdirSync(R+'data/packet-wording'))ov[f.slice(0,-5)]=JSON.parse(fs.readFileSync(R+'data/packet-wording/'+f));
const dam=ids('42400 41178 41387 41526 41537 41544 41645 7026 7173 13590 13672 12398 29080 29258 6850 32893 20942 9273 34428 7253 30946 24723 31647 28648');
for(const i of dam){const b=bank.get(i);const e=ov[b.slug]&&ov[b.slug][i];if(!e)continue;delete e.t;delete e.ac;delete e.rj;if(!Object.keys(e).length)delete ov[b.slug][i]}
const J=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const nrm=s=>String(s||'').toLowerCase().normalize('NFKC').replace(/[^a-z0-9<>=+√π−\-]/g,'').replace(/−/g,'-');
let n=0,m=0;const odd=[];
for(const x of D){const b=bank.get(x.i);if(!b){console.log('gone',x.i);continue}
 let v=tag(x.v).replace(/^[‘']([^‘’']+)[’']$/,'$1');const bt=b.q.a.t;
 const e=(ov[b.slug]??={})[x.i]||{};
 const have=nrm(v);
 const ac=(x.pac||[]).filter(a=>a&&a.length<300&&!have.includes(nrm(a)));const rj=x.prj||[];
 if(v===bt){delete e.t}else e.t=v;
 if(J(ac,b.q.a.ac||[]))delete e.ac;else e.ac=ac;
 if(J(rj,b.q.a.rj||[]))delete e.rj;else e.rj=rj;
 if(!x.h&&/^-|^−/.test(v)&&!/^-|^−/.test(bt))odd.push(x.i+' packet '+v+' bank '+bt+' ac '+JSON.stringify(b.q.a.ac||[]));
 if(Object.keys(e).length)ov[b.slug][x.i]=e;else delete ov[b.slug][x.i];n++}
console.log('short answers',n,'\nbank unsigned where packet signed:\n'+odd.join('\n'));
const kept=[],sh=[];const no=ids('56466 96433 20584');
for(const x of mc){const b=bank.get(x.i);const c=x.c,B=nrm(x.body);let ok=false;
 if(no.has(x.i))ok=false;
 else if([87533,125510,112854].includes(x.i))ok=true;
 else if(x.s<.8)ok=false;
 else if(B&&B===nrm(c[x.pl]))ok=true;
 else if(B&&B===nrm(x.t))ok=false;
 else if(x.cl==='letter only')ok=true;
 else if(x.cl==='packet letter+text')ok=true;
 else if(x.cl==='text matches no choice'&&x.pc&&(B===nrm(x.pc[x.pl])))ok=true;
 (ok?sh:kept).push(x);
 if(ok){const e=(ov[b.slug]??={})[x.i]||{};e.l=x.pl;delete e.t;if(b.q.a.ac||b.q.a.rj)console.log('mc accepts',x.i,x.pk,JSON.stringify(b.q.a));
  if(x.i===89285){e.c={...b.q.c,X:'to prevent the reoccurrence of error code 653 at startup'}}
  ov[b.slug][x.i]=e;m++}}
for(const [i,l] of Object.entries({95985:'W',102228:'Y',90170:'W',90206:'W',90237:'Z',90484:'X'})){const b=bank.get(+i);const e=(ov[b.slug]??={})[i]||{};e.l=l;delete e.t;ov[b.slug][i]=e;m++}
console.log('mc',m,'kept',kept.length);console.log(kept.filter(x=>x.s>=.8).map(x=>x.i+' pkt '+x.pl+' ['+x.body.slice(0,50)+'] c: '+String(x.c[x.pl]).slice(0,40)+' ours '+x.l+' ['+x.t.slice(0,40)+']').join('\n'));
if(!dry){for(const s in ov){const k=Object.keys(ov[s]).sort((a,b)=>a-b);const f=R+'data/packet-wording/'+s+'.json';if(!k.length){if(fs.existsSync(f))fs.unlinkSync(f);continue}
 fs.writeFileSync(f,'{\n'+k.map(i=>JSON.stringify(i)+':'+JSON.stringify(ov[s][i])).join(',\n')+'\n}\n')}console.log('written')}
