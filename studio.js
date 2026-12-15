window.jdCode=["111111101001001010111111101111111", "100000101010101001001101101000001", "101110100111111110111000101011101", "101110101011100000100001101011101", "101110100011100010100010101011101", "100000100101111110000010001000001", "111111101010101010101010101111111", "000000001010000111010010000000000", "101101110100101111101110001001011", "001010010001110011011011101101101", "111111100100010010100011111111011", "010101010011000101010001010101011", "010111101011001010010010010111011", "001011000000011001001010110100010", "001110101101100000111010101111100", "111111010110001100001101111000100", "000010110101101000101101111011100", "011010010011100110001001111011011", "010010110111111110101000101110110", "110100000000001111110010011010011", "110110101011010110010100110101100", "110100001101101110011101001001001", "001001110111010100001001110000011", "010101000101000100000001100111001", "101100110100001001100001111111000", "000000001011011110010110100011000", "111111101111100001110011101010000", "100000101011111101111101100011100", "101110100101111111110111111110111", "101110101111101011001011000100001", "101110101110001111001100101101000", "100000100000110001001000110110001", "111111101001001011110110001011100"];
(function studio(){
'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s)), modal=$('#modal'), panel=$('#content'), goal=$('#goal'), pad=n=>String(n).padStart(2,'0'), shareURL='https://mars-1010.github.io/judeng-study/?src=share';
const esc=t=>String(t).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem('jd.'+k))??d}catch{return d}};
const save=(k,v)=>{try{if(v===null)localStorage.removeItem('jd.'+k);else localStorage.setItem('jd.'+k,JSON.stringify(v))}catch{}};
let used=load('history',[]);if(!Array.isArray(used))used=[];
const localDay=(d=new Date())=>[d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-');
function pulse(){}
function trackStart(){}
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
let msgWait,catIndex=0;
const lines=['人类，你今天捕猎了吗？','别一直点我。点笔。','你翻一页，我少站一会儿。','我没走神。我没神。','这道题我看过。没看懂。','放心，摄像头关着我也长这样。','你先写个「解」。','我站久了有点想考研。','你学吧，我站着。'];
function say(t){$('#saying').textContent=t}
function toast(t){const el=$('#toast');el.textContent=t;el.hidden=false;clearTimeout(msgWait);msgWait=setTimeout(()=>el.hidden=true,3400)}
function show(title,html){$('#heading').textContent=title;panel.innerHTML=html;if(!modal.open)modal.showModal();modal.scrollTop=0}
function close(){modal.close()}
const btn=(act,t,cls='secondary')=>`<button class="${cls}" data-act="${act}">${t}</button>`;
function rounds(){let sum=used.filter(r=>localDay(new Date(r.at))===localDay()).reduce((a,r)=>a+r.seconds,0);$('#today').textContent=sum&&sum<60?sum+' 秒':Math.floor(sum/60)+' 分钟'}
function formatLength(t){return (t>=60?Math.floor(t/60)+' 分':'')+(t%60||t===0?(t%60)+' 秒':'钟')}
const glyphs=[
['0111110','1100011','1100011','1100011','1100011','1100011','1100011','1100011','1100011','0111110'],
['0011000','0111000','1111000','0011000','0011000','0011000','0011000','0011000','0011000','1111111'],
['0111110','1100011','0000011','0000011','0000110','0001100','0011000','0110000','1100000','1111111'],
['1111110','0000011','0000011','0000011','0011110','0000011','0000011','0000011','0000011','1111110'],
['0000110','0001110','0011110','0110110','1100110','1100110','1111111','0000110','0000110','0000110'],
['1111111','1100000','1100000','1100000','1111110','0000011','0000011','0000011','1100011','0111110'],
['0111110','1100000','1100000','1100000','1111110','1100011','1100011','1100011','1100011','0111110'],
['1111111','0000011','0000011','0000110','0000110','0001100','0001100','0011000','0011000','0011000'],
['0111110','1100011','1100011','1100011','0111110','1100011','1100011','1100011','1100011','0111110'],
['0111110','1100011','1100011','1100011','0111111','0000011','0000011','0000011','0000011','0111110']];
const glyphPaths=glyphs.map(rows=>rows.map((row,y)=>Array.from(row.matchAll(/1+/g)).map(m=>`M${m.index*10} ${4+y*10}h${m[0].length*10}v10h-${m[0].length*10}z`).join('')).join(''));
let lastClock;
function clock(sec){if(lastClock===sec)return;lastClock=sec;const s=pad(Math.floor(sec/60))+':'+pad(sec%60);$('#clockText').textContent=s;$('#digits').setAttribute('aria-label',s);
$('#numbers').innerHTML=Array.from(s).map((c,i)=>c===':'?'<path fill="#ffca70" d="M176 27h18v18h-18zM176 67h18v18h-18z"/>':`<path transform="translate(${[0,84,0,216,300][i]} 0)" d="${glyphPaths[c]}"/>`).join('');
document.title=(timer?s+' · ':'')+'橘灯自习室'+(timer?'':' · 伪人猫的摸鱼测谎局')}
let minutes=load('minutes',25);if(!Number.isInteger(minutes)||minutes<1||minutes>99)minutes=25;
// A challenge shared with a returning visitor should not dismiss or cover their saved review.
const directCinema=new URLSearchParams(location.search).get('ending')==='1';
const tryMinute=!directCinema&&new URLSearchParams(location.search).get('trial')==='1';
const directPlay=!directCinema&&new URLSearchParams(location.search).get('play')==='1';
let timer=load('active',null), review=directPlay||tryMinute?null:load('review',null), lastRound=null, wake=null;
if(timer&&!(timer.total>0&&timer.total<=5940&&Number.isFinite(timer.end)&&Number.isFinite(timer.left)))timer=null;
if(tryMinute&&!timer)minutes=1;
goal.value=load('draft','');
goal.addEventListener('input',()=>save('draft',goal.value));
$('#goalForm').onsubmit=e=>{e.preventDefault();goal.blur();if(!timer&&!preparing)consent(false)};
let ac,noise=null,master,ambient='off',volume=load('volume',32);
function audio(){try{if(!ac)ac=new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume().catch(()=>{});return ac}catch{return null}}
function chime(complete=false){if(load('silent',false))return;const a=audio();if(!a)return;(complete?[523,659,784,1047]:[660,880]).forEach((f,i)=>{const o=a.createOscillator(),g=a.createGain(),t=a.currentTime+i*.105;o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.08,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+.55);o.connect(g).connect(a.destination);o.start(t);o.stop(t+.6)})}
function sound(kind){if(noise){noise.stop();noise.disconnect();noise=null}ambient=kind;
if(kind!=='off'){const a=audio();if(!a){ambient='off';$('#soundNote').textContent='此浏览器暂不支持环境音。';return}let length=a.sampleRate*8;const buf=a.createBuffer(2,length,a.sampleRate);for(let c=0;c<2;c++){const arr=buf.getChannelData(c);let lo=0,mid=0;for(let i=0;i<length;i++){const x=Math.random()*2-1;lo=(lo+.023*x)/1.023;mid=mid*.76+x*.24;arr[i]=kind==='rain'?(mid*.4+lo*.75+x*.025)*(1+.055*Math.sin(i*2*Math.PI/length*3)):lo*2.5}
if(kind==='rain')for(let n=0;n<260;n++){let start=Math.floor(Math.random()*(length-3000)),f=600+Math.random()*1200,mag=.01+Math.random()*.065;for(let j=0;j<2500;j++){arr[start+j]+=mag*Math.sin(j*f*2*Math.PI/a.sampleRate)*Math.exp(-j/420)}}}
noise=a.createBufferSource();noise.buffer=buf;noise.loop=true;master=a.createGain();master.gain.value=volume/100*.45;noise.connect(master).connect(a.destination);noise.start()}
$('#soundBtn').classList.toggle('on',ambient!=='off');$('#soundBtn span').textContent=({rain:'窗外雨声',brown:'棕噪音',off:'环境音'})[ambient];$$('[data-sound]').forEach(el=>el.classList.toggle('picked',el.dataset.sound===ambient))}
function sounds(){show('环境音',`<p id="soundNote" class="sub">选一种声音，小声放着就好。</p><div>${[['off','安静'],['rain','窗外雨声'],['brown','棕噪音']].map(([v,t])=>`<button data-sound="${v}" class="soundChoice ${ambient===v?'picked':''}">${t}</button>`).join('')}</div><div class="listitem"><label for="volume">环境音量</label><span id="percent">${volume}%</span></div><input type="range" min="0" max="100" id="volume" value="${volume}"><label class="check"><input id="bell" type="checkbox" ${load('silent',false)?'':'checked'}>开启计时、镜头提示音和结局声音</label>${btn('close','好了','lightbtn full')}`);$('#volume').oninput=e=>{volume=Number(e.target.value);save('volume',volume);$('#percent').textContent=volume+'%';if(master)master.gain.value=volume/100*.45};$('#bell').onchange=e=>{save('silent',!e.target.checked);if(e.target.checked)chime()}}
function choose(m,remember=true){minutes=m;if(remember)save('minutes',minutes);const custom=![15,25,45].includes(m);$('#custom span').textContent=custom?m+' 分钟':'自定义';$$('.choices button').forEach(el=>{let selected=Number(el.dataset.min)===m||(el.id==='custom'&&custom);el.classList.toggle('selected',selected);el.setAttribute('aria-pressed',selected)});clock(m*60)}
function remaining(){return !timer?minutes*60:timer.paused?timer.left:Math.max(0,Math.ceil((timer.end-Date.now())/1000))}
async function keep(){if(wake||!navigator.wakeLock||!timer||timer.paused||document.hidden)return;try{const temp=await navigator.wakeLock.request('screen');if(!timer||timer.paused){temp.release();return}wake=temp;temp.addEventListener('release',()=>{if(wake===temp)wake=null})}catch{}}
function release(){wake?.release().catch(()=>{});wake=null}
function render(){
const on=!!timer; if(on&&window.recessRoom)window.recessRoom.leave(); $('.desk').classList.toggle('active',on);$('#choices').hidden=on;$('#goalForm').hidden=on;$('#currentGoal').hidden=!on;$('#phase').hidden=!on;$('#end').hidden=!on;$('.meter').hidden=!on;
$('#aiGo').hidden=on;$('#aiGo').disabled=preparing;$('#go').disabled=!on&&preparing;
$('#aiGo span').textContent=preparing?'镜头准备中…':'AI 陪学';
$('#go').className=on?'primary':'secondary';
$('#go').innerHTML=!on?'只计时':on&&!timer.paused?icon('pause')+'<span>暂停</span>':icon('play')+'<span>'+(on?'继续':'开始专注')+'</span>';
if(on){$('#phase').textContent=timer.paused?'已暂停':timer.break?'休息中':cameraOn()&&!testing&&!preparing?'AI 陪学中':'专注中';$('#currentGoal').textContent=timer.break?'去喝口水，位置给你留着。':timer.goal||'这一轮，只做一件事。';$('#end').innerHTML=icon('stop')+(timer.break?'跳过':'结束');progress()}else choose(minutes,false);
lastClock=-1;clock(remaining());rounds()}
function progress(){$('#progress').style.width=(100*(1-remaining()/timer.total))+'%'}
// The camera can join a timer already in progress. Cache only duration totals so
// a refresh or a second tab finishing the same clock cannot invent a second score.
let watch=null, queuedFilm=null, preparing=false;
const runningStudy=()=>timer&&!timer.paused&&!timer.break&&remaining()>0;
function breakSample(){watch?.meter.cut()}
function watchStudy(){
 if(!timer||timer.break||!window.DeskVerdict||watch?.id===timer.id)return;
 const saved=load('watch',null);
 watch={id:timer.id,meter:window.DeskVerdict.create(saved?.id===timer.id?saved.stats:null)};
 timer.assisted=true;save('active',timer);
}
function observeStudy(s){
 displaySignals(s);
 if(!runningStudy()||document.hidden||cinema.open||testing||!cameraOn()){breakSample();return}
 watchStudy();if(!watch)return;
 watch.meter.observe(s,performance.now());
 save('watch',{id:watch.id,stats:watch.meter.snapshot()});
 const el=$('#observeTime');if(el)el.textContent=liveProgress()
}
function liveProgress(){
 if(!timer||timer.break)return '专注计时开始后才会累计。';
 if(timer.paused)return '计时已暂停，这段不参与结局。';
 const stats=watch?.meter.snapshot();
 return stats?'已观察 '+formatLength(Math.round((stats.seen+stats.away)/1000))+' · 到点自动放映':'正在等镜头就绪。'
}
function gradeStudy(s,spent){
 const saved=load('watch',null);
 const stats=watch?.id===s.id?watch.meter.snapshot():saved?.id===s.id?saved.stats:null;
 const result=(stats||s.assisted)&&window.DeskVerdict?window.DeskVerdict.decide(stats,spent):null;
 if(saved?.id===s.id)save('watch',null);
 watch=null;return result
}
function playQueued(){
 if(!queuedFilm||document.hidden)return;
 const rec=queuedFilm;queuedFilm=null;
 if(!timer&&review===rec.id&&modal.open&&!cinema.open&&rec.film)projectFilm(rec.film)
}
function begin(rest){
 const total=rest?300:minutes*60;
 queuedFilm=null;watch=null;
 timer={id:Date.now().toString(36),total,left:total,end:Date.now()+total*1000,paused:false,break:rest,goal:goal.value.trim()};
 save('active',timer);
 if(!rest){
  trackStart();
  if(cameraOn()&&!testing&&!preparing){window.DeskCamera?.interrupt?.();watchStudy()}
 }
 say(rest?'休息五分钟。我值班。':timer.assisted?'花和包袱都带了。你先学。':'好的。我现在开始罚站。');
 render();keep();chime()
}
function go(){
 if(!timer){if(!preparing)begin(false);return}
 if(!remaining()){finish();return}
 if(timer.paused){timer.end=Date.now()+timer.left*1000;timer.paused=false;keep();say('你回来了。我一直没坐。')}
 else{timer.left=remaining();timer.paused=true;release();say('你暂停了。我没暂停站着。')}
 breakSample();if(cameraOn()&&!testing)window.DeskCamera?.interrupt?.();
 save('active',timer);render()
}
function finish(early=false){
 if(!timer)return;if(cinema.open)exitCinema();
 const s=timer,spent=Math.max(0,s.total-remaining()),obs=gradeStudy(s,spent);
 timer=null;release();camStop();clearTimeout(questionTO);pendingQuestion=null;
 if(modal.open)close();
 if(s.break||!spent){
  save('active',null);if(!early)chime(true);say(s.break?'歇好了？换你盯着书了。':'还没开始就结束了。厉害。');render();return
 }
 used=load('history',[]);
 const existing=used.find(r=>r.id===s.id);
 const rec=existing||{id:s.id,at:early?Date.now():s.end,seconds:spent,goal:s.goal,complete:!early,done:null,film:obs?.film||null,observation:obs,asked:s.asked||0,admitted:s.admitted||0,defended:s.defended||0};
 const repaired=existing&&obs&&!existing.observation;
 if(repaired){rec.observation=obs;rec.film=obs.film;save('history',used)}
 if(!existing){
  if(rec.complete&&rec.seconds>=60){save('ticket',1);rec.ticket=true}
  used.unshift(rec);used=used.slice(0,500);save('history',used);if(!early)pulse('finish');
  if(!early&&!rec.film)chime(true)
 }
 review=rec.id;save('review',review);save('active',null);
 say(rec.film==='flowers'?'花给你。收好，别夹书里。':rec.film==='goodbye'?'我先走两步。你可以叫住我。':'你刚才写的，我都没看懂。');
 render();showReview(rec);
 if(rec.film&&(!existing||repaired)){queuedFilm=rec;playQueued()}
}
function reviewEnd(){save('review',null);review=null;queuedFilm=null}
function shortTime(sec){return Math.floor(sec/60)+':'+pad(sec%60)}
function reportCard(rec){
 const o=rec.observation;
 if(!o)return note('这轮只有计时记录。开启 AI 陪学后，猫会根据整轮动作自动选结局。');
 const unknown=rec.seconds-o.valid, steady=Math.max(0,o.valid-o.overlap);
 const pct=s=>(100*Math.max(0,Math.min(s,rec.seconds))/rec.seconds).toFixed(3)+'%';
 const why=rec.film?rec.film==='flowers'?
   (o.overlap?'持续变化不到有效观察的三分之一，猫把花给了你。':'没看到持续离开或多项动作一起变化。猫把花给了你。'):
   (o.away>=o.pair?'离开画面的时间较长。':'有多项动作同时持续变化。')+'这类时段合计至少占有效观察的三分之一。':
   ({short:'有效观察不足 30 秒。',coverage:'有效观察不足本轮用时的 60%。',direction:'看清眼睛或头部的时间太少。'}[o.reason]||'有效观察不足。')+'这轮只记时长，猫不判。';
 return '<section class="judgeReport"><div class="judgeTop"><strong>本机 AI 查岗</strong><span>有效观察 '+shortTime(o.valid)+' · '+o.coverage+'%</span></div>'+
  '<div class="judgeBar" aria-hidden="true"><i style="width:'+pct(steady)+'"></i><b style="width:'+pct(o.overlap)+'"></b></div>'+
  '<div class="judgeKey"><span>平稳 '+shortTime(steady)+'</span><span>持续变化 '+shortTime(o.overlap)+'</span><span>未计入 '+shortTime(Math.max(0,unknown))+'</span></div>'+
  '<p>'+why+'</p><details><summary>猫是怎么算的？</summary>'+
  '<div class="cueList"><span>双眼横移 <b>'+shortTime(o.eye)+'</b></span><span>转头 <b>'+shortTime(o.turn)+'</b></span><span>肩线偏移 <b>'+shortTime(o.lean)+'</b></span><span>手机入镜 <b>'+shortTime(o.phone)+'</b></span><span>多项持续 <b>'+shortTime(o.pair)+'</b></span><span>持续离开 <b>'+shortTime(o.away)+'</b></span></div>'+
  '<p>每项单独计时，可能重叠。'+ruleCopy+'时长按秒取整，结局用原始时长计算。</p></details></section>'
}
function showReview(rec){
 lastRound=rec;
 const film=rec.film;
 const pic=film==='flowers'||rec.done===true?8:film==='goodbye'||rec.done===false?4:7;
 const msg=rec.disputed?'这轮我看走眼了。':pic===8?'花是给你的。别看我，快接。':pic===4?'我把没写完的打包到明天。':rec.observation?'没看清。这次算我眨眼。':'我陪你坐满了这段时间。';
 const link=film?'<div class="reviewLinks">'+btn('replay',icon('play')+'重看结局','textbtn')+
  btn('dispute',rec.disputed?'撤回纠错':'猫看走眼了','textbtn')+'</div>':'';
 show(rec.film?'猫的自习报告':rec.complete?'时间到，猫还站着。':'这一轮先到这里',
  '<div class="resultPic">'+frame(pic,'')+'<span><strong>'+msg+'</strong>本轮计时 '+formatLength(rec.seconds)+
  (rec.goal?'<span class="reviewGoal">'+esc(rec.goal)+'</span>':'')+'</span></div>'+
  (rec.ticket&&load('ticket',0)?'<button class="gotTicket" data-act="recess">免抓券 × 1　去挑战猫老师</button>':'')+reportCard(rec)+link+(rec.disputed?note('已在本机标记误判，这轮只计时长。'):'')+
  (rec.asked?note('猫查岗 '+rec.asked+' 次。你的回答不影响结局。'):'')+
  '<details class="reviewVote"><summary>这只猫有帮到你吗？</summary><div class="rate">'+btn('like','有，想再来',rec.vote==='like'?'picked':'')+btn('dislike','没什么用',rec.vote==='dislike'?'picked':'')+'</div></details>'+
  '<div class="row">'+btn('card','保存打卡图')+btn('rest','休息 5 分钟','lightbtn')+'</div>'+btn('again','准备下一轮','textbtn full'))
}
function response(action){
 const rec=used.find(r=>r.id===lastRound?.id);if(!rec)return;
 if(action==='dispute'&&rec.film){rec.disputed=!rec.disputed}
 else if(['like','dislike'].includes(action)){if(!rec.vote)pulse(action);rec.vote=action}
 save('history',used);showReview(rec);
 if(action!=='dispute')$('.reviewVote').open=true
}
function history(){let html=used.length?'<p class="sub">只保留此浏览器最近 500 轮记录。点一条记录生成打卡图。</p>':'<p>还没有自习记录。</p><p class="sub">完成第一轮后，这里会记下你学了多久、做了什么。只有这台设备的浏览器看得到。</p>';for(const r of used.slice(0,100)){const d=new Date(r.at);html+=`<button style="width:100%;white-space:normal;text-align:left" class="listitem" data-log="${esc(r.id)}"><span>${esc(r.goal||'自由专注')}<small>${localDay(d)} · ${pad(d.getHours())}:${pad(d.getMinutes())} ${r.disputed?' · 已标记误判':r.film==='flowers'?' · 猫来送花':r.film==='goodbye'?' · 猫扛包袱':r.done===true?' · 已完成目标':r.done===false?' · 待继续':r.complete?' · 已计满':' · 提前结束'}</small></span><strong>${formatLength(r.seconds)}</strong></button>`}
show('自习记录',html+(used.length?btn('clear','清空自习记录','textbtn full'):btn('close','回到书桌','lightbtn full')))}
function tick(){if(!timer||timer.paused)return;let left=remaining();if(left===0){
 // Leave the first tick to the tab carrying the live observations.
 if(timer.assisted&&watch?.id!==timer.id&&Date.now()-timer.end<1800)return;
 finish();return
}clock(left);progress()}
setInterval(tick,350);document.addEventListener('visibilitychange',()=>{breakSample();if(!document.hidden){tick();keep();rounds();playQueued()}});
window.addEventListener('storage',e=>{
 if(e.key==='jd.history'){used=load('history',[]);rounds()}
 if(e.key!=='jd.active')return;
 const old=timer;
 timer=load('active',null);
 if(!timer||timer.id!==old?.id){
  // An older open tab can still finish the shared timer first. Reconcile its
  // existing record instead of making a second one or losing the camera result.
  let rec=null;
  if(!timer&&old?.assisted&&!old.paused&&watch?.id===old.id&&old.end<=Date.now()+500){
   used=load('history',[]);rec=used.find(r=>r.id===old.id&&r.complete);
   if(rec&&!rec.observation){
    rec.observation=gradeStudy(old,rec.seconds);rec.film=rec.observation?.film||null;save('history',used)
   }
  }
  watch=null;camStop();release();
  if(rec&&!document.hidden){
   if(cinema.open)exitCinema();
   review=rec.id;save('review',review);showReview(rec);
   if(rec.film){queuedFilm=rec;playQueued()}
  }
 }else if(old?.paused!==timer.paused){
  breakSample();if(cameraOn()&&!testing)window.DeskCamera?.interrupt?.()
 }
 render()
});
const playLink='https://mars-1010.github.io/judeng-study/?play=1&src=share';
const imgs=['门缝里探出一张巨大的猫脸','戴螺旋桨帽和墨镜的猫在草地上举起双手','猫用两只爪子握着发亮的手机','眼泪汪汪的猫拎来一个红白条纹袋，鱼尾巴露在外面','猫把没写完的本子装进红白格包袱，扛在肩上','螺旋桨帽猫在草地上敬礼','猫穿着兽皮衣，郑重地捧来一杯水','猫趴在课桌上，打开一本画满鱼的笔记','帽子猫红着脸，递来一捧红玫瑰'];
const frame=(i,st)=>`<div class="shot s${i}" role="img" aria-label="${imgs[i]}"><i></i><span>${st}</span></div>`;
const fine='娱乐互动 · 只能提示动作，不能判断真假';
const both=(a,b)=>`<div class="row duo">${a}${b}</div>`;
const note=t=>`<p class="sub">${t}</p>`;
const link=(url,t)=>`<a href="${url}" rel="noopener noreferrer" target="_blank">${t} ↗</a>`;
// A separate top-layer dialog keeps the in-progress review, patrol or study timer intact.
const cinema=$('#cinema'), filmBody=$('#filmBody'), filmHeading=$('#filmHeading');
const reels={
 flowers:{title:'花是给你的',label:'本轮较平稳',time:8,still:8,desc:'猫踩过草地，躬身递出玫瑰。你接过花，它红着脸举起了爪子。'},
 goodbye:{title:'明天接着写',label:'持续变化较多',time:9,still:4,desc:'猫低下头，扛起格子包袱。它走了几步，回头喵了一声，才慢慢走远。'}
};
let projection=null;
function unloadFilm(){
 const p=projection;if(!p)return;
 projection=null;clearTimeout(p.wait);
 p.video.pause();p.video.removeAttribute('src');p.video.load();
}
function exitCinema(){
 unloadFilm();if(cinema.open)cinema.close();filmBody.replaceChildren();
}
function screenPage(title,markup,player){
 cinema.classList.toggle('showing',player);filmHeading.textContent=title;
 filmBody.innerHTML=markup;
 if(!cinema.open)cinema.showModal();
 cinema.scrollTop=0;
}
function filmMenu(){
 breakSample();unloadFilm();
 const cards=Object.entries(reels).map(([key,r])=>
  '<button class="reel" data-film="'+key+'">'+frame(r.still,r.time+' 秒')+
  '<span class="reelName">'+icon('play')+r.title+'</span><span class="reelLabel">'+r.label+'</span></button>').join('');
 screenPage('结局放映室','<p class="filmLead">开启 AI 陪学，到点猫会自己选结局。这里可以提前看。</p>'+
  '<div class="reels">'+cards+'</div><p class="filmHint">仅预览，不计入自习记录。'+(timer?'计时状态保持不变。':'')+'</p>'+
  btn('filmExit',modal.open&&review?'返回复盘':timer?'回到计时':'回到书桌','textbtn filmExit'),false);
 $('#filmBody .reel').focus({preventScroll:true});
}
function projectFilm(key,preview=false){
 const r=reels[key];if(!r)return;unloadFilm();
 const backText=preview?'返回选片':'返回复盘';
 screenPage(r.title,
  '<div class="screenStage"><video id="endingFilm" playsinline webkit-playsinline x5-playsinline="true" preload="none" disablepictureinpicture aria-label="'+r.desc+'"></video>'+
  '<div class="filmStatus" role="status">正在放映…</div><div class="filmFailure" hidden>'+frame(r.still,'')+'<p>'+r.desc+'</p></div></div>'+
  '<div class="filmTrack" aria-hidden="true"><i></i></div>'+
  '<div class="filmStrip"><span class="filmMeta"><span id="filmKind">'+(preview?'预览':'AI 陪学 · 本轮结局')+'</span><span id="filmTime">0:00 / 0:0'+r.time+'</span></span>'+
  '<button type="button" data-act="filmSound" class="filmSound"></button></div>'+
  '<div class="filmActions">'+btn('filmToggle','暂停')+btn('filmBack','跳过，'+backText,'lightbtn')+'</div>',true);
 const v=$('#endingFilm'),state=$('.filmStatus'),action=$('[data-act="filmToggle"]'),back=$('[data-act="filmBack"]'),soundButton=$('[data-act="filmSound"]');
 const p=projection={key,preview,video:v,wait:0,phase:'loading',attempt:0};
 const live=()=>projection===p&&cinema.open;
 function labelSound(){soundButton.textContent=v.muted?'开启声音':'静音';soundButton.setAttribute('aria-pressed',String(!v.muted));soundButton.title='与站内提示音同步'}
 function status(copy){state.hidden=!copy;state.textContent=copy}
 function update(){
  const time=Number.isFinite(v.currentTime)?v.currentTime:0;
  const total=Number.isFinite(v.duration)&&v.duration>0?v.duration:r.time;
  $('.filmTrack i').style.width=(p.phase==='ended'?100:Math.min(100,time/total*100))+'%';
  $('#filmTime').textContent='0:'+pad(p.phase==='ended'?r.time:Math.min(r.time,Math.floor(time)))+' / 0:'+pad(r.time)
 }
 function unavailable(){
  if(!live()||p.phase==='failed')return;
  p.phase='failed';clearTimeout(p.wait);p.attempt++;v.pause();v.hidden=true;v.removeAttribute('src');v.load();
  $('.filmFailure').hidden=false;status('影片暂时无法播放');action.textContent='重新加载';back.textContent=backText;soundButton.hidden=true;
 }
 function loading(){clearTimeout(p.wait);p.wait=setTimeout(unavailable,30000)}
 function waitingForClick(){
  if(!live()||p.phase==='failed')return;clearTimeout(p.wait);p.phase='paused';action.textContent='播放';status('点下方播放，或直接'+backText)
 }
 async function play(){
  if(!live())return;
  if(p.phase==='failed'){projectFilm(key,preview);return}
  if(p.phase==='ended'){v.currentTime=0;update()}
  const attempt=++p.attempt;p.phase='loading';status('正在放映…');action.textContent='暂停';back.textContent='跳过，'+backText;loading();
  try{await v.play()}
  catch(error){
   if(!live()||p.attempt!==attempt)return;
   if(error?.name==='NotAllowedError'&&!v.muted){v.muted=true;labelSound();return play()}
   if(error?.name==='NotAllowedError'||error?.name==='AbortError')waitingForClick();else unavailable()
  }
 }
 function pause(){
  if(!live()||['failed','ended'].includes(p.phase))return;
  p.attempt++;clearTimeout(p.wait);v.pause();p.phase='paused';action.textContent='继续播放';status('已暂停')
 }
 p.toggle=()=>['loading','playing'].includes(p.phase)?pause():play();
 p.back=()=>preview?filmMenu():exitCinema();
 p.sound=()=>{v.muted=!v.muted;save('silent',v.muted);labelSound();if(p.phase==='paused')play()};
 p.pause=pause;
 v.addEventListener('playing',()=>{if(!live()||p.phase==='failed')return;clearTimeout(p.wait);p.phase='playing';status('');action.textContent='暂停'});
 v.addEventListener('waiting',()=>{if(live()&&p.phase==='playing'){status('缓冲中…');loading()}});
 v.addEventListener('timeupdate',()=>{if(live())update()});
 v.addEventListener('pause',()=>{if(live()&&p.phase==='playing'&&!v.ended)pause()});
 v.addEventListener('ended',()=>{if(!live()||p.phase==='failed')return;clearTimeout(p.wait);p.phase='ended';update();action.textContent='重播';back.textContent=backText;status('')});
 v.addEventListener('error',unavailable);
 v.addEventListener('click',p.toggle);
 v.playsInline=true;v.muted=!!load('silent',false);v.defaultMuted=v.muted;labelSound();
 v.src='./'+key+'.mp4';play();
 action.focus({preventScroll:true});
}
cinema.addEventListener('click',e=>{
 const b=e.target.closest('[data-film]');if(b){projectFilm(b.dataset.film,true);return}
 if(e.target===cinema){const r=cinema.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)exitCinema()}
});
cinema.addEventListener('close',()=>{if(!cinema.open){unloadFilm();filmBody.replaceChildren()}});
cinema.addEventListener('cancel',e=>{e.preventDefault();exitCinema()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&projection?.phase==='playing')projection.pause()});
window.addEventListener('pagehide',()=>{if(cinema.open)exitCinema()});

