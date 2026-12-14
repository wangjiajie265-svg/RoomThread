"use strict";
const layouts=[
  {title:"客厅换位",width:820,height:540,length:204,depth:80,pad:4,grid:10,
    start:[160,270,0],goal:[660,240,90],
    objects:[
      {name:"中央隔墙",type:"wall",x:390,y:170,w:30,h:200,cost:0},
      {name:"餐边柜",type:"wood",x:344,y:0,w:135,h:95,cost:6},
      {name:"龟背竹",type:"plant",x:344,y:429,w:60,h:60,cost:1},
      {name:"脚凳",type:"pouf",x:431,y:421,w:78,h:74,cost:2},
      {name:"矮书架",type:"books",x:15,y:0,w:190,h:44,cost:0},
      {name:"窗边盆栽",type:"plant",x:728,y:436,w:80,h:80,cost:2},
      {name:"边柜",type:"wood",x:761,y:15,w:59,h:117,cost:0},
    ]},
  {title:"玄关转角",width:760,height:580,length:200,depth:80,pad:4,grid:10,
    start:[140,470,0],goal:[640,140,90],
    objects:[
      {name:"卧室",type:"wall",x:0,y:0,w:444,h:372,cost:0},
      {name:"储物柜",type:"wood",x:456,y:0,w:54,h:175,cost:0},
      {name:"脚凳",type:"pouf",x:460,y:380,w:85,h:84,cost:3},
      {name:"盆栽",type:"plant",x:670,y:500,w:70,h:70,cost:1},
      {name:"矮凳",type:"pouf",x:310,y:504,w:68,h:68,cost:2},
      {name:"书架",type:"books",x:720,y:100,w:40,h:180,cost:0}
    ]},
  {title:"工作室窄门",width:800,height:480,length:204,depth:82,pad:4,grid:10,
    start:[160,220,0],goal:[630,220,0],
    objects:[
      {name:"上隔断",type:"wall",x:390,y:0,w:30,h:180,cost:0},
      {name:"下隔断",type:"wall",x:390,y:260,w:30,h:220,cost:0},
      {name:"书柜",type:"books",x:90,y:0,w:176,h:55,cost:4},
      {name:"绿植",type:"plant",x:40,y:366,w:66,h:66,cost:1},
      {name:"长凳",type:"pouf",x:498,y:66,w:116,h:70,cost:2},
      {name:"桌子",type:"wood",x:565,y:348,w:178,h:92,cost:0}
    ]}
];
if(typeof module!=="undefined")module.exports=layouts;
