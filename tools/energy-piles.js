#!/usr/bin/env node
/* Sorts the Energy questions into the topic piles of the keep-or-remove
   review page (December 9, 2026), by keyword: the first pile whose words
   match the question or its answer wins, so a few land in the wrong pile.

     node tools/energy-piles.js out.json

   Writes { total, buckets: [{ key, label, count, tops, ids, sample }] },
   where ids lists every question in the pile, so a decision made for a
   whole pile on the page can be applied to the current bank. */
const path=require('path');
const {loadCorpus}=require(path.join(__dirname,'..','tests','helpers.js'));const {questions}=loadCorpus();
const e=questions.filter(q=>/energy/i.test(q.subject));
const buckets=[
 ['lab','DOE / national lab research',/\b(national lab(oratory)?|oak ridge|argonne|los alamos|lawrence (berkeley|livermore)|brookhaven|fermilab|sandia|NREL|PNNL|idaho national|SLAC|ames lab|jefferson lab|princeton plasma|researchers at|scientists at)\b/i],
 ['ml','Machine learning and AI',/\b(machine learning|neural|deep learning|artificial intelligence|\bAI\b|AIs|LLMs?|language model|transformer|reinforcement learning|gradient|overfit|training (data|set)|batch|embedding|dropout|random forest|classifier|GPU)/i],
 ['cs','Computers and programming',/\b(computer|binary|algorithm|bytes?|bits?|nibbles?|software|hardware|program|CPU|RAM|ROM|memory|cache|processor|register|logic gate|boolean|hexadecimal|internet|network|modem|baud|data structure|linked list|array|stack|queue|hash|sort|compiler|DOS|BASIC|Pascal|FORTRAN|COBOL|java|python|C\+\+|HTML|operating system|UNIX|motherboard|disk|floppy|pixel|recursi|time complexity|encrypt|cryptograph|qubit|quantum comput)/i],
 ['method','Scientific method and lab practice',/\b(hypothes|control group|placebo|double-blind|independent variable|dependent variable|scientific method|basic and applied|peer review|significant figures|lab(oratory)? safety)\b/i],
 ['nuclear','Nuclear power and radiation',/\b(nuclear|fission|fusion|reactor|uranium|plutonium|half-life|tokamak|deuterium|tritium|radioactiv|sievert|becquerel)\b/i],
 ['renew','Solar, wind, water, bio, hydrogen',/\b(solar|photovoltaic|wind (power|energy|turbine|farm)|turbines?|hydroelectric|dam|geothermal|tidal|wave energy|biomass|biofuel|ethanol|biodiesel|hydrogen|fuel cell|renewable|waste-to-energy|waste to energy)\b/i],
 ['fossil','Fossil fuels, electricity, batteries, policy',/\b(coal|oil|petroleum|natural gas|shale|fracking|gasoline|refiner|power plant|electric(ity)? (grid|market|generation|consumption)|grid|kilowatt|megawatt|BTU|EIA|department of energy|OPEC|emissions?|carbon (tax|capture|sequestration)|batter(y|ies)|lithium|electric vehicle|energy (use|consumption|efficiency)|efficien|insulation|thermostat|appliance)/i],
 ['phys','Energy physics (work, heat, power)',/\b(joules?|work done|kinetic energy|potential energy|thermodynamic|entropy|enthalpy|horsepower|calories?|heat engine|carnot)\b/i],
 ['space','Space and astronomy trivia',/\b(moon|apollo|planet|astronaut|NASA|spacecraft|satellite|orbit|shuttle|zodiac|vostok|sputnik|rocket)\b/i],
 ['geo','Geography, oceans, environment',/\b(country|countries|state|continent|river|mountain|ocean|sea|coast|sailing|island|climate|greenhouse|ozone|montreal protocol|pollut|acid rain|recycl|landfill|peat)\b/i],
 ['people','People, inventions, history (other sciences)',/\b(who|invent|nobel|scientist|named after|century|discovered|aristotle|greek|roman|ancient|civilization)\b/i],
];
const out={};for(const [k,label] of buckets)out[k]={label,qs:[]};out.other={label:'Everything else',qs:[]};
for(const q of e){const t=q.question+' '+q.answer.text;const b=buckets.find(([,,re])=>re.test(t));(b?out[b[0]]:out.other).qs.push(q)}
let seed=7;const rnd=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648};
const pick=(arr,n)=>{const a=arr.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a.slice(0,n)};
const res=[];for(const [k,v] of Object.entries(out)){
 // stratify by tournament inside bucket: favor variety
 const byT={};for(const q of pick(v.qs,v.qs.length))(byT[q.tournament]=byT[q.tournament]||[]).push(q);
 const lists=Object.values(byT).sort((a,b)=>b.length-a.length);const s=[];const N=k==='other'?16:10;
 while(s.length<Math.min(N,v.qs.length)){for(const l of lists){if(l.length&&s.length<N)s.push(l.shift())}}
 const tops=Object.entries(v.qs.reduce((m,q)=>(m[q.tournament]=(m[q.tournament]||0)+1,m),{})).sort((a,b)=>b[1]-a[1]).slice(0,4);
 if(!v.qs.length)continue;res.push({key:k,label:v.label,count:v.qs.length,tops,ids:v.qs.map(q=>q.id),sample:s.map(q=>({id:q.id,t:q.tournament,y:q.year,lvl:q.level,type:q.qtype,fmt:q.format,q:q.question.replace(/\s+/g,' '),ch:q.choices||null,a:q.answer.text}))})}
require('fs').writeFileSync(process.argv[2],JSON.stringify({total:e.length,buckets:res}));