function thump(){
 if(load('silent',false))return;
 const ctx=audio();if(!ctx)return;
 [0,.16,.45].forEach((delay,i)=>{
 const o=ctx.createOscillator(),g=ctx.createGain(),at=ctx.currentTime+delay;
 o.type='triangle';o.frequency.setValueAtTime(238-i*9,at);o.frequency.exponentialRampToValueAtTime(81,at+.065);
 g.gain.setValueAtTime(.001,at);g.gain.exponentialRampToValueAtTime(.24,at+.006);g.gain.exponentialRampToValueAtTime(.001,at+.118);
 o.connect(g).connect(ctx.destination);o.start(at);o.stop(at+.125)
 })
}
function theatre(i,tag,line,desc,choices,extra=''){
 show('摸鱼测谎局',`<section class="story">${frame(i,tag)}<h3>${line}</h3>${note(desc)}${choices}${extra}</section>`)
}
function patrol(sound=true){
 if(sound)thump();
 theatre(0,'咚　咚　咚','开门。你说你在学习？','门外那位自称是人类监考员。它已经站了三个小时，一次都没眨眼。',both(btn('audit','先查它的证件'),btn('duel',cameraOn()?'查看查岗状态':'跟它对视 15 秒','lightbtn')),
 `<div class="minilinks">${btn('demo','看看它怎么查岗','textbtn')}${btn('papers','研究依据','textbtn')}${btn('origins','看原梗 ↗','textbtn')}</div><small>${fine}</small>`)
}
let ending=null;
function audit(){
 theatre(1,'证件照　/　生活照','“人类。男。已绝育。”','它举起双手证明自己没有摸鱼。这时，从它的书包里响起了短视频的声音。',both(btn('pocket','搜它书包','lightbtn'),btn('pass','信它一次')),(cameraOn()?'<small>剧情不使用镜头 · 自习查岗仍在运行</small>':'<small>剧情模式 · 不开镜头</small>'))
}
function pocket(){
 theatre(2,'现场抓获　/　凌晨 02:05','“手机自己跳上来的。”','它又说是在看网课。课程名叫《一条鱼的一生》，进度条只有 8 秒。',both(btn('fish','那你学会啥了','lightbtn'),btn('accomplice','发我看看')),(cameraOn()?'<small>剧情不使用镜头 · 自习查岗仍在运行</small>':'<small>剧情模式 · 不开镜头</small>'))
}
const results={
 fish:[3,'监考员试图用鱼私了','“知识没进脑子，鱼进袋子了。”','它把鱼塞给你，小声问能不能把刚才那段删了。'],
 accomplice:[2,'你俩看了 47 遍鱼','“给你留了个座，一起蹲着看。”','恭喜，监考员已变成你的同案嫌疑猫。'],
 pass:[1,'监考员被你放跑了','“那我先去操场监考了。”','你才翻了一页，它已经靠头上的螺旋桨飞出校门了。'],
 caught:[3,'猫撤回了一次查岗','“我以为你摸鱼，原来是我多鱼。”','猫已把赔礼放在门口。请尽快签收，鱼还没完全放弃。'],
 admit:[1,'猫给你打了个掩护','“放心。我刚才也没在监考。”','它默默把手机塞回书包，转过身去数了三秒。'],
 quiet:[0,'这回是猫先心虚了','“你别这样看我。我只是个实习生。”','这一局，猫没攒够提问的理由。']
};
function verdict(key,detail=''){
 ending=key;const [i,title,quote,explain]=results[key];
 theatre(i,'本局结案　/　'+(i===3?'庭外和解':i===2?'同案处理':'当场释放'),title,quote+'<br>'+esc(detail||explain),
 both(btn('meme','存张表情包'),btn('study',timer?'回到计时':'去学 '+minutes+' 分钟','lightbtn')),
 `<div class="minilinks">${btn('patrol','再审一次','textbtn')}${btn('gift','拆开鱼袋','textbtn')}${btn('playInvite','拉朋友来审猫','textbtn')}</div><small>${fine}</small>`)
}
function playInvite(){show('门外那只猫找你',note('“你让它查一下，它说你肯定比我能装。”')+`<input type="text" id="link" aria-label="剧情分享地址" readonly value="${playLink}">`+both(btn('patrol','回到门口'),btn('copy','复制挑战链接','lightbtn'))+`<p id="shareNotice" class="sub"></p>`)}
async function meme(){
 const [i,title,quote]=results[ending];const im=new Image();im.src='./reactions.webp';
 show('查岗表情包','<img id="cardPic" alt="本局猫咪表情包">'+note('长按可保存。图片只用猫的插画和剧情台词，扫码就能开一局。')+both(btn('patrol','再来一局'),btn('savememe','下载图片','lightbtn')));
 const pic=$('#cardPic');
 try{await im.decode();const c=document.createElement('canvas');c.width=900;c.height=1200;
 const g=c.getContext('2d'),w=im.naturalWidth/2,h=im.naturalHeight/2;g.fillStyle='#10152e';g.fillRect(0,0,900,1200);
 g.drawImage(im,i%2*w+3,Math.floor(i/2)*h+3,w-6,h-6,0,0,900,900);
 const grad=g.createLinearGradient(0,620,0,905);grad.addColorStop(0,'#10152e00');grad.addColorStop(1,'#10152e');g.fillStyle=grad;g.fillRect(0,620,900,290);
 g.fillStyle='#fff3d8';g.font='900 70px sans-serif';g.fillText(title,42,855,815);g.fillStyle='#ffca6b';g.font='bold 40px sans-serif';
 g.fillText(quote,46,955,562);g.fillStyle='#e4e6fa';g.font='bold 33px sans-serif';g.fillText('橘灯自习室  /  摸鱼测谎局',45,1060);g.font='26px sans-serif';g.fillStyle='#bcc5e4';g.fillText('娱乐互动 · 不判断真假',45,1124);
 const q=["111111100000010101110001101111111", "100000100011011111100111101000001", "101110100100010111001001001011101", "101110100110011010111010001011101", "101110100110011001001011001011101", "100000101011110110010100001000001", "111111101010101010101010101111111", "000000000101101111010101100000000", "100101101111011010001110110100000", "011010010010010011101010011100011", "101101101101111011110000001110101", "110001000000010010111111011011010", "111010100101001111011110111001010", "111100000010101101011100111010011", "101101110101110111000011111110010", "010100000001100011100101001001010", "010000101111100101011100001010010", "101010010000001001000011110101010", "101100101001000000100000100000111", "011100001011101001011100010100010", "010101101101001110001111000100010", "001110011101110101001110111000111", "111001111001101011110000000001101", "010100010011001110001111101001010", "100111111011100011101111111111000", "000000001111001001011100100011001", "111111100100001001100010101011110", "100000101100010101101110100010010", "101110100110000101000100111111001", "101110101000000011100101001010000", "101110100111010011001010100011001", "100000100111001011011110111000000", "111111101101111010000111111010010"];let sc=Math.floor(242/(q.length+8)),side=(q.length+8)*sc;g.fillStyle='#fff';g.fillRect(630,906,side,side);g.fillStyle='#090e24';q.forEach((row,y)=>Array.from(row).forEach((v,x)=>{if(v==='1')g.fillRect(630+(x+4)*sc,906+(y+4)*sc,sc,sc)}));pic.src=c.toDataURL('image/png')
 }catch{pic.alt='表情包没有加载成功，请重试。'}
}
function papers(){
 show('猫的参考文献',`<article class="papers"><p><strong>它能看见动作，猜不透你的心。</strong><br>“测谎”是剧情设定。${link('https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0040259','Wiseman 等，2012')} 的三项研究没有发现靠眼睛向哪边看就能识别说谎的证据。</p>
 <h3>眼睛在读，脑子可能在放假</h3>
 <p>${link('https://pubmed.ncbi.nlm.nih.gov/20679524/','Reichle 等，2010')} 观察了走神时仍在阅读的眼动。${link('https://pubmed.ncbi.nlm.nih.gov/36627435/','Hutt 等，2024')} 用经过校准的摄像头眼动数据研究线上阅读中的走神。这里仅粗略比较双眼虹膜相对眼角的横向变化，看不到你在读哪个字。</p>
 <h3>转头和坐姿只是线索</h3>
 <p>${link('https://link.springer.com/article/10.1007/s10648-019-09514-z','Goldberg 等')} 研究了课堂中的头部朝向与视线。${link('https://link.springer.com/article/10.1186/s13640-017-0228-8','Zaletelj 与 Košir，2017')} 用深度相机分析面部和身体特征。课堂观察评分有局限，换个场景也可能失准。</p>
 <h3>这只猫具体怎么算</h3>
 <p>浏览器本地用 MediaPipe 定位脸、虹膜和双肩，用 EfficientDet 检测人和手机。约每 1.6 秒看一次，分别取 5 个稳定样本作基线。眼镜反光、暗光、多人和镜头角度都可能影响结果。</p>
 <p>自习中，双眼横移约 12 秒、转头约 15 秒、肩线倾斜或侧移约 30 秒、手机出现约 15 秒，或离开画面约 20 秒，才可能收到提醒。单纯低头写字不算侧转。提醒时的回答不会影响结局。</p>
 <h3>到点送花，还是扛包袱？</h3>
 <p>本机模型识别动作，再按整轮时长决定结局。${ruleCopy}</p>
 <p>有效观察至少 30 秒，覆盖本轮用时的 60% 以上。单人在画面中时，至少一项校准后的动作可读才计时。其中能看清眼睛或头部的时间至少 4 秒，且达到单人有效观察的 20%。不满足就只记时长。</p>
 <p>持续变化累计占有效观察的三分之一及以上，猫扛包袱。其余情况送花。暂停、后台、放映室预览、多人和无法识别的片段都不参与计算。手机可能用来查题，镜头也可能把遮挡看成离开，你可以在复盘里标记误判。</p>
 <p>这是娱乐规则，未验证准确率。研究没有验证本站的时长门槛，也不能说明任务完成情况。</p>
 <p>15 秒对视局只看双眼横移、转头和肩线。同一项连续两次偏移，猫就会问一句。每项至少 5 次有效观测才结算。以上时间和规则是产品设定，未经准确率验证。</p>
 <p class="sub">镜头默认关闭。只在本机实时处理，不录音、不录像、不上传画面或特征点。剧情对白为原创，画面由 AI 辅助制作。</p></article>`+both(btn('patrol','返回查岗'),btn('close','回到书桌','lightbtn')))
}

