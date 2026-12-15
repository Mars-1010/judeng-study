(() => {
 'use strict';
 const desk=window.JDDesk, $=s=>document.querySelector(s), game=$('#recess'), room=$('#room');
 if(!game||!desk)return;
 const key=$('#steal'),speak=$('#teacher-joke'),teacher=$('.actor'),flash=$('.caught-snap'),snap=$('.caught-snap div');
 const query=new URLSearchParams(location.search), seconds=n=>(n/100).toFixed(2), roundLength=15000;
 const queryNumber=(k,lo,hi)=>{const t=query.get(k);if(!t||!/^\d{1,10}$/.test(t))return null;const n=Number(t);return n>=lo&&n<=hi?n:null};
 const rival=queryNumber('beat',0,1500),signature=queryNumber('seed',1,2147483647);
 const media=window.matchMedia?.('(prefers-reduced-motion: reduce)'),stills={idle:'teacher',turn:'teacher',teach:'back',caught:'shock'};
 const memory=new Map(),preload=(src)=>{if(memory.has(src))return;const img=new Image();memory.set(src,img);img.src='./'+src+'.webp'};
 function loadArt(){['teacher','back','teacher-turn','teacher-idle','shock','teacher-teach','teacher-caught'].forEach(preload)}
 function sprite(el,clip,n){
  const sheet='teacher-'+clip,img=memory.get(sheet), useSheet=img?.complete&&img.naturalWidth>=1792;
  const poster=clip==='turn'&&n>=6?'back':stills[clip];
  const asset=useSheet?sheet:poster, rows=({idle:6,turn:3,teach:5,caught:3})[clip];
  const code=asset+(useSheet?n:'');
  if(el.dataset.frame===code)return;
  el.dataset.frame=code;
  el.style.backgroundImage='url(./'+asset+'.webp)';
  el.style.backgroundSize=useSheet?'400% '+rows*100+'%':'100% 100%';
  el.style.backgroundPosition=useSheet?(n%4)*100/3+'% '+Math.floor(n/4)*100/(rows-1)+'%':'center';
 }
 const text=(s,t)=>{const el=$(s);if(el.textContent!==t)el.textContent=t};
 const choices=['最后讲两句。','刚才谁笑了？','我后脑勺有眼。','我才是班主任。','手机借我查个题。','下课来我猫窝。'];
 const feed=[['0%','100%','老师也在刷'],['100%','0%','上课前的他'],['100%','100%','晚饭有着落了'],['0%','0%','门口有东西']];
 const watchLines=['我听见了。','手拿上来。','谁的手机？','后排那位。','我没说下课。'];
 const caughtLines=['往上划，刚那条。','这条发我。','你怎么没给我点赞？','手机留下。密码呢？','你网比我快。'];
 let joke=0,secretUntil=0,gameTime=0,phase='closed',until=0,phaseAt=0,frameID=0,last=0,score=0,checks=0,saved=0,posted=0,fxUntil=0,held=false,contact=null,roundSeed=0,rng=0,pass=false,activeTicket=false,firstShift=0,willBluff=false,seenThisCycle=false;
 let paused=false,stepTime=0,replayCount=0,won=false;
 const rand=()=>{rng=(Math.imul(1664525,rng)+1013904223)>>>0;return rng/4294967296};
 const mode=m=>game.dataset.mode=m,run=()=>game.dataset.mode==='running',t=max=>Math.max(0,Math.min(1,max));
 const best=()=>Math.min(1500,Math.max(0,Number(desk.get('fishBest',0))||0));
 function say(line){text('#speechCat',line);speak.classList.remove('ping');void speak.offsetWidth;speak.classList.add('ping')}
 function note(freq,len=.09,type='sine',gain=.06,end=freq,delay=0){
  if(desk.get('silent',false))return;
  try{
   const a=desk.audio();if(!a)return;const at=a.currentTime+delay, o=a.createOscillator(),g=a.createGain();
   o.type=type;o.frequency.setValueAtTime(freq,at);o.frequency.exponentialRampToValueAtTime(end,at+len);
   g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(gain,at+.01);g.gain.exponentialRampToValueAtTime(.0001,at+len);
   o.connect(g).connect(a.destination);o.start(at);o.stop(at+len+.02)
  }catch{}
 }
 function soundLabel(){const mute=desk.get('silent',false);$('#arc-sound').classList.toggle('quiet',mute);$('#arc-sound').setAttribute('aria-label',mute?'开启音效':'关闭音效')}
 function message(line,ms=640){text('#arc-fx',line);fxUntil=gameTime+ms}
 function confetti(){
  if(media?.matches)return;const bin=$('#paperbits');bin.replaceChildren();
  for(let i=0;i<43;i++){const bit=document.createElement('i');bit.style.cssText='background:'+['#ff4b36','#fff054','#62edf9','#ff8bad','#f8fff1'][i%5]+';left:'+Math.random()*100+'%;--drift:'+(Math.random()-.5)*250+'px;animation-delay:'+Math.random()*.55+'s;animation-duration:'+(1+Math.random()*.87)+'s';bin.append(bit)}
  setTimeout(()=>bin.replaceChildren(),2600)
 }
 function showPhone(on){
  game.classList.toggle('playing-phone',on);
  if(on){const k=Math.floor(score/1150)%feed.length;const [x,y,caption]=feed[k];
   $('.mini-film').style.backgroundPosition=(x==='0%'?'15.5%':'84.5%')+' '+y;text('.phone-caption',caption)}
 }
 function hand(down){
  held=down;key.setAttribute('aria-pressed',String(down));showPhone(down&&run()&&phase!=='watch'&&!activeTicket);
  if(run())text('#steal span',phase==='watch'?'别动！':phase==='warn'?'快松手！':down?'偷玩中…':'按住偷玩')
 }
 function intro(){
  phase='intro';mode('intro');game.classList.remove('secret');secretUntil=0;joke=0;gameTime=score=0;paused=false;contact=null;activeTicket=false;
  game.classList.remove('danger');$('#report').hidden=true;flash.hidden=true;$('.opening').hidden=false;$('#score-box').hidden=true;$('#action-area').hidden=false;
  $('#arc-ticket').hidden=!desk.get('ticket',0);text('#challenge-pal','挑战同桌');text('#steal span','按住偷玩');
  const touch=navigator.maxTouchPoints>0||window.matchMedia?.('(pointer: coarse)')?.matches;
  text('#holdHelp',touch?'松开就藏好手机':'也可以按住空格键');
  const b=best();
  text('#record-text',rival!==null?'同桌偷玩了 '+seconds(rival)+' 秒':b?'最高 '+seconds(b)+' 秒':'15 秒挑战');
  text('#record-right',rival!==null?'同一局，敢来吗？':b?'15 秒一局':'不用开镜头');
  say(rival!==null?(query.get('caught')==='1'?'你同桌被我逮了。':'你同桌跑了。'):choices[0]);text('#arc-fx','');hand(false);sprite(teacher,'idle',0)
 }
 function open(){
  if(!desk.canPlay())return;
  loadArt();room.hidden=true;game.hidden=false;document.title='上课偷玩手机｜猫一回头就松手';
  soundLabel();intro();last=performance.now();cancelAnimationFrame(frameID);frameID=requestAnimationFrame(tick)
 }
 function leave(redraw=true){
  if(game.hidden)return;dismiss();cancelAnimationFrame(frameID);contact=null;hand(false);phase='closed';game.hidden=true;room.hidden=false;
  if(redraw)desk.show()
 }
 function stage(name,ms){
  phase=name;phaseAt=gameTime;stepTime=ms;until=phaseAt+ms;
  game.classList.toggle('danger',name==='warn'||name==='watch'&&!activeTicket);
  if(name==='turn'){
   activeTicket=false;seenThisCycle=false;willBluff=checks===1||checks>1&&rand()<.43;
   say(checks?'接着讲。':'看黑板。');text('#arc-fx','');text('#holdHelp','猫背对你时，按住偷玩');note(294,.11,'triangle',.09,470)
  }else if(name==='teach'){
   say('这道题必考。');text('#holdHelp','一回头就松手，别被抓住');if(!held)message(score<230?'要按住！别只点一下':'现在可以偷玩！',910)
  }else if(name==='bluff'){
   say('嗯？');note(410,.075,'triangle',.08,550)
  }else if(name==='warn'){
   say('谁在玩？');message('快松手！',ms+10);text('#holdHelp','等它转回去再按');note(880,.115,'triangle',.13,610);note(930,.12,'triangle',.13,580,.12)
  }else if(name==='watch'){
   checks++;text('#holdHelp','别按，猫还在看你');say(watchLines[(checks-1)%watchLines.length]);
   if(held){if(!intercept())return}
   else if(seenThisCycle){saved++;message('躲过一劫 × '+saved,ms);note(587);note(880,.14,'sine',.07,1050,.08)}
   else message('它在盯你…',ms)
  }
  hand(held)
 }
 function start(){
  mode('running');game.classList.remove('secret');secretUntil=0;$('.opening').hidden=true;$('#score-box').hidden=false;$('#report').hidden=true;
  gameTime=score=checks=saved=posted=0;last=performance.now();paused=false;
  pass=!!desk.get('ticket',0);roundSeed=signature||1+Math.floor(Math.random()*2147483646);rng=roundSeed;
  firstShift=1640+Math.floor(rand()*570);
  stage('turn',445);hand(true);seenThisCycle=true;paint()
 }
 function intercept(){
  if(pass&&desk.get('ticket',0)){
   pass=false;desk.set('ticket',null);activeTicket=true;$('#arc-ticket').hidden=true;showPhone(false);game.classList.remove('danger');
   say('我什么都没看见。');message('免抓券救了你！',1050);text('#holdHelp','松手，等猫转身再继续');note(784);note(1046,.2,'sine',.1,1046,.09);confetti();return true
  }
  phase='caught';phaseAt=gameTime;mode('caught');text('.caught-snap strong','手机拿来！');hand(false);contact=null;game.classList.remove('danger');flash.hidden=false;
  note(300,.31,'sawtooth',.045,62);note(680,.25,'triangle',.09,105,.12);sprite(snap,'caught',media?.matches?4:0);return false
 }
 function transition(){
  switch(phase){
   case 'turn':stage('teach',!checks?firstShift:1030+Math.floor(rand()*1040));break;
   case 'teach':if(willBluff){willBluff=false;stage('bluff',455)}else stage('warn',Math.max(525,792-63*checks));break;
   case 'bluff':stage('teach',385+Math.floor(rand()*680));break;
   case 'warn':stage('watch',765+Math.floor(rand()*550));break;
   case 'watch':stage('turn',449);break;
  }
 }
 function result(clear){
  phase='result';mode('result');won=clear;contact=null;hand(false);
  flash.hidden=true;$('#report').hidden=false;$('#score-box').hidden=true;$('#action-area').hidden=true;$('#arc-ticket').hidden=true;
  game.classList.remove('danger');const cs=Math.floor(score/10),record=best(),high=cs>record;
  if(high)desk.set('fishBest',cs);
  if(clear){say(cs===0?'你比我还像老师。':'下课！不许告诉校长。');confetti();[523,659,784,1046].forEach((f,i)=>note(f,.29,'triangle',.13,f,.105*i))}
  else say(caughtLines[replayCount++%caughtLines.length]);
  text('.report-title',clear?(cs===0?'你竟然真在听课':'下课了，没被抓！'):'手机，交上来！');
  text('#my-result',seconds(cs));
  const rating=rival!==null?(rival===cs?'和同桌打平了':rival<cs?'多玩了 '+seconds(cs-rival)+' 秒':'差同桌 '+seconds(rival-cs)+' 秒'):high&&cs>0?'个人新纪录！':'最高 '+seconds(Math.max(cs,record))+' 秒';
  text('#record-line','躲过 '+saved+' 次查岗 · '+rating);
  text('#earn-pass',desk.get('ticket',0)?'回自习室':'自习 1 分钟，领免抓券');
  if(document.activeElement===key&&key.matches(':focus-visible'))$('#retry').focus({preventScroll:true});
 }
 function paint(){
  if(phase==='intro'&&secretUntil&&gameTime>=secretUntil){
   secretUntil=0;game.classList.remove('secret');showPhone(false);say('咳。看黑板。')
  }
  const dt=gameTime-phaseAt,progress=t(dt/stepTime),still=media?.matches;
  switch(phase){
   case 'intro':case 'result':sprite(teacher,'idle',still?0:Math.floor(gameTime/62.5)%24);break;
   case 'turn':sprite(teacher,'turn',still?11:Math.round(progress*11));break;
   case 'teach':sprite(teacher,'teach',still?0:Math.floor(dt/62.5)%20);break;
   case 'bluff':sprite(teacher,'turn',11-Math.round(5*Math.sin(Math.PI*progress)));break;
   case 'warn':sprite(teacher,'turn',still?0:Math.round(11*(1-progress)));break;
   case 'watch':sprite(teacher,'idle',still?0:Math.floor(dt/62.5)%24);break;
   case 'caught':sprite(snap,'caught',still?4:Math.round(11*t(dt/475)));if(dt>485)text('.caught-snap strong','给我也看看！');break;
  }
  if(!run())return;
  text('#fish-score strong',seconds(Math.floor(score/10)));text('#bell-time',((roundLength-gameTime)/1000).toFixed(1)+' 秒后下课');
  $('.time-track i').style.transform='scaleX('+(1-gameTime/roundLength)+')';
  if(fxUntil<gameTime)text('#arc-fx','');
  if(held&&phase!=='watch'){
   showPhone(true);const earned=Math.floor(score/1000);
   if(earned>posted){posted=earned;note(490+earned*41,.087,'sine',.055,685+earned*47);if(phase!=='warn')message('偷玩 +1 秒',435)}
  }
 }
 function advance(now){
  if(now<last||paused||game.hidden||document.hidden)return;
  const delta=now-last;last=now;
  if(!run()){gameTime+=delta;if(phase==='caught'&&gameTime-phaseAt>=1280)result(false);paint();return}
  // Count only time the phone was actually out. A late frame cannot skip a turn.
  const dest=Math.min(roundLength,gameTime+delta);
  while(gameTime<dest&&run()){
   const stop=Math.min(until,dest);
   if(held&&phase!=='watch'){score+=stop-gameTime;seenThisCycle=true}
   gameTime=stop;
   if(gameTime>=roundLength){result(true);break}
   if(gameTime>=until)transition()
  }
  paint()
 }
 function tick(now){
  if(game.hidden)return;
  if(!paused&&!document.hidden)advance(now);
  frameID=requestAnimationFrame(tick)
 }
 function press(id){
  if(game.hidden||contact!==null||(!run()&&phase!=='intro'))return;
  const now=performance.now();if(paused){last=now;paused=false}else advance(now);
  if(phase==='caught'||phase==='result')return;
  contact=id;
  if(phase==='intro'){start();return}
  if(phase==='watch'){if(!activeTicket)intercept();return}
  hand(true);seenThisCycle=true;note(430,.095,'sine',.06,740)
 }
 function release(id){
  if(contact!==id)return;
  advance(performance.now());contact=null;if(!held)return;
  hand(false);if(run()){if(score<230&&phase!=='watch')message('按住才算，别只点一下！',1020);note(395,.095,'sine',.05,196);if(phase==='warn')message('藏好了！',Math.max(120,until-gameTime))}
 }
 const pointerDown=e=>{if(e.button!==0||e.isPrimary===false)return;e.preventDefault();try{key.setPointerCapture(e.pointerId)}catch{}press(e.pointerId)};
 if(window.PointerEvent){
  key.addEventListener('pointerdown',pointerDown);
  ['pointerup','pointercancel','lostpointercapture'].forEach(n=>window.addEventListener(n,e=>release(e.pointerId)))
 }else{
  key.addEventListener('touchstart',e=>{e.preventDefault();press('touch')},{passive:false});
  for(const name of ['touchend','touchcancel'])window.addEventListener(name,()=>release('touch'));
  key.addEventListener('mousedown',e=>{if(!e.button)press('mouse')});window.addEventListener('mouseup',()=>release('mouse'))
 }
 key.addEventListener('contextmenu',e=>e.preventDefault());
 key.addEventListener('click',e=>{if(e.detail===0&&!e.pointerType){if(contact==='switch')release('switch');else if(contact===null)press('switch')}});
 document.addEventListener('keydown',e=>{
  if(game.hidden||e.metaKey||e.altKey||e.ctrlKey||e.target.closest('input,textarea')||e.target.closest('button')&&e.target!==key)return;
  if(e.code==='Space'||e.code==='Enter'&&e.target===key){e.preventDefault();if(!e.repeat)press('key')}
 });
 document.addEventListener('keyup',e=>{if(e.code==='Space'||e.code==='Enter')release('key')});
 function suspend(){if(game.hidden)return;contact=null;hand(false);paused=true}
 function resume(){if(!document.hidden){last=performance.now();paused=false}}
 window.addEventListener('blur',suspend);window.addEventListener('focus',resume);
 document.addEventListener('visibilitychange',()=>document.hidden?suspend():resume());
 window.addEventListener('pageshow',resume);
 $('#arc-sound').onclick=()=>{desk.set('silent',!desk.get('silent',false));soundLabel();note(660,.15,'triangle',.085,886);if(phase==='intro')$('#arc-sound').blur()};
 speak.onclick=()=>{if(phase==='intro'){if(document.activeElement===speak)speak.blur();joke++;const secret=joke%3===0;
  game.classList.toggle('secret',secret);showPhone(secret);secretUntil=secret?gameTime+2950:0;
  say(secret?'我在备课。':choices[joke%choices.length]);
  if(secret)text('.phone-caption','网课（8秒）');note(185,.17,'triangle',.14,430);note(460,.14,'triangle',.09,285,.1)}};
 $('#teacher').onclick=()=>speak.click();
 $('#arc-ticket').onclick=()=>desk.toast('被抓时自动抵一次。学满一轮可以再领一张。');
 $('#to-desk').onclick=()=>leave();$('#playHook').hidden=false;$('#playHook').onclick=()=>{if(desk.canPlay())open();else desk.toast('先结束自习并关掉镜头，就能偷玩了。')};
 $('#retry').onclick=()=>{intro();last=performance.now();key.focus({preventScroll:true});note(381,.14,'triangle',.08,740)};
 $('#earn-pass').onclick=()=>{leave();if(!desk.get('ticket',0))desk.oneMinute()};
 const sheet=$('#challenge-sheet'),pic=$('#share-pic'),download=$('#save-sheet'),addr=$('#copy-help input');
 let drawing=0;
 function dismiss(){drawing++;if(sheet.open)sheet.close()}
 $('#hide-sheet').onclick=dismiss;
 sheet.addEventListener('click',e=>{if(e.target===sheet){const r=sheet.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismiss()}});
 function selectLink(){addr.focus();addr.select();addr.setSelectionRange(0,addr.value.length)}
 addr.onclick=selectLink;
 $('#repeat-copy').onclick=async()=>{
  try{await navigator.clipboard.writeText(addr.value);text('#repeat-copy','链接已复制')}
  catch{selectLink();text('#repeat-copy','请长按复制')}
 };
 async function makeCard(link,points,clear,id){
  try{
   const image=new Image();image.src='./challenge.jpg';
   if(image.decode)await image.decode();else await new Promise((ok,no)=>{image.onload=ok;image.onerror=no});
   if(id!==drawing||!sheet.open)return;
   const grid=window.challengeQR(link),c=document.createElement('canvas');c.width=1080;c.height=1440;
   const g=c.getContext('2d'),ink='#172231',red='#e03d2d';
   const rect=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
   g.drawImage(image,0,0,image.naturalWidth,image.naturalHeight*.73,0,0,1080,1051.2);
   g.save();g.translate(-8,1030);g.rotate(-.036);
   rect(0,0,1170,490,'#fffcec');
   for(let i=0;i<31;i++)rect(i*38,0,2,480,'#bedfeb7a');
   for(let i=0;i<13;i++)rect(0,i*38,1160,2,'#bedfeb7a');
   rect(53,0,3,490,'#f39980a8');
   function line(s,x,y,size,color,weight=900,max=580){
    g.font=weight+' '+size+'px "PingFang SC","Microsoft YaHei",sans-serif';g.fillStyle=color;g.strokeStyle=color;g.lineWidth=size*.025;g.lineJoin='round';g.fillText(s,x,y,max);g.strokeText(s,x,y,max)
   }
   line(clear?'下课了，没被抓！':'我被猫没收手机了',80,105,57,ink);
   line('偷玩了 '+points+' 秒',76,230,86,red,950,595);
   line('长按扫码，同一局你能撑多久？',82,332,42,ink,730,580);
   g.restore();
   const k=Math.floor(382/(grid.length+8)),width=k*(grid.length+8),x=865-Math.floor(width/2),y=1207-Math.floor(width/2);
   rect(x-3,y+5,width+9,width+9,'#2b1f2038');rect(x,y,width,width,'#fff');
   grid.forEach((row,j)=>row.forEach((fill,i)=>{if(fill)rect(x+(i+4)*k,y+(j+4)*k,k,k,'#101220')}));
   pic.src=download.href=c.toDataURL('image/png');pic.hidden=download.hidden=false;
   text('#share-instruction','长按存图，发给同桌扫码。猫会按同样的节奏回头。')
  }catch{if(id===drawing)text('#share-instruction','战绩图暂时没加载出来，复制下方链接也能玩同一局。')}
 }
 $('#challenge-pal').onclick=()=>{
  const link=new URL(location.pathname,location.origin);link.searchParams.set('fish','1');link.searchParams.set('beat',String(Math.floor(score/10)));link.searchParams.set('caught',won?'0':'1');link.searchParams.set('seed',String(roundSeed));
  addr.value=link.href;pic.hidden=download.hidden=true;text('#repeat-copy','复制挑战链接');text('#share-instruction','正在写挑战书…');
  sheet.showModal();sheet.scrollTop=0;makeCard(link.href,seconds(Math.floor(score/10)),won,++drawing)
 };
 window.recessRoom={open,leave:()=>leave(false)};
 if(!['trial','ending','play','study'].some(k=>query.get(k)==='1')&&query.get('src')!=='share'&&desk.canPlay())open();
})();
