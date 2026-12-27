'use strict';
const $=id=>document.getElementById(id), picks=[...document.querySelectorAll('select')],buttons=[...document.querySelectorAll('footer button')];
const names=['관우','여포','손견','조조','유비','동탁','공손찬','엄백호','기령','전예','유선'], power=[97,100,95,81,83,87,91,85,94,83,15],types=['창병','기병','방패병','궁병'];
const colors=['#1c9095','#d74a37'],light=['#8bffea','#ffbc7d'];
picks.forEach((p,i)=>{(i%2?types:names).forEach(n=>p.add(new Option(n)));p.selectedIndex=[0,0,1,1][i];p.onchange=()=>prepare()});
let teams,actors,heroes,fx,time,playing=false,paused=false,speed=1,notice=0,cam=0;
function prepare(){
 time=0;cam=0;fx=[];heroes=[];
 teams=[0,1].map(s=>{
 const id=picks[2*s].selectedIndex,k=picks[2*s+1].selectedIndex,d=s?-1:1;
 return Array.from({length:101},(_,i)=>{
 const h=i===100,x=h?36:90+Math.floor(i/10)*12,y=h?78:12+i%10*14;
 let u={s,d,k,id,i,h,x:s?800-x:x,y,home:y,hp:h?160+power[id]*2:26,max:h?160+power[id]*2:26,cd:i%13*.045,go:!!s&&!h,hit:0,mp:55,mode:s?0:1,walk:false};
 if(h)heroes.push(u);return u})
 });actors=teams.flat();ui()
}
function say(str){$('note').textContent=str;notice=1.65}
const arts=['청룡참','무쌍격','호염진','낙뢰','쌍검진','폭염진','백마진','산악격','삼첨참','빙뢰','성광'];
function command(s,mode){
 heroes[s].mode=mode;
 for(const u of teams[s]){
  u.wing=mode===3&&!u.h?(u.y<78?-1:1):0;
  u.flankUntil=time+Math.min(24,6+Math.abs(u.x-heroes[1-s].x)/[29,45,22,26][u.k]);
 }
}
function skill(s){
 let h=heroes[s];if(h.mp<50)return;h.mp-=50;
 let foe=teams[1-s].filter(v=>v.hp>0).sort((a,b)=>(a.x-b.x)*h.d)[0];if(!foe)return;
 let x=foe.x+h.d*30;
 fx.push({x,y:75,t:.55,dur:.55,s,blast:true,id:h.id});
 for(let v of teams[1-s])if(v.hp>0&&Math.abs(v.x-x)<51&&Math.abs(v.y-75)<49)damage(v,v.h?37:28);
 say(names[h.id]+' · '+arts[h.id])
}
function damage(v,n){v.hp=Math.max(0,v.hp-n);v.hit=.11}
function multiplier(a,b){return [1,1.5,1,.65][(b-a+4)%4]}
function step(dt){
 time+=dt;notice-=dt;if(notice<=0)$('note').textContent='';
 for(let f of fx)f.t-=dt;fx=fx.filter(f=>f.t>0);
 if(time>9)heroes[1].go=true;
 if(time>6&&heroes[1].mp>=75)skill(1);
 const alive=teams.map(t=>t.filter(u=>u.hp>0)),hits=[],moves=[];
 const fronts=alive.map((group,s)=>group.reduce((x,u)=>s?Math.min(x,u.x):Math.max(x,u.x),s?800:0));

 for(const u of actors){
 if(!u.hp)continue;
 u.swing=(u.swing||0)-dt;u.cd-=dt;u.hit-=dt;u.walk=false;
 if(u.h)u.mp=Math.min(100,u.mp+dt*3);
 let foe,dist=1e9;
 for(const v of alive[1-u.s]){
 let a=v.x-u.x,b=v.y-u.y,z=a*a+b*b;
 if(z<dist){foe=v;dist=z}
 }
 if(!foe)continue;
 let mode=u.h?(u.go?0:2):heroes[u.s].mode;
 let reach=u.h?24:[19,14,13,134][u.k],home=u.s?764:36;
 let retreat=mode===2&&Math.abs(u.x-home)>2;
 const edge=fronts[1-u.s]+u.d*(22+u.i%5*5);
 if(u.wing&&(time>=u.flankUntil||u.d*(edge-u.x)<=0||!count(1-u.s)))u.wing=0;
 if(dist<=reach*reach&&!retreat&&!u.wing){
 if(u.cd<=0){
 u.swing=.19;u.cd=u.h?.48:[1.05,1.13,1.2,1.65][u.k];
 let n=u.h?6+power[u.id]*.22:[9,10,8,7][u.k]*(foe.h?.44:multiplier(u.k,foe.k));
 if(u.k===3&&!u.h)fx.push({x:u.x,y:u.y,X:foe.x,Y:foe.y,t:.26,dur:.26,s:u.s});
 if(!u.h&&u.k===3&&!foe.h&&foe.k===2)n*=.45;
 hits.push([foe,n])
 }
 continue
 }
 if(mode===1||mode===2&&!retreat)continue;
 let x=retreat?home:foe.x,y=retreat?u.home:foe.y;
 if(u.wing){
  y=u.wing<0?7+u.i%5*4:149-u.i%5*4;
  x=Math.max(13,Math.min(787,edge));
  if(Math.abs(y-u.y)>22)x=u.x+u.d*Math.min(75,Math.abs(x-u.x));
 }
 let dx=x-u.x,dy=y-u.y,r=Math.hypot(dx,dy)||1,v=Math.min(r,(u.h?49:[29,45,22,26][u.k])*dt);
 moves.push([u,dx/r*v,dy/r*v])
 }
 for(const [u,x,y] of moves){u.x=Math.round((u.x+x)*1e6)/1e6;u.y+=y;u.walk=true}
 for(let [v,n] of hits)damage(v,n);
 for(const t of alive)for(let i=0;i<t.length;i++)for(let j=0;j<i;j++){
 let a=t[i],b=t[j],dx=a.x-b.x,dy=a.y-b.y;if(Math.abs(dx)>10||Math.abs(dy)>10)continue;
 let r=Math.hypot(dx,dy)||.01;if(r<9){let k=(9-r)*.28/r;a.x+=dx*k;b.x-=dx*k;a.y+=dy*k;b.y-=dy*k}
 }
 for(let a of actors){a.y=Math.max(2,Math.min(154,a.y));a.x=Math.round(Math.max(12,Math.min(788,a.x))*1e6)/1e6}
 if(!heroes[0].hp||!heroes[1].hp)finish(!heroes[0].hp?(!heroes[1].hp?'무승부':'패배'):'승리');
}
function finish(label){playing=false;paused=false;$('title').textContent=label;$('sub').textContent=Math.floor(time)+'초 · 아군 '+count(0)+'명 / 적군 '+count(1)+'명 생존';$('menu').hidden=false;$('start').textContent='다시 출전';$('note').textContent='';ui()}
const count=s=>teams[s].filter(a=>!a.h&&a.hp).length;
let closeUp=false;
const sites=[['장안',12,45,5,2],['낙양',31,31,1,1],['허창',50,48,3,3],['업',68,17,6,1],['하비',78,50,4,0],['건업',68,81,2,2],['양양',44,80,8,0],['완',25,69,9,3]];
function chooseSite(i){
 const [city,,,id,k]=sites[i];
 picks[2].selectedIndex=id;picks[3].selectedIndex=k;
 $('map').hidden=true;$('title').textContent=city+' 전투';
 $('sub').textContent='서기 190년 · 자유 대전';$('start').textContent='출전';
 prepare()
}
$('back').onclick=()=>$('map').hidden=false;
$('zoom').onclick=()=>{closeUp=!closeUp;$('zoom').textContent=closeUp?'전체':'근접'};
if(document.createElement){
 $('hills').innerHTML=Array.from({length:58},(_,i)=>'<use href="#hill" x="'+(i*79%590)+'" y="'+(i*i*29%351)+'"/>').join('');
 sites.forEach(([city,x,y,id],i)=>{
  const b=document.createElement('button');
  b.style.left=x+'%';b.style.top=y+'%';
  b.innerHTML='<strong style="background:'+['#714075','#be372b','#284989','#285d60'][i%4]+'">'+names[id][0]+'</strong><i></i><b>'+city+'</b>';
  b.onclick=()=>chooseSite(i);$('map').append(b)
 })
}
function portrait(h){
 const g=$('face'+h.s).getContext('2d');if(!g)return;
 const r=(x,y,w,l,t)=>{g.fillStyle=t;g.fillRect(x,y,w,l)};
 const black='#180f1d',skin=h.id===0?'#cb6944':'#e49664',gold='#ffc667',cloth=['#227264','#ac2c32','#985629','#615494','#408c65','#883c52','#637599','#357684','#a67947','#455d85','#875632'][h.id];
 r(0,0,48,48,'#10172c');r(0,36,48,12,cloth);
 for(let j=0;j<12;j++)r(8-j,34+j,32+2*j,2,j%4===0?gold:cloth);
 r(8,10,33,26,black);r(14,11,26,21,skin);r(14,18,6,14,'#9b4837');r(29,19,5,9,'#ffcb88');
 for(let x of [19,33]){r(x,21,7,3,'#fff3ce');r(x+4,21,3,3,black);r(x-1,18,9,2,black)}
 r(25,20,9,2,black);r(28,27,7,2,'#883d2b');
 if(h.id!==10){r(19,30,22,4,black);r(21,34,15,h.id===0?14:8,black);r(23,33,3,9,'#412637');r(29,34,7,1,skin)}
 for(let j=0;j<13;j++)r(16-j,j+2,18+2*j,2,j===4?gold:cloth);
 r(4,14,42,3,gold);r(28,6,7,11,'#ed9939');r(30,8,3,6,'#fff1a1');r(6,17,6,17,cloth)
}
function horse(a,bob,ink){
 const coat=a.id===6?'#ddd1ad':a.h?'#8d3926':'#664037';
 for(const k of [-8,5])for(const side of [-1,1]){
  const foot=k+side*3+Math.round(side*bob*1.7);
  line(k,-9,foot,-2,side===1?coat:ink,2);rect(foot-1,-2,3,2,ink)
 }
 for(let j=0;j<8;j++)rect(-10-j,-13+j+Math.sin(time*7+j*.4),3,4,ink);
 rect(-11,-15,22,9,ink);rect(-10,-14,20,7,coat);rect(-9,-14,6,2,'#cd8050');
 for(let j=0;j<10;j++){rect(3+j*.55,-12-j,7,4,ink);rect(5+j*.55,-12-j,5,4,coat)}
 rect(10,-24,2,4,ink);rect(10,-21,7,6,coat);rect(14,-18,5,5,coat);rect(16,-15,4,2,ink);
 rect(13,-20,2,1,'white');rect(15,-18,1,5,'#e8b34d');line(16,-14,2,-12,ink);
 rect(-6,-15,10,7,colors[a.s]);rect(-6,-9,10,1,'#ffcd65');c.translate(0,-11)
}

