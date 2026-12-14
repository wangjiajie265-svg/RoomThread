// Deterministic synthetic variations, NOT observations of real households.
const RT=require("../web/plan");
const layouts=require("../web/examples");
let seed=17773;
function pick(n){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return Math.floor(seed/4294967296*n)}
const records=[];
for(let i=0;i<99;i++){
  const s=structuredClone(layouts[i%3]);
  if(i>=3){
    s.length=144+pick(11)*10;s.depth=55+pick(45);s.pad=pick(10);
    s.grid=i%4?10:5;
    for(const o of s.objects)if(o.cost){
      o.cost=1+pick(8);
      o.x=Math.max(0,Math.min(s.width-o.w,o.x+pick(51)-25));
      o.y=Math.max(0,Math.min(s.height-o.h,o.y+pick(51)-25));
    }
    if(i%3===2)s.objects[0].h=143+pick(53);
  }
  const result=RT.solve(s);
  records.push({s,...result});
}
process.stdout.write(JSON.stringify(records));