const cues={
 gaze:['双眼横向偏移','眼睛已经下课了。你呢？','我在看旁边的书',7],
 head:['头转向一侧','隔壁有标准答案吗？','我在看副屏',1],
 posture:['肩线倾斜或侧移','人还在，半个身子先走了。','我在换个坐姿',1],
 phone:['画面里出现了手机','“手机自己跳上来的？”','我在用它查题',2],
 away:['画面里暂时没看到人','“人类出去打猎了？”','刚去倒了杯水',5]
};
const durations={gaze:12,head:15,posture:30,phone:15,away:20};
const channels=['gaze','head','posture'], labels=['视线','转头','肩线'];
const cameraOn=()=>!$('.monitor').hidden;
let testing=null,lastSignals={},pendingQuestion=null,questionTO=0;
function monitorHTML(){return channels.map((k,i)=>`<div><em>${labels[i]}</em><b data-cue="${k}">待测</b></div>`).join('')}
function displaySignals(s){
 lastSignals=s;for(const el of $$('[data-cue]')){
 const state=s[el.dataset.cue];el.dataset.state=state||'missing';el.textContent=state==='normal'?'平稳':state==='changed'?'偏移':s.calibration<1?'待测':'未看清'
 }
 for(const bar of $$('.scanbar>i'))bar.style.width=`${100*(s.calibration||0)}%`
}
function stopTest(){if(!testing)return;clearInterval(testing.interval);clearTimeout(testing.timeout);testing=null}
function camStop(message){
 breakSample();preparing=false;stopTest();window.DeskCamera?.stop();const mon=$('.monitor');mon.hidden=true;mon.classList.remove('challenge');$('#room').append(mon);
 document.body.classList.remove('supervised');$('#camBtn').classList.remove('on');$('#camBtn span').textContent='AI 查岗';displaySignals({calibration:0});
 if($('#aiGo').disabled||timer)render();if(message)toast(message)
}
const ruleCopy='视线横移或转头算一类，肩线偏移和手机入镜各算一类。至少两类同时持续 15 秒，或入座后连续离开画面 20 秒，才计入持续变化，从该段开始算起。单独低头、视线偏移或换坐姿不会触发离场。';
function consent(test){
 if(cameraOn())return camInfo();
 if(!test&&timer?.break){toast('休息中。下一轮再让猫来值班。');return}
 const starting=!test&&!timer;
 const inApp=/MicroMessenger|QQ\/|XiaoHongShu/i.test(navigator.userAgent);
 const appHint=inApp?'<p class="browserTip">可直接在这里试用。若无法开镜头，点右上角「…」选择在浏览器打开。</p>':'';
 const info=test?'先自然平视约 7 秒。校准后看着猫 15 秒，双眼横移、转头或肩线连续两次偏移，它就有话要问。结束自动关镜头。':'先平视镜头约 7 秒，再照常看书、写字。到点后，猫会根据整轮的视线、转头、肩线、手机入镜和离开画面的时长，自己决定送花还是扛包袱。';
 const action=starting?'开启镜头并计时':'同意并开启';
 show(test?'15 秒对视挑战':'AI 陪学',`<div class="consent">${frame(test?0:1,test?'对视局　/　15 秒':starting?'本轮　/　'+minutes+' 分钟':'自习中　/　随时可关')}
 <h3>${test?'“我就看一眼。你别心虚。”':'“花和包袱都带了。看你表现。”'}</h3>
 <p>${info}</p>${appHint}
 ${note('AI 在本机分析人脸、虹膜、双肩和手机。不开麦、不录像，画面和特征点不上传。首次需加载约 24 MB，请保持在前台。')}
 ${note(test?'动作可能看错。猫不能判断你是否说谎或走神。':'只存汇总时长和结局，到点自动关镜头。看不清就只计时，猫不能确认作业进度。')}
 ${both(starting?btn('plain','只计时'):btn('close',test?'再想想':'继续计时'),btn(test?'teststart':'camstart',action,'lightbtn'))}
 <div class="minilinks">${btn('demo','看模拟查岗','textbtn')}${btn('papers','依据与局限 ↗','textbtn')}</div></div>`)
}
function camInfo(){
 if(!cameraOn())return consent(false);
 show('本机查岗中',`<p>让眼睛和双肩入镜，自然地看向正前方。换了座位或调整屏幕，可以重新校准。</p><div class="signals">${monitorHTML()}</div><div class="scanbar"><i></i></div><p id="observeTime">${liveProgress()}</p>`+note('有足够有效观察时，到点自动揭晓结局。视线、转头和肩线分别校准，动作变化不能证明你在摸鱼。')+both(btn('recal','重新校准'),btn('turnoff','关闭镜头','lightbtn'))+`<div class="minilinks">${btn('papers','看判定规则','textbtn')}${btn('close','回到书桌','textbtn')}</div>`);displaySignals(lastSignals)
}
function errorView(msg){show('这次没看清',`<p>${esc(msg)}</p>`+note('镜头已关闭。可以调整灯光后再试，或直接去查猫的证件。')+both(btn('duel','重新试试'),btn('audit','先审猫','lightbtn')))}
function browserRoute(){
 const addr=tryMinute?'https://mars-1010.github.io/judeng-study/?trial=1':'https://mars-1010.github.io/judeng-study/';
 return '<div class="browserRoute"><input type="text" aria-label="自习室网址" readonly id="outsideAddress" value="'+addr+'">'+btn('outsideCopy','复制网址','secondary')+'</div><span class="copyStatus" role="status" id="outsideStatus"></span>';
}
async function outsideCopy(){
 const el=$('#outsideAddress'),status=$('#outsideStatus');if(!el||!status)return;
 try{await navigator.clipboard.writeText(el.value);status.textContent='已复制，粘贴到系统浏览器就能打开。'}
 catch{el.focus();el.select();el.setSelectionRange(0,el.value.length);status.textContent='长按选中的网址，点复制。'}
}
function failCam(msg){
 const t=!!testing,first=preparing&&!timer;camStop();
 if(t)errorView(msg);
 else if(first)show('镜头没能开启','<p>'+esc(msg)+'</p>'+note('计时还没开始。请检查浏览器的摄像头权限。微信里可点右上角「…」用浏览器打开，也可以复制网址。')+browserRoute()+both(btn('plain','只计时'),btn('autostudy','重新试试','lightbtn')));
 else toast(msg)
}
function startTest(){
 testing={start:0,stats:Object.fromEntries(channels.map(k=>[k,{n:0,streak:0,max:0}])),interval:0,timeout:0};
 show('15 秒对视挑战',`<section class="liveTest"><div class="match">${frame(0,'监考员')}<div id="mycam"></div></div>
 <div id="duelTime">准备中</div><p id="matchStatus">请保持自然坐姿，平视前方。</p>
 <div class="signals">${monitorHTML()}</div><div class="scanbar"><i></i></div>
 ${note('双眼横移、转头、肩线变化只作互动提示。结束自动关镜头，不存画面。')}${btn('abortTest','退出并关闭镜头','secondary full')}</section>`);
 const m=$('.monitor');m.classList.add('challenge');$('#mycam').append(m);
 testing.interval=setInterval(()=>{const t=testing;if(!t?.start)return;const left=t.start+15000-performance.now();if(left<=0){endTest();return}$('#duelTime').textContent=Math.ceil(left/1000)+' 秒'},160)
}
function testSample(s){
 displaySignals(s);const t=testing;if(!t)return;
 if(!t.start){
 if(s.calibration<1||!channels.some(k=>s[k]==='normal')){$('#duelTime').textContent='校准 '+Math.round(100*s.calibration)+'%';return}
 t.start=performance.now();$('#matchStatus').textContent='开始。它在等你先移开眼睛。';chime()
 }
 for(const k of channels){
 const item=t.stats[k];if(s[k]==='normal'||s[k]==='changed')item.n++;
 item.streak=s[k]==='changed'?item.streak+1:0;item.max=Math.max(item.max,item.streak)
 }
}
function endTest(){
 if(!testing)return;const stats=testing.stats;
 const good=channels.filter(k=>stats[k].n>=5),hit=good.find(k=>stats[k].max>=2);
 camStop();chime(true);
 if(!good.length)return errorView('有效观测不足。试试换个角度，让眼睛和双肩都入镜。');
 const detail=channels.map((k,i)=>labels[i]+(good.includes(k)?stats[k].max>=2?'有偏移':'平稳':'未看清')).join(' · ');
 if(hit){question(hit,'duel',detail);return}
 verdict('quiet',detail+'。没发现持续变化，猫先移开了视线。')
}
function question(key,mode='demo',detail=''){
 const [reason,line,defense,i]=cues[key];pendingQuestion={key,mode};
 const sample=mode==='demo',t=mode==='duel',title=sample?(cameraOn()?'模拟查岗　/　与当前画面无关':'模拟查岗　/　没有开镜头'):t?'对视结束　/　镜头已关闭':'自习查岗　/　计时继续';
 const context=t?`${reason}，连续出现至少两次。<br>${esc(detail)}`:`${sample?'假设猫看到':''}${reason}，持续约 ${durations[key]} 秒。`;
 theatre(i,title,line,context,both(btn('deny',defense,'lightbtn'),btn('admit','好吧，摸了一下')),
 `<div class="minilinks">${sample?btn('nextdemo','换一种情况','textbtn'):''}${btn('papers','为什么这样问？','textbtn')}${btn('close','先不理它','textbtn')}</div><small>${fine}</small>`);
 if(mode==='study'){if(timer){timer.asked=(timer.asked||0)+1;save('active',timer)}clearTimeout(questionTO);const prev=pendingQuestion;questionTO=setTimeout(()=>{if(pendingQuestion===prev&&modal.open&&panel.querySelector('[data-act="deny"]'))close()},18000)}
}
function answer(admit){
 const q=pendingQuestion;pendingQuestion=null;clearTimeout(questionTO);
 if(q?.key==='away'&&!admit&&q.mode==='demo')return water();
 if(q?.mode==='study'&&timer){
 if(admit)timer.admitted=(timer.admitted||0)+1;else timer.defended=(timer.defended||0)+1;
 save('active',timer);close();say(admit?'好。我转过去，你继续。':'对不起。是我多鱼了。');return
 }
 verdict(admit?'admit':'caught',q?.mode==='demo'?'刚才是模拟查岗，结果与真实画面无关。':'')
}
function checkIn(key){
 if(!timer||timer.break||timer.paused||testing||document.hidden||!remaining())return;
 if(key==='back'){say('打猎回来了？就一杯水？');return}
 if(!cues[key])return;
 say(cues[key][1]);if(modal.open||cinema.open)return;chime();question(key,'study')
}
async function camStart(test=false){
 if(cameraOn()||(!test&&timer?.break))return;const mon=$('.monitor');
 const startClock=!test&&!timer;if(startClock){preparing=true;render()}
 if(test)startTest();else {close();document.body.classList.add('supervised')}
 mon.hidden=false;$('#camBtn').classList.add('on');$('#camBtn span').textContent='查岗中';$('#camState').textContent='准备开启';displaySignals({calibration:0});
 try{
 await window.DeskCamera.start({video:$('#feed'),onStatus:t=>{
 $('#camState').textContent=t;if(testing&&!testing.start&&$('#matchStatus'))$('#matchStatus').textContent=t
 },onEnd:failCam,onEvent:type=>{if(!test)checkIn(type)},onSignal:s=>test?testSample(s):observeStudy(s)});
 if(!cameraOn())return;
 pulse('camera');
 if(!test){
  preparing=false;
  if(startClock&&!timer){begin(false)}
  else if(timer&&!timer.break){watchStudy();render()}
 }
 if(test&&testing)testing.timeout=setTimeout(()=>{if(testing&&!testing.start)failCam('没能完成校准。请让一个人正对镜头，并确认浏览器支持本机模型。')},32000);
 else say('平视几秒。花还是包袱，到点见。')
 }catch(e){if(e.name!=='AbortError')failCam(e.message||'暂时无法打开摄像头')}
}
document.addEventListener('visibilitychange',()=>{if(testing&&document.hidden)failCam('你切出了页面，本局已取消。')});
modal.addEventListener('close',()=>{if(!modal.open&&testing)camStop()});

