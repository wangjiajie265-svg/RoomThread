"use strict";
// All drawing coordinates are centimetres. Draw at the device resolution
// so screenshots and print retain the same dimensions as the solver.
function floorplan(canvas,s,plan,t,selected,editing){
  const g=canvas.getContext("2d"),ratio=Math.max(2,window.devicePixelRatio||1);
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
  }
  g.setTransform(ratio,0,0,ratio,0,0);
  g.clearRect(0,0,w,h);
  const X=s.width,Y=s.height,scale=Math.min((w-63)/X,(h-67)/Y),ox=(w-X*scale)/2,oy=(h-Y*scale)/2;
  g.translate(ox,oy);g.scale(scale,scale);
  const pen=(col,k=1)=>{g.lineWidth=k;g.strokeStyle=col;g.stroke()};
  function rect(x,y,a,b,r,fill,line,k=1){
    g.beginPath();g.roundRect(x,y,a,b,Math.min(r,Math.abs(a)/2,Math.abs(b)/2));
    if(fill){g.fillStyle=fill;g.fill()}
    if(line)pen(line,k);
  }
  function path(points,col,k){
    g.beginPath();for(const [x,y] of points)g.lineTo(x,y);pen(col,k);
  }
  function dot(x,y,r,fill,line,k=1){
    g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=fill;g.fill();if(line)pen(line,k);
  }
  function label(text,x,y,size,color,bold=600){
    g.font=bold+" "+size+"px Segoe UI, Microsoft YaHei, sans-serif";g.fillStyle=color;g.textAlign="center";g.textBaseline="middle";
    g.fillText(text,x,y);
  }
  function gradient(x,y,a,b,...colors){
    const c=g.createLinearGradient(x,y,a,b);
    colors.forEach((color,i)=>c.addColorStop(i/(colors.length-1),color));return c;
  }
  function shadow(color="#3f2b203c",offset=4,r=8){
    g.shadowColor=color;g.shadowOffsetY=offset*scale*ratio;g.shadowBlur=r*scale*ratio;
  }
  function clear(){g.shadowColor="transparent"}
  let seed=145;
  const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  function planks(){
    shadow("#37251225",7,16);rect(-8,-8,X+16,Y+16,5,"#454841");clear();
    g.save();rect(0,0,X,Y,0,"#efdbb9");g.clip();
    const colors=["#ecd6b8","#efdcc3","#efdbbd","#f2dfc7","#efdbc0","#eed7b6"];
    for(let y=0;y<Y;y+=26){
      for(let x=-rnd()*165;x<X;){
        const span=155+Math.floor(rnd()*95);
        rect(x,y,span,26,0,colors[Math.floor(rnd()*colors.length)],"#b98d633e",.9);
        for(let i=0;i<9;i++){
          const a=x+rnd()*span,b=y+2+rnd()*21;
          g.beginPath();g.moveTo(a,b);g.bezierCurveTo(a+9,b+1,a+27,b-.7,Math.min(a+38+rnd()*90,x+span),b);
          pen(i%3?"#b97b4210":"#ffffff40",.7);
        }
        x+=span;
      }
    }
    for(let y=0;y<Y;y+=50)for(let x=0;x<X;x+=50)dot(x,y,1.05,"#57350d39");
    rect(0,0,X,Y,0,null,"#6849231e",10);
    g.restore();
    const size=Math.min(25,12/scale);
    function measure(length){
      const a=-17/scale;
      path([[0,a],[length,a]],"#8f9185",.9/scale);
      for(const x of [0,length])path([[x-3/scale,a-3/scale],[x+3/scale,a+3/scale]],"#636e64",1.1/scale);
      rect(length*.5-size*2.8,a-size*.8,size*5.6,size*1.6,2,"#f7f7f1");
      label((length/100).toFixed(2)+" m",length*.5,a,size,"#576359");
    }
    measure(X);g.save();g.translate(0,Y);g.rotate(-Math.PI/2);measure(Y);g.restore();
    const unit=100;
    const y=Y+25/scale;
    path([[0,y-3/scale],[0,y],[unit,y],[unit,y-3/scale]],"#69796e",1.25/scale);
    label("1 m",unit/2,y-6/scale,10/scale,"#516359");
  }
  function plant(x,y,w,h){
    const d=Math.min(w,h)/2;
    g.save();g.translate(x+w/2,y+h/2);
    shadow();dot(0,0,d*.7,"#d09369","#f5d4ab",3);clear();dot(0,0,d*.57,"#62432b");
    for(let i=0;i<17;i++){
      g.rotate(2.39);
      const len=d*(1-.025*i),width=len*.24;
      g.save();shadow("#22310f40",1,3);
      g.beginPath();g.moveTo(0,2);g.quadraticCurveTo(-width*1.8,-len*.72,0,-len);
      g.quadraticCurveTo(width*1.6,-len*.57,0,2);
      g.fillStyle=gradient(-width,0,width,0,"#2e624b","#4f8352",i%2?"#71954f":"#91ac5c");g.fill();clear();
      path([[0,0],[0,-len*.85]],"#bacc7c9e",1);g.restore();
    }
    g.restore();
  }
  function wood(x,y,w,h,books){
    g.save();g.translate(x+w/2,y+h/2);
    if(w<h){g.rotate(Math.PI/2);[w,h]=[h,w]}
    g.translate(-w/2,-h/2);
    shadow();rect(0,0,w,h,3,"#946246","#72442e",2);clear();
    rect(3,3,w-6,h-6,1,gradient(0,0,w,h,"#c69365","#cc9c6e","#bc8357"));
    if(books){
      rect(4,5,w-8,h-10,1,"#574332");
      for(let i=6;i<w-10;){
        const col=["#ebe2c7","#d29d67","#777f71","#627e82","#bd6651","#dbc39a"][Math.floor(rnd()*6)];
        const size=4+Math.floor(rnd()*7);
        rect(i,7,size,h*(.6+.19*rnd()),1,col,"#5e493d",.6);i+=size+1;
      }
    }else{
      for(let j=0;j<18;j++){
        const y=4+rnd()*(h-8),x=rnd()*w/2;
        path([[x,y],[x+w*.47,y+.5]],"#78401928",.8);
      }
      for(let i=1;i<3;i++)path([[i*w/3,4],[i*w/3,h-3]],"#9f6d4a",1.4);
      for(let i=0;i<3;i++)rect((i+.5)*w/3-6,h-10,12,3,1.5,"#705339");
    }
    g.restore();
  }
  function item(o){
    const {x,y,w,h}=o;
    if(o.type==="plant")plant(x,y,w,h);
    if(o.type==="wood"||o.type==="books")wood(x,y,w,h,o.type==="books");
    if(o.type==="wall"){
      shadow("#35291432",5,10);rect(x,y,w,h,1,"#484c46");clear();
      g.save();rect(x+3,y+3,w-6,h-6,0,"#686e64");g.clip();
      for(let i=-h;i<w;i+=9)path([[i+x,y+h],[i+x+h,y]],"#484e4377",1.6);
      g.restore();
    }
    if(o.type==="pouf"){
      shadow();rect(x,y,w,h,12,gradient(x,y,x+w,y+h,"#f2ae68","#df7940"),"#b86431",1.4);clear();
      rect(x+5,y+5,w-10,h-10,9,null,"#ffd7a497",1.5);
      for(const u of [.33,.67])for(const v of [.33,.67])dot(x+w*u,y+h*v,2.3,"#bd6838","#ffd09b");
    }
  }
  function sofa(p,outline=false){
    const [x,y,t]=p,L=s.length,D=s.depth;
    g.save();g.translate(x,y);g.rotate(t*Math.PI/180);
    if(outline){
      g.setLineDash([7,5]);rect(-L/2,-D/2,L,D,6,"#3b82682b","#27735e",2);g.setLineDash([]);
      rect(-L/2+7,-D/2+6,L-14,Math.min(15,D*.21),4,"#27735e33");g.restore();return;
    }
    if(s.pad){g.setLineDash([3,3]);rect(-L/2-s.pad,-D/2-s.pad,L+2*s.pad,D+2*s.pad,1,null,"#2965539c",1.5);g.setLineDash([])}
    g.scale(L/204,D/80);
    shadow("#221b124d",6,10);rect(-102,-40,204,80,9,"#14594e","#12483c",2);clear();
    for(let i=0;i<3;i++){
      const xx=-84+i*56;
      rect(xx,-25,55,61,6,gradient(xx,-25,xx,36,"#196657","#358977","#267261"),"#155f52");
      rect(xx+3,-19,49,52,5,null,"#78b49b80");
      rect(xx,-37,55,21,6,gradient(xx,-37,xx,-16,"#4f9b89","#2f816c","#1c6659"),"#14594e");
    }
    for(const sign of [-1,1]){
      const xx=sign<0?-100:85;
      rect(xx,-33,15,69,6,gradient(xx,-10,xx+15,0,"#1b6258","#4b9d86","#267360"));
      g.save();g.translate(sign*64,-1);g.rotate(sign*.24);
      shadow("#151d1555",2,4);rect(-14,-14,28,28,5,sign<0?"#f6e4bf":"#e6ab56");clear();
      rect(-11,-11,22,22,3,null,"#fff5dd98");g.restore();
    }
    g.restore();
  }
  function tag(x,y,text,fill="#214f41"){
    const size=11/scale,w=(text.length+1)*size;
    rect(x-w/2,y-size*.94,w,size*1.88,size*.94,fill);
    label(text,x,y,size,"#fffdf4");
  }
  planks();
  const removed=plan?.remove||[],stage=!!(plan&&t>0&&!editing);
  for(let i=0;i<s.objects.length;i++){
    const o=s.objects[i],skip=removed.includes(i)&&!editing;
    g.save();if(skip&&stage)g.globalAlpha=.20;
    item(o);g.restore();
    if(skip||editing){
      g.save();if(skip)g.setLineDash([5/scale,3/scale]);
      rect(o.x-1,o.y-1,o.w+2,o.h+2,3,null,skip?"#ae451a":"#394e4b70",skip?1.8/scale:1);g.restore();
    }
  }
  sofa(s.goal,true);
  if(plan){
    const pathLine=plan.path.map(([x,y])=>[x,y]);
    g.lineCap="round";g.lineJoin="round";
    path(pathLine,"#fffaf0dc",5/scale);
    g.setLineDash([7/scale,6/scale]);path(pathLine,"#17584c",2.25/scale);g.setLineDash([]);
    for(const [x,y] of pathLine)dot(x,y,4.4/scale,"#fff9e9","#1c5d4b",1.8/scale);
  }
  if(stage)sofa(s.start,true);
  sofa(stage?poseAt(plan.path,t,s):s.start);
  if(!editing&&!stage)removed.forEach((i,j)=>{
    const o=s.objects[i];tag(o.x+o.w/2,o.y+o.h*.5,(scale<.64?"":"挪 ")+(j+1),"#b74720");
  });
  if(!stage||editing)tag(s.start[0],s.start[1],"起点");
  if(!stage||t===1||editing)tag(s.goal[0],s.goal[1],"终点");
  if(editing){
    let o=s.objects[selected];
    if(o)rect(o.x-3,o.y-3,o.w+6,o.h+6,3,null,"#b33c12",2.7/scale);
    else{
      const [x,y,a]=selected==="goal"?s.goal:s.start;
      g.save();g.translate(x,y);g.rotate(a*Math.PI/180);
      rect(-s.length/2-4,-s.depth/2-4,s.length+8,s.depth+8,6,null,"#ca5423",2.5/scale);g.restore();
    }
  }
  return {ox,oy,scale};
}
