#!/usr/bin/env node
/* What the read of the whole bank changed on December 23, 2026 (docs/data-history.md,
   "Every question scanned"): spelling (tools/misspellings.json), broken choices
   and lost symbols, answers a packet refused although they are right (OK), and
   answers we took that a packet rightly refuses (NO). Run once, already applied;
   a second reading then mended a handful by hand (Ganymede, aging, acetyl) and
   put back distractors that were misspelled on purpose. Kept as the record.
   node tools/question-scan-fixes-2026-12-23.js        what it would still change
   node tools/question-scan-fixes-2026-12-23.js write  change it */
const fs=require('fs'),path=require('path');const P=path.join(__dirname,'..','data','bank')+'/';const DRY=process.argv[2]!=='write';
const M=require('./misspellings.json');
const ONLY={apetite:[111682],caternary:[105368],ethonal:[119266],partical:[119787]};   // only in these questions
const LEAVE=new Set([121165,97155,95652]);   // misspelled on purpose
const cs=(w,r)=>{if(/[A-Z]/.test(r[0])&&w!==w.toUpperCase())return r;if(w===w.toUpperCase()&&w.length>1)return r.toUpperCase();if(/^[A-Z]/.test(w))return r[0].toUpperCase()+r.slice(1);return r};
const seen={};
const fixS=(s,id)=>typeof s!=='string'?s:s.replace(/(?<![A-Za-zÀ-ɏ])[A-Za-z]{4,}(?![A-Za-zÀ-ɏ])/g,w=>{const l=w.toLowerCase();if(!Object.hasOwn(M,l)||LEAVE.has(id))return w;if(ONLY[l]&&!ONLY[l].includes(id))return w;(seen[l]=seen[l]||[]).push(id);return cs(w,M[l])}).replace(/\bHertzsprung(-| )Russel\b/g,'Hertzsprung$1Russell').replace(/500microCoulombs/,'500 microcoulombs');
// per-question text swaps: [id, from, to] over q, choices, key, packet accepts, rejects
const T=[[64585,/^Multiple Choic\s*/,''],[68796,/^Multiple Ch(ioce|oice)\s*/,''],[51692,'Vtype','V-type'],[46189,'x','x'],[9468,'absorbate','adsorbate'],[23049,'immunophe-notyping','immunophenotyping'],[70523,'loopde-loop','loop-de-loop'],[14934,'thig-monastic','thigmonastic'],[14525,'deproto-nating','deprotonating'],[23402,'Hamilto-nian','Hamiltonian'],[35145,'Her-mitian','Hermitian'],[23604,'su-pervolcano','supervolcano'],[21379,'a ntecedent','antecedent'],[26870,'ar e ','are '],[107316,'on lresides','resides'],[107316,'on resides','resides'],[112685,'Ar gon','Argon'],[66688,'root-meansquare','root-mean-square'],[64902,'an Oclass','an O-class'],[111495,'in turm','in turn'],[114824,'the terg','the term'],[119601,/^Planks constant/,"Planck's constant"],[97891,'preforms','performs'],[42787,'bellow','below'],[98631,'Huntingtons','Huntington\'s'],[12424,'binded','bound'],[112220,/cristal matriz of minerals, tus/,'crystal matrix of minerals, thus'],[89621,'absolute propagatio','absolute propagation'],[49124,'bind compliment','bind complement'],[21157,'rock overlaying','rock overlying'],[42368,'ANdrey','Andrey'],[113415,'falsic','felsic'],[119655,'ngular','angular'],[104895,'triiodid ion','triiodide ion'],[105472,'HYDROGENEOUS','HYDROGENOUS'],[112730,'saffranin','safranin'],[64139,'saffranin','safranin'],[118193,'x','x'],[28082,'x','x'],[82507,/^When an/,'When an'],[96405,'iregardless','regardless'],
[119766,'As the temperature increases, the speed of sound:?','As the temperature increases, what happens to the speed of sound?'],[107935,'exothermic of endothermic','exothermic or endothermic'],[103002,/ ?\(accept:\+\/-5%\)/,''],[104753,'Y. Electronegativity','3. Electronegativity'],[73822,'ratio of loudness of','ratio of the sound intensity of'],
[119206,/0 oC to 5 oC/,'0 °C to 5 °C'],[119622,/m2\b/g,'m^2'],[119622,/m3\b/g,'m^3'],...[119685,119727,119728,119744,119936,119830,121589].map(i=>[i,/m\/s2\b/g,'m/s^2']),
[95694,/^p2$/,'p^2'],[95694,/^s2$/,'s^2'],[115698,/^10-(\d) m\^3$/,'10^-$1 m^3'],[115698,/^A capacitor is the slowest.*/,'10^-1 m^3'],
[102718,'MnO2− 4','MnO4^(2-)'],[102718,'CrO2− 4','CrO4^(2-)'],[102718,/^Cr2 O7 2−$/,'Cr2O7^(2-)'],[102718,/^MnO− 4$/,'MnO4^-'],[114323,'C n H 2n+1','C_nH_(2n+1)'],[63407,/^HNO2–$/,'HNO2'],[56534,/^chemiosmosis:$/i,'chemiosmosis'],[43975,/^Pb3O4\.$/,'Pb3O4'],
[52910,/m1\b/g,'m_1'],[52910,/m2(?=g|\b)/g,'m_2'],[52910,/μk\b/g,'μ_k'],[109506,/m1v1\b/g,'m_1v_1'],[109506,/m2\b/g,'m_2'],[109506,/m1\b/g,'m_1'],[109506,/v1/g,'v_1'],[109506,/v2/g,'v_2'],
...[49862,8069,40780,44270,104021,107120,108420].map(i=>[i,/\?\?$/,'?'])];
const TM=new Map();for(const [i,a,b] of T)if(a!=='x')(TM.get(i)||TM.set(i,[]).get(i)).push([a,b,0]);
const norm=s=>s.toLowerCase().replace(/\s+/g,' ').trim();
const rm=(a,k,xs)=>{if(!a[k])return;const S=new Set(xs.map(norm));a[k]=a[k].filter(x=>!S.has(norm(x)));if(!a[k].length)delete a[k]};
const add=(a,k,xs)=>{a[k]=a[k]||[];for(const x of xs)if(!a[k].some(y=>norm(y)===norm(x)))a[k].push(x)};
const A={}; // answer edits
// refused although right: [ids -> rejects dropped, accepts added]
const OK={64789:[['2i – 2'],['2i – 2']],45033:[['i + 7'],['i + 7']],78429:[['y = -x/5 + 0.7'],['y = -x/5 + 0.7']],73570:[['-1/(√3)'],['-1/√3']],63552:[['30 x^(-7)','30x -7'],['30x^(-7)']],63575:[['1 × 10^-3'],['1 × 10^-3']],63703:[['5 TIMES 10-3'],['5 × 10^-3']],66848:[['SEC–1'],['sec^-1']],16594:[['15/60'],['15/60']],22905:[['45/100'],['45/100']],3336:[['20 8/10'],['20 8/10','104/5','20 4/5']],22958:[['8'],['8']],119922:[['2 meters per second'],['2 meters per second']],2710:[['14,641'],['14,641']],77295:[['9 TIMES LESS'],['9 times less']],66542:[['IT IS UNCHANGED','THERE IS NO CHANGE'],['it is unchanged','there is no change']],52685:[['-2 and 2','+/- 2'],['-2 and 2','±2']],68212:[['End-Cretaceous'],['End-Cretaceous']],52870:[['folic acid'],['folic acid']],80486:[['GROSS PRIMARY PRODUCTIVITY'],['gross primary productivity']],81333:[['1ST LAW OF THERMODYNAMICS'],['1st law of thermodynamics']],82246:[['HYDROELECTRIC'],['hydroelectric']],72622:[['RECOMBINATION'],['recombination']],83896:[['LITTLE DIPPER, LITTLE BEAR'],['Little Bear']],28195:[['Parsimony'],['parsimony']],71687:[['DELTA-EPSILON'],['delta-epsilon']],27226:[['GUANOSINE'],['guanosine']],26067:[['SPIN'],['spin']],24559:[['moulting','molting'],['molting','moulting']],42737:[['Dihydropyridine receptors'],['dihydropyridine receptors']],52082:[['SILVER (I) DICHROMATE'],['silver(I) dichromate']],66888:[['GOD PARTICLE'],['God particle']],66600:[['NONPOLAR COVALENT'],['nonpolar covalent']],3496:[['CALCIUM'],['calcium']],55386:[['Ca'],['Ca']],5604:[['OXYGEN ATOM'],['oxygen atom','atomic oxygen']],5825:[['CYCLOID'],['cycloid']],20728:[['WHITE'],['white','colorless','neutral']],61014:[['WAVE MECHANICS'],['wave mechanics']],65628:[['MARINER VALLEY'],['Mariner Valley']],76594:[['(x + 2) times (x^2 – 2x + 4)'],['(x + 2)(x^2 – 2x + 4)']]};
// taken although the packet refuses it, and rightly so: [accepts dropped, rejects added, rejects dropped]
const NO={66295:[['FORMYLMETHIONINE'],['FORMYLMETHIONINE']],61936:[['I2'],['I2']],63523:[['CONDITIONING'],['CONDITIONING']],61255:[['RECESSIVE'],['X-LINKED','RECESSIVE'],['ALONE: X-LINKED']],66329:[['CARBONIC ACID'],['CARBONIC ACID']],66634:[['NUCLEOLI','CYTOPLASM'],['NUCLEOLI','CYTOPLASM']],67885:[['NEAT'],['NEAT']],42422:[['Lenz’s law'],['Lenz’s law']],35264:[["Bernoulli's equation"],['Bernoulli’s Equation']],52818:[['Root'],['Root']],95525:[['300000'],['3 × 10^5','300000'],['3 × 10^5 or 300000']],42060:[[],['1','-1'],['1 or -1']],25965:[[],['3']],125598:[[],['CURIE']],21600:[['Bell inequality'],[]],17789:[['SPONGE'],['SPONGE']],24604:[['SPONGE'],['Sponge']],83664:[['chordate'],['CHORDATE']],95884:[['ln(4) − ln(2)'],['ln(4) - ln(2)']],99609:[['ln(4) - ln(2)'],['ln(4) - ln(2)']],66982:[[],['1, 3']],125073:[[],['-17/8']],17306:[[],['1','3 × 10^8'],['1, 3 × 10 8']],29279:[[],[],['or Nematocyte']],98786:[[],['UUG'],["UUG and ' stands for prime)"]],83896:[[],['LITTLE DIPPER']]};
const log=[];let nt=0,nq=0;const extra=(r,a)=>{switch(r.i){
 case 51897:a.t='SQUARE ANTIPRISMATIC';a.rj=['SQUARE PRISMATIC'];add(a,'ax',['square antiprism']);break;
 case 10586:a.t='α ln(A/B)';a.ax=['−α ln(B/A)'];a.rj=['α ln(B/A)'];break;
 case 24790:a.t='arctan(x)';add(a,'ac',['inverse tangent of x']);add(a,'ax',['tan^-1(x)']);break;
 case 104753:rm(a,'ax',['statements 1 and Y']);break;
 case 60900:rm(a,'ax',['MECHANICAL WAVES = LISTENING TO MUSIC']);break;
 case 103002:add(a,'ax',['80%','81%','82%','83%','84%','86%','87%','88%','89%','90%']);break;
 case 125923:r.c.Y='Natron';break;
 case 126067:r.c.Y='Voyager 1';break;
 case 51804:a.rj=['BOSE-EINSTEIN CONDENSATE'];break;
 case 51939:a.rj=['QUANTUM TELEPORTATION'];break;
}};
for(const f of fs.readdirSync(P)){if(!/\.json$/.test(f)||f==='aliases.json')continue;const L=fs.readFileSync(P+f,'utf8').split('\n');let ch=0;
 for(let n=0;n<L.length;n++){const l=L[n];if(!/^\{"i":/.test(l))continue;let r,sx;for(const e of ['',',',']}',']},']){if(e&&!l.endsWith(e))continue;try{r=JSON.parse(e?l.slice(0,-e.length):l);sx=e;break}catch{}}
  if(!r)throw new Error(f+':'+n);const before=JSON.stringify(r);if(before+sx!==l)throw new Error('format '+f+' '+r.i);
  const a=r.a||{};const sub=s=>{let o=fixS(s,r.i);for(const t of TM.get(r.i)||[]){const p=o;o=typeof t[0]==='string'?o.split(t[0]).join(t[1]):o.replace(t[0],t[1]);if(o!==p)t[2]++}return o};
  r.q=sub(r.q);if(r.c)for(const k in r.c)r.c[k]=sub(r.c[k]);if(a.t)a.t=sub(a.t);for(const k of ['ac','rj'])if(a[k])a[k]=a[k].map(sub);
  if(JSON.stringify(r)!==before)nt++;
  const ok=OK[r.i];if(ok){const b=(a.rj||[]).length;rm(a,'rj',ok[0]);if((a.rj||[]).length===b)log.push('no rj removed '+r.i);add(a,'ax',ok[1])}
  const no=NO[r.i];if(no){const b=(a.ac||[]).length+(a.ax||[]).length;rm(a,'ac',no[0]);rm(a,'ax',no[0]);if(no[0].length&&(a.ac||[]).length+(a.ax||[]).length!==b-no[0].length)log.push('accept not removed '+r.i);if(no[2])rm(a,'rj',no[2]);add(a,'rj',no[1]);if(!a.rj.length)delete a.rj}
  extra(r,a);
  const now=JSON.stringify(r);if(now!==before){nq++;ch++;L[n]=now+sx;if(DRY&&process.argv[2]==='show')console.log(before.slice(0,400)+'\n → '+now.slice(0,400))}}
 if(ch&&!DRY)fs.writeFileSync(P+f,L.join('\n'))}
for(const [i,ts] of TM)for(const t of ts)if(!t[2])log.push('unused swap '+i+' '+t[0]);
console.log('text changed',nt,'questions changed',nq,'refused-but-right',Object.keys(OK).length,'wrongly taken',Object.keys(NO).length);console.log(log.join('\n'));
console.log('typo words',Object.keys(seen).length,'in questions',new Set(Object.values(seen).flat()).size);
console.log('unused map:',Object.keys(M).filter(k=>!seen[k]).join(' '));