function invite(){show('邀请同桌',`<p>“来陪我学一轮。猫都站半天了。”</p><p class="sub">把自习室分享给朋友。每人独立计时，彼此看不到镜头或学习记录。</p><input type="text" id="link" aria-label="分享地址" readonly value="${shareURL}"><div class="row">${btn('copy','复制链接','lightbtn')}${navigator.share?btn('native','系统分享'):''}</div><p id="shareNotice" class="sub"></p>`)}
async function copy(){try{await navigator.clipboard.writeText($('#link').value);$('#shareNotice').textContent='链接已复制，去发给同桌吧。';pulse('invite')}catch{$('#link').select();$('#shareNotice').textContent='链接已选中，请手动复制。'}}
async function card(rec){lastRound=rec;show('自习打卡',`<img id="cardPic" alt="本轮自习打卡图">${rec.goal?'<label class="check"><input type="checkbox" id="include">在图片上显示本轮目标</label>':''}<p class="sub">长按图片可保存。二维码只包含自习室链接。</p><div class="row">${btn('close','关闭')}${btn('savecard','下载打卡图','lightbtn')}</div>`);
const pic=$('#cardPic'),input=$('#include');async function draw(){const c=document.createElement('canvas');c.width=900;c.height=1200;const g=c.getContext('2d');g.fillStyle='#0c1029';g.fillRect(0,0,900,1200);const scene=$('#scene');try{await scene.decode();const w=scene.naturalHeight*900/755;g.drawImage(scene,scene.naturalWidth-w,0,w,scene.naturalHeight,0,0,900,755)}catch{}g.fillStyle='#fff5dc';g.font='bold 43px sans-serif';g.fillText('橘灯自习室',54,840);g.fillStyle='#ffca69';g.font='bold 60px sans-serif';g.fillText('专注了 '+formatLength(rec.seconds),50,938,585);g.font='34px sans-serif';g.fillStyle='#edeaf9';const words=input?.checked?rec.goal:'我坐着学，猫站着陪。';g.fillText(Array.from(words).slice(0,15).join('')+(Array.from(words).length>15?'…':''),54,1020,568);g.fillStyle='#c1c5d8';g.font='29px monospace';g.fillText(localDay(new Date(rec.at)),54,1114);const q=window.jdCode;if(q){let sc=Math.floor(220/(q.length+8)),side=(q.length+8)*sc;g.fillStyle='#fff';g.fillRect(657,875,side,side);g.fillStyle='#070d22';q.forEach((row,i)=>Array.from(row).forEach((x,j)=>{if(x==='1')g.fillRect(657+(j+4)*sc,875+(i+4)*sc,sc,sc)}));g.fillStyle='#eee3d2';g.font='24px sans-serif';g.fillText('扫码来坐坐',692,1115)}pic.src=c.toDataURL('image/png')}
if(input)input.onchange=draw;draw()}
function about(){show('关于橘灯',`<p>点「AI 陪学」，同意开镜头后到点自动放映。镜头默认关闭，也可以只计时。「摸鱼测谎局」能玩剧情或挑战对视。猫不会测谎，也不能核实作业进度。</p><p class="sub">偷玩挑战不开镜头，个人纪录和免抓券保存在本机。挑战链接仅包含偷玩时长和是否被抓。计时、目标、查岗汇总时长、回应次数、结局和纠错标记只存在此浏览器。镜头由本机模型识别，不传画面。猫的对话是预写的，不会读取你的聊天。</p><p class="sub">此版本没有站内用量统计。自习记录、镜头判定和声音设置与其他网址不互通。托管服务可能保留连接日志。</p><div class="minilinks">${btn('papers','参考文献与规则','textbtn')}${btn('origins','看原梗 ↗','textbtn')}</div><div class="row">${btn('close','知道了','lightbtn')}</div>`)}
function adjust(){show('自定义时长',`<form id="dur"><label for="mins">专注时长（1 到 99 分钟）</label><input style="margin-top:12px" id="mins" type="number" min="1" max="99" inputmode="numeric" step="1" required value="${minutes}"><button type="submit" class="lightbtn full">确定</button></form>`);$('#mins').select();$('#dur').onsubmit=e=>{e.preventDefault();choose(Number($('#mins').value));close()}}
function full(){if(document.fullscreenElement)document.exitFullscreen();else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>toast('此浏览器暂不支持全屏'));else toast('请通过浏览器菜单进入全屏')}
const actions={go,recess:()=>{if(!timer&&!cameraOn()&&!preparing){reviewEnd();close();window.recessRoom?.open()}},outsideCopy,autostudy:()=>consent(false),plain:()=>{close();if(!timer&&!preparing)begin(false)},close,history,invite,full,adjust,copy,about,sound:sounds,cam:camInfo,camstart:camStart,camstop:()=>camStop('摄像头已关闭'),cat:()=>{say(lines[catIndex++%lines.length])},
end:()=>{if(timer?.break){finish(true);return}show('提前结束？',`<p>已专注 ${formatLength(Math.max(0,timer.total-remaining()))}。结束后会保留实际用时。</p><div class="row">${btn('close','回到计时')}${btn('confirmEnd','结束本轮','lightbtn')}</div>`)},
confirmEnd:()=>finish(true),replay:()=>{if(lastRound?.film)projectFilm(lastRound.film)},dispute:()=>response('dispute'),like:()=>response('like'),dislike:()=>response('dislike'),
again:()=>{reviewEnd();close();goal.focus()},rest:()=>{reviewEnd();close();begin(true)},card:()=>card(lastRound),savecard:()=>{const pic=$('#cardPic');if(!pic.src)return;const a=document.createElement('a');a.download='橘灯自习打卡.png';a.href=pic.src;a.click();pulse('invite')},
native:async()=>{try{await navigator.share({title:'橘灯自习室',text:'来陪我学一轮。猫都站半天了。',url:shareURL});pulse('invite')}catch(e){if(e.name!=='AbortError')copy()}},
clear:()=>show('清空自习记录？',`<p>会删除本浏览器保存的所有历史自习记录，删除后无法恢复。</p><div class="row">${btn('history','取消')}${btn('clearall','确认清空','lightbtn')}</div>`),
clearall:()=>{save('ticket',null);save('fishBest',null);used=[];save('history',[]);reviewEnd();rounds();close();toast('自习记录已清空')}};
function videoRoom(){
 show('这只猫，眼熟吗？',`<article class="papers">${frame(1,'灵感放映室　/　LowPolyPaws')}<p>那只戴小帽子、站得比人还直的虎斑猫，是 ${link('https://www.youtube.com/@LowPolyPaws','LowPolyPaws')} 系列的主角。下面几条来自作者频道。</p>
 <h3>帽子猫给你递玫瑰</h3><p>${link('https://www.youtube.com/shorts/cBtIhhb6tcU','Is Your Cat’s Love Real?!')}<br>把花塞给人类，自己倒先害羞了。在 AI 陪学里，整轮表现比较平稳，猫就会来送花。</p>
 <h3>眼泪汪汪，扛起小包袱</h3><p>${link('https://www.youtube.com/shorts/bD8BHHjbAhs','How To Know When Your Cat Is Near The End')}<br>原作开头是那只扛着红白格包袱的猫，后面讲的是宠物离别。在这里，它把没写完的题打包送去明天。</p>
 <h3>你去接个水，它以为你去打猎</h3>
 <p>${link('https://www.youtube.com/shorts/DYIbQbs-d5E','人类准备出门时，猫在想什么')}<br>主人拎着菜回家，在猫眼里就成了满载而归的猎人。这里的猫也会给离席的人送行。</p>
 <h3>你忙得没吃饭，它给你送虫</h3>
 <p>${link('https://www.youtube.com/shorts/zbTpY8ObY3A','猫怕你饿着了')}<br>怕人类养不活自己，它亲自出门找吃的。我们这只也带了礼物，点开袋子看看。</p>
 <h3>它为什么盯着你？</h3><p>${link('https://www.youtube.com/shorts/zF9ctzz9wMw','去看猫的凝视')} · ${link('https://www.youtube.com/shorts/3dsLmPHFu7Q','和人类自拍')}</p>
 ${note('这里是独立创作的自习番外。上述链接会打开 YouTube 原作，本站没有搬运片段，也不是该频道的官方产品。')}</article>`+both(btn('patrol','返回查岗'),btn('gift','拆开袋子','lightbtn')))
}
function gift(){
 theatre(3,'外卖到了　/　请本人签收','“你已经一天没捕猎了。”','它觉得你坐在这里迟早会饿死。袋子里有一条鱼，鱼肚子里塞着三道没写的题。',both(btn('hunt','我去接个水'),btn('study',timer?'我接着写':'认命，开始写','lightbtn')),`<div class="minilinks">${btn('origins','这个梗哪来的？','textbtn')}${btn('patrol','再审审它','textbtn')}</div>`)
}
function hunt(){
 theatre(5,'目送人类出门捕猎','“一路平安。家里有我。”','你走到三米外的饮水机，回来时它已经把你的椅子坐热了。',both(btn('water','给它看战利品','lightbtn'),btn('pocket','谁让你坐的？')))
}
function water(){
 theatre(6,'本次猎物　/　一杯水','“这只猎物好透明。”','猫低头喝了一口，决定暂时承认你有独立生存能力。',both(btn('gift','看看它抓了啥'),btn('study',timer?'继续学习':'开一轮自习','lightbtn')),`<div class="minilinks">${btn('origins','去看原梗','textbtn')}${btn('patrol','再审一次','textbtn')}</div>`)
}
let demoNum=0;
const demos=['gaze','head','posture','phone','away'];
Object.assign(actions,{
 cinema:filmMenu,filmExit:exitCinema,filmToggle:()=>projection?.toggle(),filmSound:()=>projection?.sound(),filmBack:()=>projection?.back(),filmCamOff:()=>camStop(),
 patrol:()=>patrol(),audit,pocket,fish:()=>verdict('fish'),accomplice:()=>verdict('accomplice'),pass:()=>verdict('pass'),
 playInvite,meme,savememe:()=>{const pic=$('#cardPic');if(!pic?.src)return;const a=document.createElement('a');a.download='猫的查岗记录.png';a.href=pic.src;a.click();pulse('invite')},
 papers,origins:videoRoom,gift,hunt,water,
 demo:()=>{demoNum=0;question(demos[demoNum])},nextdemo:()=>{demoNum=(demoNum+1)%demos.length;question(demos[demoNum])},
 deny:()=>answer(false),admit:()=>answer(true),duel:()=>consent(true),teststart:()=>camStart(true),camstart:()=>camStart(false),
 abortTest:()=>{camStop();close()},recal:()=>{breakSample();const a=window.DeskCamera?.calibrate();close();toast(a?'平视前方，保持自然坐姿约 7 秒':'模型还没就绪或暂不支持校准')},
 turnoff:()=>{camStop();close();toast('摄像头已关闭')},
 study:()=>{if(timer)close();else consent(false)},cat:()=>{const n=catIndex++;if(n%5===1&&!timer)gift();else say(lines[n%lines.length])}
});

