"use strict";
const $=id=>document.getElementById(id);
const make=(tag,cls,text)=>{
  const el=document.createElement(tag);el.className=cls;if(text!=null)el.textContent=text;return el;
};
const copy=val=>JSON.parse(JSON.stringify(val));
let s=copy(layouts[0]),preset=0,answer,chosen=0,editing=false,selected="start",dirty=false;
let progress=0,transform,drag,speed=1,playing=false,timer,task;
const solution=()=>answer?.plans[chosen];
const cm=p=>p[0]+", "+p[1]+" cm";
function distances(path,s){
  const lengths=[0],radius=Math.hypot(s.length,s.depth)/2;
  for(let i=1;i<path.length;i++){
    const [x,y,t]=path[i],p=path[i-1];
    lengths.push(lengths.at(-1)+Math.hypot(x-p[0],y-p[1])+radius*Math.abs(t-p[2])*Math.PI/180);
  }
  return lengths;
}
function poseAt(path,fraction,s){
  const dist=distances(path,s),target=fraction*dist.at(-1);
  for(let i=1;i<path.length;i++)if(dist[i]>=target){
    const k=(target-dist[i-1])/(dist[i]-dist[i-1]);
    return path[i].map((n,j)=>path[i-1][j]*(1-k)+n*k);
  }
  return path.at(-1);
}
function redraw(){
  transform=floorplan($("floor"),s,editing?null:solution(),progress,selected,editing);
  $("scrub").value=1000*progress;$("progress").textContent=Math.round(progress*100)+"%";
  $("dimensions").textContent="沙发 "+s.length+" × "+s.depth+" cm　·　每侧预留 "+s.pad+" cm　·　搜索步长 "+s.grid+" cm";
  $("scene").textContent=s.title;
}
function pause(reset=false){
  if(timer)cancelAnimationFrame(timer);
  playing=false;$("play").textContent="▶";$("play").ariaLabel="播放路线";
  if(reset)progress=0;
}
function play(){
  if(playing){pause();return}
  if(progress>=1)progress=0;
  playing=true;$("play").textContent="Ⅱ";$("play").ariaLabel="暂停";
  let last=performance.now();
  function tick(now){
    progress=Math.min(1,progress+(now-last)*speed/9500);last=now;
    redraw();if(progress===1)pause();else timer=requestAnimationFrame(tick);
  }
  timer=requestAnimationFrame(tick);
}
$("play").onclick=play;
$("restart").onclick=()=>{pause(true);redraw()};
$("scrub").oninput=e=>{pause();progress=Number(e.target.value)/1000;redraw()};
$("speed").onclick=()=>{speed=speed===1?2:speed===2?.5:1;$("speed").textContent=speed+"×"};
function setMode(edit){
  pause(true);editing=edit;
  $("plans").hidden=edit;$("editor").hidden=!edit;
  $("editMap").textContent=edit?"规划路线":"编辑户型";
  $("settings").classList.toggle("current",edit);$("results").classList.toggle("current",!edit);
  for(const id of ["play","scrub","restart","speed"])$(id).disabled=edit||!solution();
  $("steps").hidden=edit||!solution();
  $("print").disabled=edit||!answer;
  if(edit){$("stats").textContent="拖动家具或起终点，再重新规划。";populate()}
  redraw();
}
function moveList(plan){
  const section=$("steps");
  section.replaceChildren();if(!plan)return;
  const head=make("div","moveHead"),moves=make("div","moves");
  head.append(make("h2","","关键位置"),make("small","","沙发中心距左、上墙的距离和转角"));
  const lengths=distances(plan.path,s);
  plan.path.forEach((p,i)=>{
    const b=make("button",""),line=make("span","",cm(p));
    line.append(make("small","",i===0?"起点 · "+p[2]+"°":(i===plan.path.length-1?"终点":"转折")+" · "+p[2]+"°"));
    b.append(make("b","",String(i+1).padStart(2,"0")),line);
    b.onclick=()=>{pause();progress=lengths[i]/(lengths.at(-1)||1);redraw()};
    moves.append(b);
  });
  section.append(head,moves);
}
function render(){
  setMode(false);
  const panel=$("plans"),plan=solution();panel.replaceChildren();
  $("stats").textContent=answer.states.toLocaleString("zh-CN")+" 个姿态　·　"+answer.iterations+" 次路线搜索";
  moveList(plan);
  if(!plan){
    const where=answer.blockedStart?"起点":answer.blockedGoal?"终点":"";
    panel.append(make("div","badgeLine warn","需要调整"),make("h2","outcome","未找到可行路线"),
      make("p","missing",where?where+"与固定物件或房间边界冲突，请调整位置和角度。":
      "即使移出所有可挪物件，当前网格仍未找到通路。请核对实际净空和固定物件。更细的步长可能找到新的路线。"));
    if(s.grid===10){
      const b=make("button","primary","改用 5 cm 步长重试");b.onclick=()=>{s.grid=5;dirty=true;solve()};panel.append(b);
    }
    return;
  }
  const n=answer.plans.length;
  panel.append(make("div","badgeLine","找到 "+n+" 种清场方案"),
    make("h2","outcome",plan.remove.length?"先挪开 "+plan.remove.length+" 件家具":"无需挪开家具"),
    make("p","explain",n>1?"点击方案比较路线。费力值由你设定，数值越低越省力。":
      plan.remove.length?"移出标记的物件后，播放路线检查转弯空间。":"当前空间足够通过，请播放预览并核对现场尺寸。"));
  const list=make("div","list");
  const maximum=Math.max(1,answer.plans.at(-1).cost);
  const name=r=>r.remove.map(i=>s.objects[i].name).join("、")||"保持当前布置";
  answer.plans.forEach((r,i)=>{
    const b=make("button","choice"+(chosen===i?" active":""));
    const line=make("span","planName"),bar=make("span","costbar"),fill=make("i","");
    line.append(make("strong","","方案 "+String.fromCharCode(65+i)+" · "+r.remove.length+" 件"),make("b","","费力值 "+r.cost));
    fill.style.width=100*r.cost/maximum+"%";bar.append(fill);
    b.append(line,make("span","line",name(r)),bar);
    b.setAttribute("aria-pressed",String(i===chosen));
    b.onclick=()=>{chosen=i;render()};list.append(b);
  });
  panel.append(list);
  if(plan.remove.length)panel.append(make("h3","","清场清单"));
  plan.remove.forEach((i,j)=>{
    const o=s.objects[i],line=make("div","remove");
    line.append(make("span","",j+1),make("b","",o.name),make("small","",o.w+" × "+o.h+" cm"));
    panel.append(line);
  });
  if(n>2)list.scrollTop=list.children[chosen].offsetTop-list.firstChild.offsetTop;
}
function solve(){
  try{RoomThread.validate(s)}catch(e){$("error").textContent=e.message;return}
  task?.terminate();answer=null;chosen=0;setMode(false);
  $("stats").textContent="";$("plans").textContent="正在比较清场组合…";
  const code=$("engine").textContent+"\nself.onmessage=e=>postMessage(RoomThread.solve(e.data));";
  const url=URL.createObjectURL(new Blob([code],{type:"text/javascript"}));
  task=new Worker(url);URL.revokeObjectURL(url);
  task.onmessage=e=>{answer=e.data;task.terminate();task=null;render()};
  task.onerror=()=>{$("plans").textContent="计算失败，请检查浏览器是否支持本地 Worker。"};
  task.postMessage(s);
  Array.from($("presets").children).forEach((b,i)=>b.classList.toggle("current",i===preset));
}
function edit(){
  task?.terminate();task=null;setMode(true);
}
for(const id of ["results","run"])$(id).onclick=solve;
$("editMap").onclick=()=>editing?solve():edit();
$("settings").onclick=edit;
const replaceOK=()=>!dirty||confirm("当前户型有未保存的修改，确定要替换吗？");
layouts.forEach((sample,i)=>{
  const btn=make("button","",sample.title);
  btn.onclick=()=>{if(replaceOK()){s=copy(sample);preset=i;selected="start";dirty=false;solve()}};
  $("presets").append(btn);
});
function adjust(fn){
  const old=copy(s);
  try{fn();RoomThread.validate(s);dirty=true;$("error").textContent=""}
  catch(e){s=old;$("error").textContent=e.message}
  populate();redraw();
}
const dimensions=["length","depth","pad","width","height","grid"];
const snap=(v,limit)=>Math.min(Math.floor(limit/s.grid)*s.grid,Math.max(0,Math.round(v/s.grid)*s.grid));
for(const key of dimensions)$(key).onchange=e=>adjust(()=>{
  s[key]=+e.target.value;
  if(key==="grid")for(const p of [s.start,s.goal]){
    p[0]=snap(p[0],s.width);p[1]=snap(p[1],s.height);
  }
});
const types={wall:"隔墙",plant:"绿植",pouf:"脚凳",wood:"木柜",books:"书架"};
function populate(){
  for(const key of dimensions)$(key).value=s[key];
  const picked=$("picked");picked.replaceChildren(new Option("沙发起点","start"),new Option("沙发终点","goal"));
  s.objects.forEach((o,i)=>picked.add(new Option((i+1)+" · "+o.name+(o.cost?"":"（固定）"),i)));
  picked.value=selected;
  const obj=s.objects[selected],controls=$("controls");
  controls.replaceChildren();$("delete").hidden=!obj;
  function field(title,key,min,max,options){
    const label=make("label",key==="name"?"full":"",title);
    const input=make(options?"select":"input","");input.id="control-"+key;
    if(options)for(const [value,caption] of Object.entries(options))input.add(new Option(caption,value));
    else if(key==="name"){input.type="text";input.maxLength=30}
    else{input.type="number";input.min=min;input.max=max;input.step=obj?1:key===2?10:s.grid}
    input.value=(obj||s[selected])[key];
    input.onchange=()=>adjust(()=>{
      (s.objects[selected]||s[selected])[key]=key==="name"||key==="type"?input.value.trim():+input.value;
    });
    label.append(input);controls.append(label);
  }
  if(obj){
    field("名称","name");field("外观","type",0,0,types);
    field("距左","x",0,s.width-obj.w);field("距上","y",0,s.height-obj.h);
    field("费力值","cost",0,0,Object.fromEntries(Array.from({length:10},(_,i)=>[i,i||"固定"])));
    field("宽度","w",5,s.width-obj.x);field("深度","h",5,s.height-obj.y);
  }else{field("中心距左",0,0,s.width);field("中心距上",1,0,s.height);field("转角 °",2,0,170)}
}
$("picked").onchange=e=>{selected=isNaN(+e.target.value)?e.target.value:+e.target.value;populate();redraw()};
$("add").onclick=()=>{
  if(s.objects.length>=16){$("error").textContent="最多设置 16 件家具和隔断。";return}
  s.objects.push({name:"新隔断",type:"wall",x:Math.floor(s.width/2)-30,y:Math.floor(s.height/2)-30,w:60,h:60,cost:0});
  selected=s.objects.length-1;dirty=true;populate();redraw();
};
$("delete").onclick=()=>{s.objects.splice(selected,1);selected="start";dirty=true;populate();redraw()};
function point(e){
  const box=$("floor").getBoundingClientRect();
  return [(e.clientX-box.left-transform.ox)/transform.scale,(e.clientY-box.top-transform.oy)/transform.scale];
}
$("floor").onpointerdown=e=>{
  const [x,y]=point(e);
  let pick;
  for(let i=0;i<s.objects.length;i++){
    const o=s.objects[i];
    if(x>=o.x&&y>=o.y&&x<=o.x+o.w&&y<=o.y+o.h)pick=i;
  }
  for(const key of ["goal","start"]){
    const [a,b,angle]=s[key],t=angle*Math.PI/180,u=x-a,v=y-b;
    if(Math.abs(u*Math.cos(t)+v*Math.sin(t))<=s.length/2&&Math.abs(v*Math.cos(t)-u*Math.sin(t))<=s.depth/2)pick=key;
  }
  if(pick==null||e.button!==0)return;
  selected=pick;edit();
  const obj=s.objects[pick];
  drag={x,y,a:obj?obj.x:s[pick][0],b:obj?obj.y:s[pick][1]};
  $("floor").setPointerCapture(e.pointerId);
};
$("floor").onpointermove=e=>{
  if(!drag)return;
  const [x,y]=point(e),a=drag.a+x-drag.x,b=drag.b+y-drag.y,obj=s.objects[selected];
  if(obj){
    obj.x=Math.max(0,Math.min(s.width-obj.w,Math.round(a)));
    obj.y=Math.max(0,Math.min(s.height-obj.h,Math.round(b)));
  }else{
    s[selected][0]=snap(a,s.width);s[selected][1]=snap(b,s.height);
  }
  dirty=true;redraw();
};
$("floor").onlostpointercapture=()=>{drag=null;populate()};
$("import").onclick=()=>$("file").click();
$("file").onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  e.target.value="";
  try{
    if(file.size>1024*1024)throw Error("文件过大，请选择本工具导出的 JSON。");
    const {room}=JSON.parse(await file.text());
    RoomThread.validate(room);
    if(!replaceOK())return;
    s=room;dirty=false;preset=-1;selected="start";solve();
  }catch{alert("导入失败，请选择有效的 RoomThread 户型文件。")}
};
$("export").onclick=()=>{
  const doc={version:1,unit:"cm",room:s,selectedPlan:editing?null:solution()||null};
  const a=make("a","");a.download="RoomThread.json";a.href=URL.createObjectURL(new Blob([JSON.stringify(doc,null,2)],{type:"application/json"}));
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);dirty=false;
};
$("print").onclick=()=>{pause(true);redraw();window.print()};
window.onbeforeprint=()=>{pause(true);redraw()};
window.onafterprint=redraw;
$("help").onclick=()=>$("guide").showModal();
$("close").onclick=()=>$("guide").close();
new ResizeObserver(redraw).observe($("floor"));
solve();
