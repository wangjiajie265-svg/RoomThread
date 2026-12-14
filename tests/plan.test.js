const test=require("node:test");
const assert=require("node:assert/strict");
const RT=require("../web/plan");
const layouts=require("../web/examples");
const fresh=(i=0)=>structuredClone(layouts[i]);

test("opening either corridor works, and effort beats object count",()=>{
  for(const grid of [10,5]){
    const s=fresh();s.grid=grid;
    const {plans}=RT.solve(s);
    assert.deepEqual(plans.map(p=>[p.cost,p.remove]),[[3,[2,3]],[6,[1]]]);
    for(const plan of plans){
      const t=structuredClone(s);
      t.objects=t.objects.filter((_,i)=>!plan.remove.includes(i));
      for(const object of t.objects)object.cost=0;
      assert.ok(RT.solve(t).plans.length);
      assert.deepEqual(plan.path[0],s.start);
      const [x,y,a]=plan.path.at(-1);
      assert.deepEqual([x,y,(a+180)%180],s.goal);
    }
  }
});
test("weights reorder solutions and a fixed cabinet cannot be removed",()=>{
  const s=fresh();
  s.objects[1].cost=1;
  assert.deepEqual(RT.solve(s).plans[0].remove,[1]);
  s.objects[1].cost=0;
  assert.deepEqual(RT.solve(s).plans.map(p=>p.remove),[[2,3]]);
});
test("single-item solution wins on equal effort",()=>{
  const plans=RT.solve(fresh(1)).plans;
  assert.deepEqual(plans.map(p=>[p.cost,p.remove]),[[3,[2]],[3,[3,4]]]);
});
test("narrow doorway cannot open by removing unrelated furniture",()=>{
  const s=fresh(2);
  assert.equal(RT.solve(s).plans.length,0);
  s.depth=68;
  assert.deepEqual(RT.solve(s).plans[0].remove,[]);
});
test("one object costs once even when it blocks many states",()=>{
  const s=fresh(2);
  s.objects=[{name:"Screen",type:"wood",x:320,y:0,w:140,h:480,cost:4}];
  const p=RT.solve(s).plans[0];
  assert.deepEqual([p.cost,p.remove],[4,[0]]);
});
test("endpoint-free translations cannot tunnel through a wall",()=>{
  const s=fresh(2),{mask,sweep,pose}=RT.geometry(s);
  const a=pose(...s.start),b=pose(...s.goal);
  assert.equal(mask(a)|mask(b),0);assert.ok(sweep(a,b)&64);
});
test("check between two valid endpoints during rotation",()=>{
  const s=fresh();s.objects=[{name:"post",type:"wall",x:263,y:343,w:5,h:5,cost:0}];
  const {pose,sweep,mask}=RT.geometry(s);
  const a=pose(200,270,0),b=pose(200,270,90);
  assert.equal(mask(a)|mask(b),0);assert.ok(sweep(a,b)&64);
});
test("half-turn seam is unwrapped on the way to 170 degrees",()=>{
  const s=fresh();s.goal=[...s.start];s.goal[2]=170;
  const p=RT.solve(s).plans[0].path;
  assert.equal(p.at(-1)[2],-10);
});
test("zero-length moves and endpoints inside a wall",()=>{
  const s=fresh();s.goal=s.start.slice();
  assert.equal(RT.solve(s).plans[0].path.length,1);
  s.goal=[400,240,0];assert.equal(RT.solve(s).blockedGoal,true);
});
test("bounds, types, limits and grid alignment are validated",()=>{
  for(const bad of [{start:[1,100,0]},{grid:0},{pad:-1},{objects:[{}]},{length:Infinity},{height:50000}]){
    assert.throws(()=>RT.solve({...fresh(),...bad}));
  }
  const s=fresh();s.objects.forEach(o=>o.cost=1);
  assert.throws(()=>RT.solve(s));
});