document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.min&&!timer)choose(+b.dataset.min);else if(b.dataset.sound)sound(b.dataset.sound);else if(b.dataset.log){const rec=used.find(r=>r.id===b.dataset.log);if(rec)card(rec)}else actions[b.dataset.act]?.()});
modal.addEventListener('click',e=>{if(e.target===modal){let r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}});modal.addEventListener('close',()=>{if(!modal.open&&review)reviewEnd()});
document.addEventListener('keydown',e=>{if(!$('#room').hidden&&e.code==='Space'&&!cinema.open&&!modal.open&&!e.repeat&&!e.target.closest('button,input,textarea,select')){e.preventDefault();if(timer)go();else if(!preparing)consent(false)}});
if(!document.documentElement.requestFullscreen)$('[data-act="full"]').hidden=true;
window.JDDesk={
 canPlay:()=>!timer&&!review&&!preparing&&!cameraOn()&&!testing&&!modal.open&&!cinema.open,
 show:()=>{render();document.title=timer?document.title:'橘灯自习室 · 伪人猫陪学'},
 oneMinute:()=>{if(!timer&&!preparing){choose(1,false);consent(false)}},
 get:load,set:save,audio,toast
};
render();if(timer){say(timer.paused?'在等你。腿已经站直了。':'你刷新了。我没动。');tick();keep()}else if(review){const rec=used.find(r=>r.id===review);if(rec)showReview(rec)}else if(used.length)say('你又来了。我还没坐。');
if(tryMinute&&!timer)consent(false);else if(directCinema)filmMenu();else if(!modal.open&&!timer&&directPlay)patrol(false);
})();
