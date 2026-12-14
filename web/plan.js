/* RoomThread: the footprint has half-turn symmetry. Labels on the same
   fixture share a bit across ALL poses and sweep certificates. */
"use strict";
const RoomThread=(()=>{
  const rad=Math.PI/180, hard=64, unresolved=255, epsilon=1e-8;
  function validate(s){
    function number(v,min,max){return Number.isInteger(v)&&v>=min&&v<=max}
    const bad=()=>{throw Error("请检查房间尺寸、物件或起终点数据。")};
    if(!s||typeof s.title!=="string"||s.title.length>50||
      !number(s.width,300,1000)||!number(s.height,280,800)||![5,10].includes(s.grid)||
      !number(s.length,40,400)||!number(s.depth,20,200)||!number(s.pad,0,30)||
      !Array.isArray(s.objects)||s.objects.length>16)bad();
    for(const p of [s.start,s.goal]){
      if(!Array.isArray(p)||p.length!==3||!number(p[0],0,s.width)||!number(p[1],0,s.height)||
        !number(p[2],0,170)||p[0]%s.grid||p[1]%s.grid||p[2]%10)bad();
    }
    for(const o of s.objects){
      if(!o||typeof o.name!=="string"||!o.name.length||o.name.length>30||
        !["pouf","wood","books","plant","wall"].includes(o.type)||
        !number(o.w,5,s.width)||!number(o.h,5,s.height)||!number(o.x,0,s.width-o.w)||
        !number(o.y,0,s.height-o.h)||!number(o.cost,0,9))bad();
    }
    if(s.objects.filter(o=>o.cost>0).length>6)throw Error("最多可设置 6 件能挪动的物品，其余请设为固定。");
  }
  function geometry(s){
    const u=s.length/2+s.pad,v=s.depth/2+s.pad,R=Math.hypot(u,v);
    let bit=1;
    const rects=s.objects.map(o=>{
      const mask=o.cost?bit:hard;
      if(o.cost)bit<<=1;
      return {x:o.x+o.w/2,y:o.y+o.h/2,w:o.w/2,h:o.h/2,mask};
    });
    // Parameters of an oriented rectangle. Coordinates are centimetres.
    function pose(x,y,t){
      const c=Math.cos(t*rad),d=Math.sin(t*rad),a=Math.abs(c),b=Math.abs(d);
      return {x,y,t,c,d,a,b,w:u*a+v*b,h:u*b+v*a};
    }
    function contact(p,o,pad=0){
      const x=o.x-p.x,y=o.y-p.y;
      if(Math.abs(x)>p.w+o.w+pad || Math.abs(y)>p.h+o.h+pad)return false;
      return Math.abs(x*p.c+y*p.d)<=u+pad+o.w*p.a+o.h*p.b &&
             Math.abs(y*p.c-x*p.d)<=v+pad+o.h*p.a+o.w*p.b;
    }
    function mask(p,pad=0){
      pad+=epsilon;
      if(p.x<=p.w+pad||p.y<=p.h+pad||p.x+p.w+pad>=s.width||p.y+p.h+pad>=s.height)return hard;
      let result=0;
      for(const o of rects)if(contact(p,o,pad))result|=o.mask;
      return result;
    }
    // For fixed orientation the sweep is a convex polygon: rectangle
    // Minkowski-summed with a segment. Its extra SAT axis is normal to travel.
    function translation(p,q){
      const dx=q.x-p.x,dy=q.y-p.y;
      if(!dx&&!dy)return mask(p);
      const nx=-dy/Math.hypot(dx,dy),ny=dx/Math.hypot(dx,dy);
      const x=(p.x+q.x)*.5,y=(p.y+q.y)*.5;
      const w=p.w+Math.abs(dx)*.5+epsilon,h=p.h+Math.abs(dy)*.5+epsilon;
      if(x<=w||x+w>=s.width||y<=h||y+h>=s.height)return hard;
      const a=u+Math.abs(dx*p.c+dy*p.d)*.5+epsilon;
      const b=v+Math.abs(dx*p.d-dy*p.c)*.5+epsilon;
      const z=u*Math.abs(nx*p.c+ny*p.d)+v*Math.abs(ny*p.c-nx*p.d)+epsilon;
      let result=0;
      for(const o of rects){
        const i=o.x-x,j=o.y-y;
        if(Math.abs(i)<=w+o.w && Math.abs(j)<=h+o.h &&
          Math.abs(i*p.c+j*p.d)<=a+o.w*p.a+o.h*p.b &&
          Math.abs(j*p.c-i*p.d)<=b+o.h*p.a+o.w*p.b &&
          Math.abs(i*nx+j*ny)<=z+Math.abs(nx)*o.w+Math.abs(ny)*o.h)result|=o.mask;
      }
      return result;
    }
    // Every point along the interpolated move lies within this distance
    // of its corresponding point at mid-time, by triangle inequality.
    function sweep(p,q,level=0){
      if(p.t===q.t)return translation(p,q);
      const m=pose((p.x+q.x)*.5,(p.y+q.y)*.5,(p.t+q.t)*.5);
      const radius=Math.hypot(p.x-q.x,p.y-q.y)*.5+
        R*Math.abs(p.t-q.t)*rad*.5;
      const possible=mask(m,radius);
      if(!possible||level>=7)return possible;
      const hit=mask(m);
      if(hit&hard||possible===hit)return hit;
      return hit|sweep(p,m,level+1)|sweep(m,q,level+1);
    }
    return {pose,mask,sweep};
  }
  function solve(s){
    validate(s);
    const {pose,mask,sweep}=geometry(s);
    const {grid}=s,W=Math.floor(s.width/grid)+1,H=Math.floor(s.height/grid)+1,D=W*H,N=18*D;
    const choices=s.objects.map((o,i)=>({...o,i})).filter(o=>o.cost);
    const sets=[];
    for(let m=0;m<(1<<choices.length);m++){
      const picked=choices.filter((o,j)=>m&(1<<j));
      sets.push({mask:m,remove:picked.map(o=>o.i),cost:picked.reduce((sum,o)=>sum+o.cost,0)});
    }
    sets.sort((a,b)=>a.cost-b.cost||a.remove.length-b.remove.length||a.mask-b.mask);
    const nodeMasks=new Uint8Array(N).fill(unresolved),edgeMasks=new Uint8Array(5*N).fill(unresolved);
    const seen=new Uint8Array(N),prev=new Int32Array(N),queue=new Int32Array(N);
    let iterations=0,visits=0,states=0,edges=0;
    const encode=([x,y,t])=>x/grid+y/grid*W+t/10*D;
    const start=encode(s.start),goal=encode(s.goal);
    const get=i=>pose(i%W*grid,Math.floor(i%D/W)*grid,Math.floor(i/D)*10);
    function node(i){
      if(nodeMasks[i]===unresolved){nodeMasks[i]=mask(get(i));states++}
      return nodeMasks[i];
    }
    function find(allowed){
      iterations++;
      if((node(start)|node(goal))&~allowed)return null;
      let head=0,tail=1;
      queue[0]=start;seen[start]=iterations;prev[start]=-1;
      const moves=[1,W,1+W,1-W];
      while(head<tail){
        const i=queue[head++];visits++;
        if(i===goal)break;
        const dir=Math.floor(i/D);
        for(let k=0;k<10;k++){
          const j=k>>1,reverse=k&1;
          // A boundary node can never be enqueued: even the narrowest
          // allowed footprint is wider than a grid cell.
          const n=j<4?i+(reverse?-1:1)*moves[j]:
            i+(reverse?(dir?-1:17):(dir===17?-17:1))*D;
          if(seen[n]===iterations || node(n)&~allowed)continue;
          const left=reverse?n:i,right=reverse?i:n,key=left*5+j;
          if(edgeMasks[key]===unresolved){
            const p=get(left),q=j===4?pose(p.x,p.y,p.t+10):get(right);
            edgeMasks[key]=sweep(p,q);edges++;
          }
          if(edgeMasks[key]&~allowed)continue;
          queue[tail++]=n;seen[n]=iterations;prev[n]=i;
        }
      }
      if(seen[goal]!==iterations)return null;
      const raw=[];
      for(let i=goal;i>=0;i=prev[i])raw.push(get(i));
      raw.reverse();
      // Unwrap the half-turn seam before taking any interpolated shortcuts.
      for(let j=1;j<raw.length;j++){
        const p=raw[j-1],q=raw[j];
        const t=p.t+((q.t-p.t+900+90)%180-90);
        raw[j]=pose(q.x,q.y,t);
      }
      const path=[raw[0]];
      for(let j=0;j<raw.length-1;){
        let k=raw.length-1;
        while(k>j+1 && (sweep(raw[j],raw[k])&~allowed))k--;
        path.push(raw[k]);j=k;
      }
      for(let j=1;j<path.length;j++)if(sweep(path[j-1],path[j])&~allowed)throw Error("路线复查失败");
      return path.map(p=>[p.x,p.y,p.t]);
    }
    const plans=[],all=(1<<choices.length)-1;
    const blockedStart=!!(node(start)&hard),blockedGoal=!!(node(goal)&hard);
    // If even the empty room fails, testing subsets cannot help.
    const possible=find(all);
    if(possible){
      for(const set of sets){
        if(plans.some(r=>(r.mask&set.mask)===r.mask))continue;
        const path=set.mask===all?possible:find(set.mask);
        if(path)plans.push({...set,path});
      }
    }
    return {plans,blockedStart,blockedGoal,iterations,visits,states,edges,subsets:sets.length};
  }
  return {validate,geometry,solve};
})();
if(typeof module!=="undefined")module.exports=RoomThread;
