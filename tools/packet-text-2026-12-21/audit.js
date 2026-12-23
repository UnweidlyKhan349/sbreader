// docs/audit/packet-keys-2026-12-21.txt: the questions whose set-page answer isn't the one Play grades
const fs=require('fs');const R=require('path').join(__dirname,'../..')+'/';const n=s=>String(s||'').toLowerCase().normalize('NFKD').replace(/[−–—‐]/g,'-').replace(/\(.*?\)|\[.*?\]/g,'').replace(/[^a-z0-9\-√πθ./]/g,'').replace(/^the/,'');
const l=[];let shape=0;const SB=(require(R+'js/answer-check.js'),globalThis.SBAnswer);
const {loadCorpus}=require(R+'tests/helpers.js');const by=new Map(loadCorpus().questions.map(q=>[q.id,q]));
for(const f of fs.readdirSync(R+'data/packet-wording')){const j=JSON.parse(fs.readFileSync(R+'data/packet-wording/'+f));for(const i in j){const e=j[i],q=by.get(+i);if(!q||(e.t==null&&!e.l))continue;
 if(e.l){l.push([f.slice(0,-5),+i,`${e.l}) ${(e.c||q.choices)[e.l]}`,`${q.answer.letter}) ${q.choices[q.answer.letter]}`]);continue}
 let ok=n(e.t)===n(q.answer.text);if(!ok)try{ok=SB.checkAnswer(q,e.t.replace(/\s*[\[(].*$/,'')||e.t).correct||e.t.split(/ or |\//i).some(p=>SB.checkAnswer(q,p).correct)}catch{}
 if(ok){shape++;continue}l.push([f.slice(0,-5),+i,e.t,q.answer.text])}}
l.sort((a,b)=>a[0].localeCompare(b[0])||a[1]-b[1]);
fs.writeFileSync(R+'docs/audit/packet-keys-2026-12-21.txt','Questions whose set and packet page shows an answer that Play, Multiplayer and the Database do not take as right (December 21, 2026).\nThe set pages show the packet\'s answer; the bank has the corrected one, or a fuller or differently written one.\ntournament | question id | the packet\'s answer | the answer Play grades\n\n'+l.map(x=>x.join(' | ')).join('\n')+'\n');
console.log(l.length,'differ;',shape,'same answer written another way');console.log(l.filter((x,i)=>i%25===0).map(x=>x.join(' | ').slice(0,150)).join('\n'));
