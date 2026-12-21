// id -> [record index, score] used for the packet wording
const a=[0,1,2,3].flatMap(i=>require('./rem'+i+'.json'));const bad=new Set([89856,92247,92386,39908]);const o={};let n=0;
for(const [i,b,s,m] of a){if(bad.has(i)||b<0||s<0.4)continue;o[i]=[b,+s.toFixed(2)];n++}
require('fs').writeFileSync('lm.json',JSON.stringify(o));console.log('linked',n);