function ui(){
 heroes.forEach((h,s)=>{portrait(h);$("mp"+s).value=h.mp;let hp=$('hp'+s);hp.max=h.max;hp.value=h.hp;$(s?'enemy':'player').textContent=names[h.id]+' · '+types[h.k]+' '+count(s)+'명 · '+Math.ceil(h.hp)+' HP'});
 buttons.forEach((b,i)=>{b.disabled=!playing||paused&&i!==6||i===5&&heroes[0].mp<50;b.classList.toggle('on',i===heroes[0].mode||i===4&&heroes[0].go)});
 buttons[4].textContent=heroes[0].go?'무장 후퇴':'무장 출격';buttons[5].textContent=arts[heroes[0].id]+' '+Math.floor(heroes[0].mp)+'/100';
 $('pause').disabled=!playing;$('pause').textContent=paused?'계속':'정지'
}
buttons.forEach((b,i)=>b.onclick=()=>{let h=heroes[0];if(i<4){command(0,i);say(['전군 돌격','전군 대기','전군 후퇴','포위 개시'][i])}else if(i===4)h.go=!h.go;else if(i===5){skill(0);if(!heroes[1].hp)finish('승리')}else finish('퇴각');ui()});
$('start').onclick=()=>{$('map').hidden=true;prepare();playing=true;paused=false;$('menu').hidden=true;say('적군 접근 중 · 명령을 내리세요');ui()};
$('pause').onclick=()=>{paused=!paused;ui()};$('speed').onclick=()=>{speed=speed===1?2:1;$('speed').textContent=speed+'×'};
document.onvisibilitychange=()=>{if(document.hidden&&playing){paused=true;ui()}};
const canvas=$('scene'),c=canvas.getContext('2d');
let W,H;
function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h)}
function line(x,y,X,Y,color,w=1){c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()}
function draw(){
 if(!$("map").hidden)return;
 const ratio=canvas.clientWidth/Math.max(1,canvas.clientHeight);
 W=800;H=Math.max(245,Math.min(720,Math.round(W/ratio)));
 if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
 const floor=H*.25,gap=Math.abs(heroes[1].x-heroes[0].x);
 const scale=playing?(closeUp?3.6:Math.min(3,Math.max(1,735/(gap+75)))):1;
 const front=teams.map((t,s)=>t.reduce((x,a)=>!a.hp?x:s?Math.min(x,a.x):Math.max(x,a.x),s?800:0));
 const focus=closeUp&&gap>165&&front[1]-front[0]<160?(front[0]+front[1])/2:(closeUp&&gap>165?heroes[0].x+55:(heroes[1].x+heroes[0].x)/2);
 const aim=Math.max(0,Math.min(800-800/scale,focus-400/scale));
 cam=Math.min(800-800/scale,cam+(aim-cam)*.19);if(scale===1)cam=0;
 let sky=c.createLinearGradient(0,0,0,floor);sky.addColorStop(0,'#723956');sky.addColorStop(.64,'#ef8052');sky.addColorStop(1,'#ffcf75');rect(0,0,W,floor,sky);
 c.fillStyle='#ffe49b';c.beginPath();c.arc(542-cam*.15,floor*.56,Math.min(46,floor*.36),0,7);c.fill();
 for(let i=1;i<46;i++)rect((i*173+time*2)%890-85,floor*(.1+i%13*.04),12+i%7*12,2,'#ffcc8740');
 for(let j=0;j<3;j++)for(let i=0;i<800;i+=3){
 let x=i+cam*(j+1)*.24,y=floor*(.54+j*.14+.085*Math.sin(x*.023+j*2)+.04*Math.cos(x*.06)+.022*Math.sin(x*.14));
 rect(i,y,3,floor-y+2,['#a6534d','#713f48','#382e40'][j])
 }
 for(let i=-1;i<11;i++){let x=i*90-cam*.45;rect(x,floor-12,92,13,'#322733');if(i%3===0){rect(x,floor-28,25,24,'#322733');for(let k=0;k<9;k++)rect(x-8+k*2,floor-29-k,41-k*4,2,'#322733');rect(x+6,floor-24,4,6,'#ec9557')}}
 for(let i=0;i<100;i++)rect(i*10-cam*.45,floor-15,6,4,'#322733');
 for(let i=0;i<4;i++){
  const x=i*270-cam*.45;
  for(let j=0;j<2;j++){
   let y=floor-29-j*14;
   rect(x+4,y-9,17,10,'#322733');
   for(let k=0;k<21;k++)rect(x-8+k*2,y-6+Math.min(4,Math.abs(k-10))-(Math.abs(k-10)>8?3:0),3,3,'#251f32');
   for(let k=0;k<3;k++)rect(x+6+k*5,y-1,2,4,'#ffaf59')
  }
 }
 let land=c.createLinearGradient(0,floor,0,H);land.addColorStop(0,'#d38f58');land.addColorStop(1,'#795043');rect(0,floor,W,H,land);
 for(let i=1;i<530;i++)rect((i*357.7+850-cam)%810-10,floor+(i*i*11.37)%(H-floor),i%10+2,2,i%2?'#ffcd773d':'#512d3938');
 const Y=y=>floor+28+y*(H-floor-44)/158;
 for(let s=0;s<2;s++)for(let j=0;j<4;j++){
 let x=(s?760:40)+j*(s?-34:34)-cam*.4,y=floor+8;
 rect(x,y-51,2,52,'#331f26');rect(x+2,y-49,17,30,colors[s]);rect(x+2,y-47,17,2,'#ffca72');rect(x+9,y-39,3,14,'#ffde8f');rect(x+5,y-35,11,3,'#ffde8f')
 }
 // Keep silhouettes readable in the close camera. Simulation always uses every soldier.
 const visible=[];
 for(const a of actors){
  if(!a.hp)continue;
  if(closeUp&&playing&&!a.h&&actors.some(b=>b.h&&b.hp&&Math.abs(b.x-a.x)<18&&Math.abs(b.y-a.y)<34))continue;
  if(closeUp&&playing&&!a.h&&visible.some(b=>b.s===a.s&&Math.abs(a.x-b.x)<15&&Math.abs(a.y-b.y)<31))continue;
  visible.push(a)
 }
 for(let a of visible.sort((a,b)=>a.h-b.h||a.y-b.y)){
 let x=(a.x-cam)*scale,y=Y(a.y)+(a.h&&scale>2?20:0),s=a.s,m=a.h||a.k===1,p=a.hit>0?'#fff':colors[s],ink='#222334',bob=a.walk?Math.sin(time*18+a.i)*1.6:0;
 c.save();c.translate(Math.round(x),Math.round(y));let z=(a.h?Math.min(4.05,2.25+1.05*(scale-1)):Math.min(2.25,1+.5*(scale-1)))*(H>500?1.28:1);c.scale(z*a.d,z);
 rect(-6,0,13,2,'#341c3255');
 if(m)horse(a,bob,ink);
 else{rect(-3+bob,-4,2,5,ink);rect(1-bob,-4,2,5,ink)}
 c.translate(0,Math.round(bob*.6));rect(-4,-11,8,9,ink);rect(-4,-10,7,6,p);rect(-4,-6,7,1,'#ffc670');rect(-3,-16,7,6,ink);rect(0,-14,4,3,'#ffba78');rect(-4,-16,8,2,'#475267');rect(-2,-18,3,3,p);
 rect(2,-14,1,1,ink);rect(-3,-10,2,2,light[s]);rect(-3,-5,6,1,ink);
 if(a.h){rect(-2,-6,4,8,ink);rect(-1,1,5,2,"#56332a")}
 if(a.walk&&a.i%3===0)rect(-9-Math.abs(bob)*2,m?5:0,4,2,'#ffd89880');
 if(a.hit>0){rect(-6,-17,12,1,'#fff4a8');rect(0,-21,1,9,'white')}
 if(a.h){rect(-9,-20,10,3,light[s]);rect(-7,-18,4,3,p);rect(-4,-16,9,1,'#ffdb76');rect(-5,-10,3,7,'#ffcb62');
 let attackHero=a.swing>0;
 const silk=['#35ad75','#e63f43','#ff922e','#8a76c6','#80ca86','#982e49','#ede3bf','#429cab','#b17f4b','#6696c4','#ffbf59'][a.id];
 for(let i=0;i<9;i++)rect(-5-i,-12+Math.sin(time*6+i*.5)*2+i*.45,1,8-i*.52,silk);
 rect(-4,-19,8,3,silk);rect(0,-19,2,2,'#ffe381');
 if(a.id===1)for(let j=0;j<12;j++)for(let k of [0,1])rect(-j,-20-j*(1+k*.55)+j*j*.07,2,2,'#ff574a');
 else if(a.id!==10)rect(-1,-12,3,a.id===0?10:3+a.id%4,ink);
 if(a.id>1)rect(-3,-20-a.id%4,5,2+a.id%4,silk);
 if(attackHero)for(let i=0;i<13;i++)rect(9+6*Math.sin(i*.24),i-17,3,2,'#fff5a7')
 }
 let attack=a.swing>0;
 if(a.k===3&&!a.h){line(3,-13,7,-8,ink);line(7,-8,3,-3,ink)}
 else if(a.k===2&&!a.h){rect(1,-11,6,10,'#532d29');rect(2,-10,4,8,'#e3af68');rect(3,-7,2,2,ink)}
 else {let tx=attack?16:10,ty=attack?-8:-19;line(-2,-5,tx,ty,'#43292a',1.5);if(a.h&&a.id===0){rect(tx-3,ty,6,3,'#59d8ab');rect(tx+2,ty-4,2,5,'white')}
 if(a.h&&a.id===1)rect(tx-4,ty-1,9,2,'#ffce6a');
 rect(tx-1,ty-2,a.h?6:4,a.h?4:2,'#fff5c5')}
 c.restore();
 if(a.h&&x>=0&&x<=800){c.font='bold 14px sans-serif';c.textAlign='center';let xx=Math.max(23,Math.min(777,x)),yy=Math.max(19,y-35*z);rect(xx-21,yy-14,42,19,'#141420');c.fillStyle=light[s];c.fillText(names[a.id],xx,yy);rect(xx-21,yy+4,42*a.hp/a.max,2,light[s])}
 }
 for(let f of fx){let x=(f.x-cam)*scale,y=Y(f.y),t=f.t/f.dur;
 if(f.blast&&(f.id%3!==0||f.id===0)){
 const hue=f.id===0?'#69ffce':f.id%3===1?'#ff693d':'#ffce53';
 c.globalAlpha=t;
 for(let j=0;j<90;j++){
  let q=j*.07+time*5,r=(1-t)*65;
  rect(x+Math.cos(q)*r,y+Math.sin(q)*r*.6,6,4,hue);
  if(j<50)rect(x-50+j*2,y+(j-25)*(f.id%2?1:-1)*1.5,6,5,'#fffee0')
 }
 c.globalAlpha=1
 }
 else if(f.blast){c.globalAlpha=t;rect(x-51*scale,Y(26),102*scale,Y(124)-Y(26),light[f.s]);for(let j=-1;j<=1;j++){let b=x+j*30;line(b+15,0,b-8,y*.65,'white',4);line(b-8,y*.65,b+12,y*.65,'white',4);line(b+12,y*.65,b,Y(120),'#fffbc9',5)}c.globalAlpha=1}
 else{let X=x*t+(f.X-cam)*scale*(1-t),v=y*t+Y(f.Y)*(1-t)-50*Math.sin(t*Math.PI);line(X,v,X+7,v+2,'#ffeda2',2)}
 }
}
prepare();let last=0,acc=0;
function frame(now){if(playing&&!paused){acc+=Math.min(.09,(now-last)/1000)*speed;while(acc>=1/30&&playing){step(1/30);acc-=1/30}ui()}last=now;draw();requestAnimationFrame(frame)}
requestAnimationFrame(frame)
