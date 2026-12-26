const $=id=>document.getElementById(id), $$=s=>[...document.querySelectorAll(s)]
const paths={film:'M3 9h18v12H3z M3 9l-1-4 18-4 1 4z M8 4l3 3m3-4 3 3 M10 12l5 3-5 3z',panel:'M3 3h18v18H3z M3 9h18M10 9v12',book:'M6 3h12v18l-6-4-6 4z',clock:'M3 11a9 9 0 1 1 2 7 M3 5v6h5 M12 7v6l4 2',help:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M9 9a3 3 0 1 1 4 3q-1 0-1 2M12 17h.1',edit:'M4 16L17 3l4 4L8 20l-5 1z M14 6l4 4',plus:'M5 12h14M12 5v14',download:'M4 15v5h16v-5 M12 3v12m-5-5 5 5 5-5',upload:'M4 15v5h16v-5 M12 15V3m-5 5 5-5 5 5',store:'M3 4h18l1 6q-2 5-5 1-2 4-5 0-3 4-5 0-3 4-5-1z M4 13v8h16v-8 M10 21v-6h4v6',stars:'M10 4Q9 12 2 13q7 1 8 9 1-8 8-9-7-1-8-9 M18 2v6m-3-3h6',playbox:'M2 5h20v14H2z M10 9l5 3-5 3z',prev:'M6 6v12M18 5L8 12l10 7z',next:'M18 6v12M6 5l10 7-10 7z',mic:'M9 6a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0z M5 11a7 7 0 0 0 14 0M12 18v4M9 22h6',doc:'M5 2h10l5 5v15H5z M14 2v6h6 M9 12h7M9 16h7',copy:'M8 8h13v13H8z M4 16H3V3h13v1',play:'M6 4l13 8-13 8z',pause:'M7 5h3v14H7z M14 5h3v14h-3z',mute:'M3 9h4l5-5v16l-5-5H3z M16 10l5 5m0-5-5 5',vol:'M3 9h4l5-5v16l-5-5H3z M16 8q4 4 0 8M19 5q7 7 0 14'}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="'+(['play','pause'].includes(k)?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[k]+'"/></svg>'
$$('[data-i]').forEach(b=>b.insertAdjacentHTML('afterbegin',icon(b.dataset.i)))
const labels=['상호명','대표 메뉴','맛의 특징','분위기','위치','가격대','핵심 한줄평'],example=['여의도 우아라','카이센동, 와규 타다키','두툼한 사시미와 톡톡 터지는 연어알','따뜻한 조명과 아늑한 우드톤','서울 여의도','2~3만 원대','여의도에서 찾은 인생 카이센동'],names=['오프닝','대표 메뉴','맛의 특징','분위기','마무리'],posts=['쇼츠 제목','설명','해시태그'],tabs=$$('.tabs button'),nav=$$('nav button'),esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
$('fields').innerHTML=labels.map((v,i)=>(i===4?'<div class=row>':'')+'<div class=half><label for=f'+i+'>'+v+'</label><input id=f'+i+' maxlength=140 placeholder="'+example[i]+'"></div>'+(i===5?'</div>':'')).join('')
let tab=0,media=[],demo=true,sample=true,data,recordId,t=0,playing=false,start,frame,muted=false,audio=new Audio(),track,rec,notifyTimer,version=0
const values=()=>labels.map((_,i)=>$('f'+i).value.trim()),duration=()=>+$('length').value,scene=()=>Math.min(4,Math.floor(t*5/duration())),clock=s=>'00:'+String(Math.floor(s)).padStart(2,'0'),time=s=>s>=60?'01:00':clock(s),range=i=>time(i*duration()/5)+' – '+time((i+1)*duration()/5)
function toast(s){clearTimeout(notifyTimer);let el=$('toast');el.textContent=s;el.hidden=false;notifyTimer=setTimeout(()=>el.hidden=true,3700)}
function title(){$('heading').textContent=values()[0]||'새 프로젝트';$('sample').hidden=!sample}
const demoScript=["서울 여의도에서 점심 메뉴를 고민하고 계신가요?", "오늘의 메뉴는 신선한 해산물을 듬뿍 올린 덮밥입니다.", "두툼한 생선 한 점을 밥과 함께 먹어 볼까요?", "은은한 조명 덕분에 분위기도 정말 편안해요.", "여의도에서 찾은 숨은 맛집, 지금 저장해 두세요."]
function shiftCut(a,i,j){if(i>=0&&i<a.length&&j>=0&&j<a.length&&i!==j)a.splice(j,0,a.splice(i,1)[0])}
function clipPosition(sec,len,n){return !n?-1:n<=5?Math.min(4,Math.floor(sec*5/len))%n:Math.min(n-1,Math.floor(sec*n/len))}
function cutText(style,i,v,full){if(style==='plain')return '';if(style!=='mini')return full;let s=[v[0],v[1]?.split(/[,，]/)[0],v[2],v[3],v[5]||v[4]||v[0]][i]||'';s=s.trim();if(i===2||i===3){const parts=s.split(/(?:와|과)\s+|[,，·]|\s+그리고\s+/);if(parts.length>1&&parts[0].length>=4&&s.length>12)s=parts[0].trim()}return s.length>24?s.slice(0,24).replace(/\s+\S*$/,'')+'…':s}
function captions(){return $('cutStyle').value==='mini'?(miniLines||data[1].map((s,i)=>cutText('mini',i,values(),s))):data[1]}
function section(k){return k===1?captions():data[k]}
function cutInfo(){
 const n=media.length,short=duration()<15
 $('arrange').disabled=n<2
 $('cutHint').textContent=(short?(n===5?'한 컷 '+duration()/5+'초':n>5?n+'개를 '+duration()+'초에 균등 배치':n?'빈 장면은 처음부터 반복':'사진이나 영상 5개 추천')+' · ':'')+($('cutStyle').value==='plain'?'영상에 글자 없이 저장 · 자막 파일은 별도':'첫 컷이 표지야 · 자막 탭에서 문구 수정')
 for(const b of $$('#cutPanel [data-sec]'))b.setAttribute('aria-pressed',String(duration()===+b.dataset.sec))
}
function openCuts(){
 pause()
 if(media.length<2||modal.open)return
 const order=media.slice()
 popup('장면 순서','<p>가장 맛있어 보이는 컷을 표지로 골라 봐. 자막 순서는 그대로 유지돼.</p><div id="cutRows"></div><button id="applyCuts" class="wide primary">순서 적용</button>')
 function rows(focus){
 const list=$('cutRows');list.replaceChildren()
 order.forEach(({el},i)=>{
 let row=document.createElement('div');row.className='cutRow'
 let pic=document.createElement('canvas');pic.width=pic.height=112
 const w=el.naturalWidth||el.videoWidth,h=el.naturalHeight||el.videoHeight,d=Math.min(w,h)
 if(d)pic.getContext('2d').drawImage(el,(w-d)/2,(h-d)/2,d,d,0,0,112,112)
 let name=document.createElement('strong');name.textContent=i+1;row.append(name,pic)
 for(const [label,to,desc] of [[i?'표지로':'표지',0,'표지로'],['↑',i-1,'앞으로'],['↓',i+1,'뒤로']]){
 let b=document.createElement('button');b.textContent=label;b.disabled=i===to||to<0||to>=order.length;b.ariaLabel=(i+1)+'번 컷 '+desc
 b.onclick=()=>{shiftCut(order,i,to);rows(to)}
 row.append(b)
 }
 row.tabIndex=-1;list.append(row)
 })
 if(focus!=null)list.children[focus].focus()
 }
 rows()
 $('applyCuts').onclick=()=>{modal.close();media=order;thumbs();seek(0);toast('첫 컷과 순서를 적용했어. 맛집 저장을 누르면 다시 불러올 수 있어.')}
}
let miniLines=null
for(const sec of [10,5])$('length').prepend(new Option(sec+'초',sec))
$('strip').insertAdjacentHTML('afterend',`
<style>
#cutPanel{background:#f6f5fe;border:1px solid #e6e2f7;border-radius:14px;margin:12px 0;padding:12px;display:grid;gap:10px}
#cutPanel header,#cutPanel footer{display:flex;align-items:center;justify-content:space-between;gap:6px;position:static;padding:0;background:none;height:auto;border:0;box-shadow:none;flex-wrap:wrap}
#cutPanel b{font-size:15px}#cutPanel button,.cutRow button{min-height:44px;padding:7px 10px;font-size:14px}
#cutPanel [aria-pressed=true]{background:#6241db;color:white}
#cutPanel small{font-size:12px;line-height:1.5;word-break:keep-all;color:#595470}
#cutPanel select{min-height:44px;flex:1;min-width:110px;background-color:white}
.cutRow{display:grid;grid-template-columns:24px 1fr auto 44px 44px;gap:5px;align-items:center;margin:8px 0}
.cutRow canvas{width:min(100%,56px);min-width:0;aspect-ratio:1;border-radius:9px}
.cutRow button:disabled{opacity:.5}
#cutRows{max-height:48dvh;overflow:auto}
</style>
<div id="cutPanel"><header><b>미니 브이로그</b><button id="arrange">표지 · 순서 변경</button></header>
<footer><button data-sec="5">5초</button><button data-sec="10">10초</button><select class="compact" aria-label="자막 스타일" id="cutStyle"><option value="full">기본 자막</option><option value="mini">한 줄 자막</option><option value="plain">글자 없이</option></select></footer>
<small id="cutHint" role="status"></small></div>`)
$('arrange').onclick=openCuts
$('cutStyle').onchange=()=>{pause();cutInfo();render();draw()}
for(const b of $$('#cutPanel [data-sec]'))b.onclick=()=>{
 $('length').value=b.dataset.sec
 if($('cutStyle').value==='full')$('cutStyle').value='mini'
 if(mode()===1)$('voice').selectedIndex=0
 $('length').onchange();buttons();voiceInfo()
 if(track&&mode()===2&&audio.duration>duration())toast('내레이션이 더 길어. 길이를 늘리거나 음성 없음을 선택해 줘.')
 $('preview').scrollIntoView({block:'nearest'})
}

function clearDemoTrack(){
 if(track?.name==='우아라_예시.mp3'){pause();$('voice').selectedIndex=0;setTrack(null);note('새 대본으로 AI 내레이션을 만들어 줘.')}
}
function compose(){
let [n,m,f,a,l,p,q]=values(),dish=m.split(/[,，]/)[0],tag=x=>'#'+x.replace(/[^가-힣a-zA-Z0-9]/g,''),loc=l.split(' ').at(-1)
if($('purpose').value==='promo'){
 const h=$('hours').value.trim(),b=$('booking').value.trim()
 const script=[n+'입니다. '+(q||'저희 매장을 소개할게요.'),m?'대표 메뉴는 '+m+'입니다.':'오늘 준비한 메뉴를 만나보세요.',f||'음식을 가까이에서 살펴볼까요?',a||l||'매장도 둘러보세요.',[p,h,b||'방문 전에 위치를 확인해 주세요.'].filter(Boolean).join('. ')]
 const sub=[n,m||q||n,f||dish||n,a||l||n,[l,p,h,b].filter(Boolean).join(' · ')||n]
 return [script,sub,['상호와 대표 메뉴를 한 화면에 담기','메뉴 전체와 이름 보여주기','재료와 식감 클로즈업','좌석과 매장 입구 보여주기','위치와 방문 안내를 읽을 수 있게 유지'],[[n,dish||q].filter(Boolean).join(' | '),[n,q,m,f,a,p,l,h,b].filter(Boolean).join('\n'),[n&&tag(n),loc&&tag(loc)+'맛집',dish&&tag(dish),'#매장소개'].filter(Boolean).join(' ')]]
}
let sub=[q||[loc,'숨은 맛집',n].join(' '),m||n,f||dish||n,a||l||n,[n,l,p].filter(Boolean).join(' · ')]
let script=[l?l+'에서 어디 갈지 고민이라면?':n+', 함께 둘러볼까요?',m?'오늘의 메뉴는 '+m+'.':'오늘 소개할 곳은 '+n+'입니다.',f?f+'. 이 맛이 기억에 남아요.':sub[2]+', 한입 맛볼까요?',a?a+'. 이런 분위기 어때요?':q||'천천히 둘러보세요.',[n,p,'저장해 두세요!'].filter(Boolean).join(', ')]
return [sample&&values().every((v,i)=>v===example[i])?demoScript.slice():script,sub,['완성된 요리를 가까이 보여주고 한줄평을 띄워요.','메뉴 전체를 위에서 담아요. '+m,'한입 들어 올린 모습을 가까이 담아요. '+f,'매장 안을 천천히 훑어요. '+a,'대표 사진 위에 상호와 위치, 가격을 남겨요.'],[(q||dish||'숨은 맛집')+' | '+n,[q,n,m&&'메뉴 · '+m,f,a,l&&'위치 · '+l,p&&'가격 · '+p].filter(Boolean).join('\n'),[...new Set([loc&&tag(loc)+'맛집',tag(n),dish&&tag(dish),'#숨은맛집','#맛집추천','#쇼츠'].filter(Boolean))].join(' ')]]
}
function render(){
tabs.forEach((b,i)=>b.classList.toggle('active',i===tab))
$('results').innerHTML=section(tab).map((s,i)=>'<div class=chunk><div class=row>'+(tab===3?'':'<time tabindex=0 onclick="seek('+i+'*duration()/5)">'+range(i)+'</time>')+'<b>'+(tab===3?posts:names)[i]+'</b></div><p contenteditable="plaintext-only" role=textbox>'+esc(s)+'</p></div>').join('')
$$('.chunk p').forEach((el,i)=>el.oninput=()=>{if(tab===0)clearDemoTrack();if(tab===1&&$('cutStyle').value==='mini')miniLines=captions().map((s,j)=>i===j?el.innerText:s);else data[tab][i]=el.innerText;draw()})
$('copy').innerHTML=icon('copy')+tabs[tab].textContent+' 복사';highlight()
}
function highlight(){$$('.chunk').forEach((el,i)=>el.classList.toggle('selected',tab!==3&&scene()===i))}
tabs.forEach((b,i)=>b.onclick=()=>{tab=i;render()})
function part(k){return section(k).map((v,i)=>(k===3?posts[i]:range(i)+' '+names[i])+'\n'+v).join('\n\n')}
function allText(){return tabs.map((b,k)=>'['+b.textContent+']\n'+part(k)).join('\n\n')}
async function copyText(s){try{await navigator.clipboard.writeText(s);toast('복사했어.')}catch{popup('텍스트 복사','<textarea rows=12>'+esc(s)+'</textarea>');$('modal').querySelector('textarea').select()}}
$('copy').onclick=()=>copyText(part(tab))
$('fields').oninput=()=>{clearDemoTrack();sample=false;miniLines=null;title();data=compose();render();draw()}
function generate(){if(!values()[0]){pane(0);$('f0').focus();return toast('상호명을 입력해 줘.')};pause();data=compose();tab=0;render();seek(0);save(1);if(innerWidth<721)$('preview').scrollIntoView({behavior:'smooth'})}
const c=$('screen'),g=c.getContext('2d')
function mediaIndex(){return pace&&media.length?Math.min(media.length-1,Math.floor(t/pace)):clipPosition(t,duration(),media.length)}
function wrapText(s,max){let lines=[],line='';for(let ch of s){if(ch==='\n'||g.measureText(line+ch).width>max){lines.push(line.trim());line=''}if(ch!=='\n')line+=ch}return [...lines,line.trim()]}
function draw(){if($('grade')&&activeShot!==currentShot())updateView();
let W=1080,H=c.height,i=mediaIndex(),el=media[i]?.el,idx=scene()
g.fillStyle='#22222e';g.fillRect(0,0,W,H);g.textAlign='center';g.textBaseline='middle'
if(el){
let w=el.naturalWidth||el.videoWidth,h=el.naturalHeight||el.videoHeight,r=Math.max(W/w,H/h)*(1+.065*(t%(pace||duration()/5))/(pace||duration()/5))
if(w&&h&&(!el.videoWidth||el.readyState>=2)){g.save();g.filter=fx[look];const box=framing(w,h,H,media[i].view||baseView(),shotPhase());g.drawImage(el,box.x,box.y,box.w,box.h);if(look){g.globalCompositeOperation=['','soft-light','screen','multiply'][look];g.fillStyle=['','#ffac6780','#ad702536','#7fcbea55'][look];g.fillRect(0,0,W,H)}g.restore();back(el)}
if($('cutStyle').value!=='plain'){
let shade=g.createLinearGradient(0,H*.39,0,H);shade.addColorStop(0,'#0000');shade.addColorStop(1,'#000e');g.fillStyle=shade;g.fillRect(0,0,W,H)
let [n,,,,l]=values(),place=l||n
if(place){g.font='bold 46px sans-serif';g.fillStyle='#14141ab8';g.beginPath();g.roundRect(56,66,Math.min(960,g.measureText(place).width+130),94,48);g.fill();g.fillStyle='white';g.textAlign='left';g.fillText(place,151,114,845);g.beginPath();g.arc(111,107,17,0,Math.PI*2);g.lineTo(111,136);g.fill();g.fillStyle='#222';g.beginPath();g.arc(111,106,6,0,7);g.fill()}
let str=captions()[idx],sz=$('cutStyle').value==='mini'?Math.min(82,Math.floor(900/Math.max(1,Array.from(str).length))):idx===0?100:81,lines
do{g.font='900 '+sz+'px "Apple SD Gothic Neo","Noto Sans KR",sans-serif';lines=wrapText(str,950);if($('cutStyle').value==='full'&&str===example[6])lines=['여의도에서 찾은','인생 카이센동'];if(lines.length*sz*1.23<H*.48||sz<=30)break;sz-=4}while(true)
g.textAlign='center';g.shadowColor='#000a';g.shadowBlur=16;g.shadowOffsetY=5
lines.forEach((s,j)=>{g.fillStyle=j===lines.length-1&&lines.length>1?'#ffdc57':'white';g.fillText(s,540,Math.max(H*subtitleY,200+(lines.length-1)*sz*1.23)-(lines.length-1-j)*sz*1.23,970)})
g.shadowBlur=g.shadowOffsetY=0;g.shadowColor='transparent'
}
}else{g.fillStyle='white';g.font='bold 54px sans-serif';g.fillText('사진이나 영상을 추가해 줘',540,H/2)}
$('progress').value=t;$('timer').textContent=time(t)+' / '+time(duration());$$('.thumb').forEach((b,j)=>b.classList.toggle('on',i===j));highlight()
}
function thumbs(){if($('grade')){changes=[];updateView()}fit();cutInfo()
$$('.thumb').forEach(b=>b.remove());$('count').textContent=media.length
media.forEach(({el},i)=>{let b=document.createElement('button');b.className='thumb';b.title=(i+1)+'번 컷';b.dataset.no=i+1;b.append(el);let x=document.createElement('span');x.textContent='×';x.title='삭제';x.onclick=e=>{e.stopPropagation();pause();release(media.splice(i,1));thumbs();seek(0)};b.append(x);b.onclick=()=>seek(i*(pace||duration()/Math.max(5,media.length))+.001);$('strip').append(b)});draw()
}
function release(items){items.forEach(({el})=>{el.pause?.();URL.revokeObjectURL(el.src)})}
async function loadMedia(files,replace,auto=false,views=[]){
pause();let id=++version
let out=(await Promise.all(files.map((f,index)=>new Promise(resolve=>{
let video=f.type?.startsWith('video')||/\.(mov|mp4|webm|m4v)$/i.test(f.name),el=document.createElement(video?'video':'img')
if(video){el.muted=true;el.playsInline=true;el.loop=true;el.preload='auto';el.onloadeddata=()=>resolve({el,f,view:views[index]});el.oncanplay=el.onloadeddata;el.onseeked=()=>{if(!playing)draw()}}else el.onload=()=>resolve({el,f,view:views[index]})
el.onerror=()=>{URL.revokeObjectURL(el.src);resolve(null)};el.src=typeof f==='string'?f:URL.createObjectURL(f)
})))).filter(Boolean)
if(id!==version)return release(out)
if(out.length!==files.length)toast('열 수 없는 파일이 있어. JPG, PNG 또는 MP4로 시도해 줘.')
if(auto&&out.length&&(replace||!media.length))autoFilm();if(replace&&(out.length||!files.length)){release(media);media=[]}
if(out.some(m=>typeof m.f!=='string'))clearDemoTrack();media.push(...out);demo=media.some(m=>typeof m.f==='string');thumbs();seek(0)
}
$('files').onchange=e=>{let files=[...e.target.files];if(files.length)loadMedia(files,demo,true);e.target.value=''}
$('form').ondragover=e=>e.preventDefault();$('form').ondrop=e=>{e.preventDefault();let f=[...e.dataTransfer.files].filter(v=>/^(image|video)/.test(v.type));if(f.length)loadMedia(f,demo,true)}
function sync(reset){
media.forEach(({el},i)=>{if(!el.pause)return;if(i!==mediaIndex()||!playing)el.pause()
if(i===mediaIndex()){if(reset&&el.duration)el.currentTime=(media.length===1?t:t%(pace||duration()/Math.max(5,media.length)))%el.duration;if(playing&&el.paused)el.play().catch(()=>{})}})
}
function buttons(){$('overlay').hidden=playing||framingOpen;if($('grade'))updateView();$('play').innerHTML=icon(playing?'pause':'play');$('play').ariaLabel=playing?'일시정지':'재생';$('sound').innerHTML=icon(muted||(!tune&&!mode())?'mute':'vol')}
function pause(){stopMusic();playing=false;cancelAnimationFrame(frame);audio.pause();silence();sync(false);buttons()}
function sound(){music();audio.muted=muted;if(track&&$('voice').selectedIndex===2&&(!audio.duration||t<audio.duration)){audio.currentTime=t;audio.play().catch(()=>{if(rec&&$('cancel'))$('cancel').click();note('음성 파일을 재생할 수 없어.',true)})}speak()}
function tick(now){if(!playing)return;let last=scene(),i=mediaIndex();t=Math.min(duration(),Math.max(0,(now-start)/1000));if(i!==mediaIndex())sync(true);if(last!==scene())speak();draw();if(t>=duration()){pause();if(rec?.state==='recording')rec.stop();return}frame=requestAnimationFrame(tick)}
function toggle(){if(playing)return pause();if(!media.length)return toast('먼저 사진이나 영상을 추가해 줘.');if(mode()===2&&!track)return note('음성 파일을 선택하거나 한국어 미리듣기로 바꿔 줘.',true);if(t>=duration())t=0;playing=true;start=performance.now()-t*1000;buttons();sync(true);sound();frame=requestAnimationFrame(tick)}
function seek(v){pause();t=Math.max(0,Math.min(duration(),v));sync(true);draw()}
function skip(d){seek((scene()+d)*duration()/5)}
$('progress').oninput=e=>seek(+e.target.value)
$('length').onchange=()=>{pace=0;fit();cutInfo();if(duration()!==30)clearDemoTrack();$('progress').max=duration();seek(0);render()}
$('ratio').onchange=()=>{c.height=[1920,1080,1350][$('ratio').selectedIndex];c.style.aspectRatio='1080/'+c.height;draw()}
$('sound').onclick=()=>{if(!tune&&!mode()){$('voice').selectedIndex=1;muted=false;voiceInfo()}else muted=!muted;audio.muted=muted;stopMusic();if(playing&&!muted)music();silence();if(playing&&!muted)speak();if(muted)note('음소거 상태야.');else if(!playing)voiceInfo();buttons()}
$('voice').onchange=()=>{pause();muted=false;voiceInfo();if($('voice').selectedIndex===2)$('audiofile').click()}
function setTrack(f){audio.pause();URL.revokeObjectURL(audio.src);track=f;audio=new Audio();if(f){audio.src=URL.createObjectURL(f);audio.onerror=()=>toast('재생 가능한 음성 파일을 선택해 줘.')}voiceInfo()}
$('audiofile').onchange=e=>{if(e.target.files[0]){
 pause();muted=false;$('voice').selectedIndex=2;setTrack(e.target.files[0]);seek(0)
 const a=audio
 a.onloadedmetadata=()=>{if(audio!==a)return;note('내레이션 적용 · '+a.duration.toFixed(1)+'초'+(a.duration>duration()?' · 영상보다 길어 끝부분이 잘려. 영상 길이를 늘려 줘.':' · 재생 버튼으로 확인해 줘.'))}
 a.onerror=()=>note('음성을 재생할 수 없어. 다른 MP3 파일을 선택해 줘.',true)
 }e.target.value=''}
const modal=$('modal')
function popup(label,html){modal.innerHTML='<div class="row between"><h2>'+label+'</h2><button class=plain aria-label="닫기" onclick="modal.close()">✕</button></div>'+html;modal.showModal()}
function help(){popup('사용 가이드','<h3>오늘의 한 컷</h3><p>앨범에서 사진이나 영상을 고르거나 1초씩 촬영해. 컷 길이와 색감, 음악을 고른 뒤 내보내기를 눌러. 방문일과 현재 위치를 기록하면 맛집 저장 후 달력과 지도에서 확인할 수 있어.</p><h3>1. 사진과 영상 준비</h3><p>여의도 우아라는 사용 예시야. 사진은 AI로 만든 이미지이고 메뉴와 가격, 후기는 가상 정보야. 첫 업로드 시 예시 사진이 모두 교체돼. 표지 · 순서 변경에서 첫 화면과 컷 순서를 골라 줘. 미니 브이로그는 사진 5장이면 한 컷이 1초 또는 2초야. 한 줄 자막은 기본 자막과 따로 편집돼. 영상은 원본 소리를 끄고 중앙을 잘라서 보여줘. 짧은 영상은 반복돼.</p><h3>2. 콘텐츠 만들기</h3><p>입력값을 바탕으로 한국어 문구를 무료로 조합해. 사진 속 음식이나 사실관계를 자동 판별하지 않아. 시간을 누르면 장면으로 이동하고 글을 누르면 수정할 수 있어. 맛집 정보 변경이나 재생성 시 직접 수정한 문구가 초기화돼.</p><h3>3. 음성과 영상</h3><p>브라우저의 한국어 읽기는 미리듣기 전용이며 기기와 네트워크에 따라 달라져. 영상에 목소리를 넣으려면 직접 녹음한 파일을 올려 줘. 영상 길이에 맞춰 끝부분이 잘릴 수 있어.</p><p>무료 AI 음성 만들기에서 음성만들기를 누르고 들어본 뒤 영상에 적용해 줘. 고급 AI 성우·음성 복제와 클라우드 영상 변환은 외부 서비스 비용이 발생할 수 있어 연결하지 않았어. 무료 대안으로 음성 파일과 기기 화면 녹화를 쓸 수 있어.</p><h3>4. 저장 위치</h3><p>맛집 저장은 현재 항목을 갱신하고, 콘텐츠 생성은 새 이력을 남겨. 저장한 미디어와 기록은 이 브라우저에만 남아. 사이트 데이터 삭제 전 필요한 파일을 내려받아 줘.</p><button class=wide onclick="modal.close();restore()">예시 다시 열기 (현재 편집 내용 교체)</button>')}
function download(blob,ext){let a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=(values()[0]||'맛컷')+'_'+time(t).replace(':','-')+'.'+ext;a.textContent=a.download;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),120000)}
function srt(){let stamp=i=>'00:'+time(i*duration()/5)+','+String(Math.round(i*duration()*200)%1000).padStart(3,'0');return captions().map((v,i)=>(i+1)+'\n'+stamp(i)+' --> '+stamp(i+1)+'\n'+v).join('\n\n')}
function format(){return window.MediaRecorder&&c.captureStream&&['video/mp4','video/webm;codecs=vp8,opus','video/webm'].find(m=>MediaRecorder.isTypeSupported(m))}
function exportsMenu(){
pause();let fmt=format()
popup('내보내기','<p>현재 장면과 편집한 문구를 저장할 수 있어.</p><button class=wide id=png>현재 장면 이미지 · PNG</button><button class=wide id=txt>전체 콘텐츠 · TXT</button><button class=wide id=srt>한국어 자막 · SRT</button><button class="wide primary" id=movie>영상 저장 · '+(fmt?fmt.split('/')[1].split(';')[0].toUpperCase():'지원 안 됨')+'</button><p>'+(fmt?'영상 길이만큼 이 화면을 열어 둬. '+($('voice').selectedIndex===2&&track&&!muted?'업로드한 내레이션이 포함돼.':tune&&!muted?'배경음악이 포함돼.':'무음으로 저장돼. 기기 음성은 미리듣기 전용이야.'):'이 기기에서는 화면 녹화를 사용해 줘.')+'</p>')
modal.insertAdjacentHTML('beforeend','<button class="wide accent" onclick="brief()">제작 의뢰서 작성</button>')
$('png').onclick=()=>{if(!media.length)return;draw();c.toBlob(b=>download(b,'png'))};$('png').disabled=!media.length
$('txt').onclick=()=>download(new Blob([allText()],{type:'text/plain;charset=utf-8'}),'txt')
$('srt').onclick=()=>download(new Blob([srt()],{type:'text/plain;charset=utf-8'}),'srt')
if(mode()===2&&track&&!muted&&audio.duration>duration()+.05)modal.insertAdjacentHTML('beforeend','<p role="alert">내레이션이 '+audio.duration.toFixed(1)+'초라서 끝이 잘려. 영상 길이를 늘리거나 음성을 꺼 줘.</p>')
$('movie').disabled=!fmt||!media.length||mode()===2&&!track;$('movie').onclick=()=>photoFilm(fmt)
}
async function movie(fmt){
seek(0);let stream,ctx,aborted=false,parts=[],interval
function cleanup(){pause();clearInterval(interval);stream?.getTracks().forEach(v=>v.stop());mix=null;ctx?.close();rec=null;modal.oncancel=null;modal.close()}
try{
stream=c.captureStream(30)
if(!muted&&(tune||track&&mode()===2)){
ctx=new AudioContext();await ctx.resume();let dest=ctx.createMediaStreamDestination();mix=dest;if(track&&mode()===2&&!muted)ctx.createMediaElementSource(audio).connect(dest);stream.addTrack(dest.stream.getAudioTracks()[0])
if(audio.error)throw Error()
}
rec=new MediaRecorder(stream,{mimeType:fmt,videoBitsPerSecond:7000000})
rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data)}
rec.onerror=()=>{aborted=true;cleanup();toast('영상 저장 실패. 화면 녹화를 사용해 줘.')}
rec.onstop=()=>{cleanup();if(track)setTrack(track);if(!aborted&&parts.length){let blob=new Blob(parts,{type:fmt.split(';')[0]}),ext=fmt.includes('mp4')?'mp4':'webm';popup('영상이 준비됐어','<button id=get class="wide primary">영상 다운로드</button><button class=wide onclick="brief()">제작 의뢰서 작성</button>');$('get').onclick=()=>download(blob,ext)}}
modal.innerHTML='<h2>영상 만드는 중</h2><p id=elapsed>화면을 열어 둬.</p><button class=wide id=cancel>제작 취소</button>'
$('cancel').onclick=()=>{aborted=true;rec.stop()};modal.oncancel=e=>{e.preventDefault();$('cancel').click()};interval=setInterval(()=>{$('elapsed').textContent=time(t)+' / '+time(duration())},300);rec.start();toggle()
}catch{cleanup();if(track)setTrack(track);toast('이 기기에서 영상 제작에 실패했어. 화면 녹화를 사용해 줘.')}
}
function db(action,key,value){return new Promise((ok,fail)=>{let q=indexedDB.open('matcut',1);q.onupgradeneeded=()=>q.result.createObjectStore('items');q.onerror=()=>fail();q.onsuccess=()=>{let conn=q.result,tx=conn.transaction('items','readwrite'),obj=tx.objectStore('items'),req=action==='put'?obj.put(value,key):action==='delete'?obj.delete(key):obj.getAll();tx.oncomplete=()=>{ok(req.result);conn.close()};tx.onabort=()=>fail()}})}
async function save(history){
if(!values()[0]){pane(0);$('f0').focus();return toast('상호명을 입력해 줘.')}
let id=(!history&&recordId)||crypto.randomUUID()
let item={...purposeFields(),id,history,fields:values(),cutStyle:$('cutStyle').value,miniLines:miniLines?.slice(),media:media.map(m=>m.f),track,voice:$('voice').selectedIndex,ratio:$('ratio').selectedIndex,duration:duration(),data:structuredClone(data),sample,at:Date.now()}
try{await db('put',id,item);if(!history){recordId=id;mergeRestaurant(item)};toast(history?'콘텐츠를 생성하고 제작 이력에 저장했어.':'맛집 목록에 저장했어.')}catch{toast('저장할 수 없어. 브라우저 저장 공간과 권한을 확인해 줘.')}}
function restore(item){
subtitleY=item?.subtitleY||.82;changes=[];framingOpen=false
if($('grade')){$('toolsBody').hidden=true;$('frameTools').setAttribute('aria-pressed','false')}
pause();pace=item?.pace||0;look=item?.look||0;tune=item?.tune||0;pin=item?.pin||null;pinInfo();$('visit').value=item?.visit||'';addLen(item?.duration||30);$('purpose').value=item?.purpose||'review';$('shop').hidden=$('purpose').value!=='promo';$('hours').value=item?.hours||'';$('booking').value=item?.booking||'';sample=item?.sample??true;recordId=item?.history?null:item?.id;let fields=item?.fields||example;fields.forEach((v,i)=>$('f'+i).value=v)
$('cutStyle').value=item?.cutStyle||'full';miniLines=item?.miniLines||null;$('length').value=item?.duration||30;$('progress').max=duration();$('voice').selectedIndex=item?.voice??1;muted=false;setTrack(item?.track);data=item?.data||compose();tab=0;title();render();$('ratio').selectedIndex=item?.ratio||0;$('ratio').onchange();release(media);media=[];thumbs();const loaded=loadMedia(item?.media||['0.jpg','1.jpg','2.jpg','3.jpg'],true,false,item?.views||[]);page(0)
if(!item){
 const current=version
 fetch('sample-ko.mp3').then(r=>{if(!r.ok)throw Error();return r.blob()}).then(b=>{
 if(version!==current||playing||track||!sample||duration()!==30||mode()!==1||data[0].join(' ')!==demoScript.join(' '))return
 $('voice').selectedIndex=2;setTrack(new File([b],'우아라_예시.mp3',{type:'audio/mpeg'}));note('예시 음성이 준비됐어. 위의 재생 버튼을 눌러 들어 봐.')
 }).catch(()=>{})
}
return loaded
}
function fresh(){let prev=sessionStorage.getItem('quickDraft');if(prev)exchange('items','delete',prev);sessionStorage.removeItem('quickDraft');restore({fields:labels.map(()=>''),media:[],sample:false,voice:0,cutStyle:'plain',duration:5});$('camera').focus()}
nav.forEach((b,i)=>b.onclick=()=>i===3?goPro():page(i))
async function page(k){
nav.forEach((b,i)=>b.classList.toggle('active',i===k));$('studio').hidden=!!k;let list=$('list');list.hidden=!k;window.scrollTo(0,0);if(!k)return;pause()
let items;try{items=(await db('getAll')).filter(v=>v.history===k-1).sort((a,b)=>b.at-a.at)}catch{list.textContent='브라우저 저장소에 접근할 수 없어.';return}
if(k===1)items=joinRestaurants(items);list.innerHTML='<div class="row between title"><h1>'+nav[k].textContent+'</h1>'+(k===1?'<button class=primary id=compare>선택 비교</button>':'')+'</div><div id=comparison style="overflow:auto"></div><small>'+(k===2?'빠른 제작 기록 ':'이 브라우저에 저장된 ')+items.length+'건</small>'+(!items.length?'<article class=record><p>'+(k===2?'빠른 제작 기록이 없어.':'아직 기록이 없어.')+' 스튜디오에서 '+(k===1?'맛집 저장':'콘텐츠 생성')+'을 눌러 줘.</p><button onclick="page(0)">스튜디오 열기</button></article>':'')
toolsForList(k);items.forEach((v,i)=>{let a=document.createElement('article');a.className='record';a.innerHTML='<div class="row wrap"><h2>'+(k===1?'<input type=checkbox value='+i+' aria-label="비교 선택">':'')+esc(v.fields[0])+'</h2><small>'+(v.at?new Date(v.at).toLocaleString('ko-KR'):'가져온 맛집')+'</small></div><p>'+v.fields.slice(1).filter(Boolean).map(esc).join(' · ')+'</p><button>불러오기</button> <button class=plain>삭제</button>';a.querySelector('button').onclick=()=>restore(v);a.lastChild.onclick=async()=>{if(confirm('이 기록을 삭제할까?')){await db('delete',v.id);if(k===1)localStorage.setItem(archiveKey,JSON.stringify(archiveRows().filter(r=>r.id!==v.id)));if(v.id===recordId)recordId=null;page(k)}};list.append(a)})
if(k===1)journal(items);if(k===1)$('compare').onclick=()=>{let selected=$$('.record input:checked').map(e=>items[e.value]);if(selected.length<2)return toast('두 곳 이상 선택해 줘.');$('comparison').innerHTML='<table>'+labels.map((l,i)=>'<tr><th>'+l+'</th>'+selected.map(x=>'<td>'+esc(x.fields[i]||'—')+'</td>').join('')+'</tr>').join('')+'</table>';window.scrollTo(0,0)}
}

$('freeVoice').onclick=()=>{pause();freeNarration(data[0].map(v=>v.trim()).filter(Boolean).join('\n'),f=>{
 const seconds=(f.size-44)/44100
 if(seconds>duration()){
 const fit=[15,30,45,60].find(s=>s>=seconds)
 if(!fit)throw Error('60초를 넘어. 대본을 줄이거나 속도를 높여 줘.')
 if(!confirm('내레이션 길이에 맞춰 영상을 '+fit+'초로 늘릴까?'))throw Error('길이를 유지했어. 더 짧은 음성을 만들어 줘.')
 $('length').value=fit;$('length').onchange()
 }
 pause();muted=false;$('voice').selectedIndex=2;setTrack(f);seek(0);note('AI 내레이션 적용 · '+seconds.toFixed(1)+'초 · 재생해서 확인해 줘.');toast('내레이션을 영상에 적용했어.')
 })}
$('directMP3').onclick=()=>{pause();$('audiofile').click()}
function purposeFields(){return {views:media.map(m=>m.view||null),subtitleY,pace,look,tune,visit:$('visit').value,pin,purpose:$('purpose').value,hours:$('hours').value.trim(),booking:$('booking').value.trim()}}
$('purpose').onchange=()=>{clearDemoTrack();pause();$('shop').hidden=$('purpose').value!=='promo';data=compose();render();seek(0)}
$('shop').oninput=()=>{data=compose();render();draw()}
function brief(){
 pause()
 const p=purposeFields(),summary=[sample||demo&&media.length?'[예시 · 실제 정보로 교체해 주세요]':'','쇼츠 제작 문의',...values().map((x,i)=>x&&labels[i]+' · '+x),p.purpose==='promo'&&p.hours&&'영업시간 · '+p.hours,p.purpose==='promo'&&p.booking&&'예약 · '+p.booking,'목적 · '+$('purpose').selectedOptions[0].textContent,'형식 · '+$('ratio').value+' / '+duration()+'초','제공 가능 자료 · '+(demo?'실제 촬영 자료 확인 필요':media.length+'개'),'희망 결과물 · 영상 1편, 표지 1장, 게시글','희망 납기 · 협의','견적과 수정 가능 횟수를 알려 주세요.'].filter(Boolean).join('\n')
 popup('제작 의뢰서','<p>보낼 내용을 확인해 줘. 복사하거나 저장한 뒤 원하는 제작자에게 직접 전달하면 돼. 자동 접수나 결제는 없어.</p><textarea aria-label="의뢰서 내용" rows=10 id=request style="margin-top:15px"></textarea><div class=ttsBar><button class=primary id=copyBrief>의뢰서 복사</button><button id=saveBrief>TXT 저장</button></div><small id=briefStatus role=status></small>')
 $('request').value=summary
 $('copyBrief').onclick=async()=>{try{await navigator.clipboard.writeText($('request').value);$('briefStatus').textContent='복사했어. 보낼 곳에 붙여넣어 줘.'}catch{$('request').select();$('briefStatus').textContent='선택한 내용을 직접 복사해 줘.'}}
 $('saveBrief').onclick=()=>download(new Blob([$('request').value],{type:'text/plain;charset=utf-8'}),'txt')
}


// One video track, all samples in one chunk. Timescale 1000.
function packFilm(samples,w,h,avcc,song){
 const raw=x=>typeof x==='string'?new TextEncoder().encode(x):x
 const join=(...parts)=>{const a=parts.map(raw),out=new Uint8Array(a.reduce((s,b)=>s+b.length,0));let at=0;for(const b of a){out.set(b,at);at+=b.length}return out}
 const u=(...n)=>new Uint8Array(n.flatMap(x=>[x>>>24,x>>>16,x>>>8,x])),half=(...n)=>new Uint8Array(n.flatMap(x=>[x>>>8,x])),zero=n=>new Uint8Array(n)
 const box=(id,...p)=>{let b=join(...p);return join(u(8+b.length),id,b)},full=(id,...p)=>box(id,u(0),...p)
 const ft=box('ftyp','isom',u(512),'isomiso2mp41',avcc?'avc1':'vp09')
 const matrix=u(65536,0,0,0,65536,0,0,0,1073741824),len=samples.length*100
 const mv=full('mvhd',u(0,0,1000,len,65536),half(256),zero(10),matrix,zero(24),u(song?3:2))
 const tk=box('tkhd',u(7,0,0,1,0,len),zero(16),matrix,u(w*65536,h*65536))
 const md=full('mdhd',u(0,0,1000,len),half(21956,0))
 const handler=full('hdlr',u(0),'vide',zero(12),'Video',zero(1))
 const cfg=avcc?box('avcC',avcc):box('vpcC',u(16777216),[0,40,130,1,1,1,0,0])
 const entry=box(avcc?'avc1':'vp09',zero(6),half(1),zero(16),half(w,h),u(4718592,4718592,0),half(1),zero(32),half(24,65535),cfg)
 const keys=samples.flatMap((s,i)=>s.key?[i+1]:[])
 const count=samples.length
 const table=box('stbl',full('stsd',u(1),entry),full('stts',u(1,count,100)),full('stss',u(keys.length,...keys)),full('stsc',u(1,1,count,1)),full('stsz',u(0,count,...samples.map(s=>s.bytes.length))),full('stco',u(1,ft.length+8)))
 const minf=box('minf',box('vmhd',u(1),zero(8)),box('dinf',full('dref',u(1),box('url ',u(1)))),table)
 let audioTrack=zero(0),video=samples.map(s=>s.bytes)
 if(song){
 const {aac,packets,config}=song,frame=aac?1024:960,n=packets.length,offset=ft.length+8+video.reduce((sum,x)=>sum+x.length,0)
 const desc=(tag,...args)=>{const body=join(...args);return join([tag,body.length],body)}
 const spec=aac?full('esds',desc(3,half(2),[0],desc(4,[64,21,0,8,0],u(128000,96000),desc(5,config||[17,136])),desc(6,[2]))):box('dOps',[0,1],half(312),u(48000),half(0),[0])
 const audioEntry=box(aac?'mp4a':'Opus',zero(6),half(1),zero(8),half(1,16,0,0),u(48000*65536),spec)
 const tbl=box('stbl',full('stsd',u(1),audioEntry),full('stts',u(1,n,frame)),full('stsc',u(1,1,n,1)),full('stsz',u(0,n,...packets.map(p=>p.length))),full('stco',u(1,offset)))
 const info=box('minf',full('smhd',u(0)),box('dinf',full('dref',u(1),box('url ',u(1)))),tbl)
 const head=box('tkhd',u(7,0,0,2,0,len),zero(12),half(256,0),matrix,u(0,0))
 const body=box('mdia',full('mdhd',u(0,0,48000,n*frame),half(21956,0)),full('hdlr',u(0),'soun',zero(12),'Sound',zero(1)),info)
 audioTrack=box('trak',head,box('edts',full('elst',u(1,len,Math.min(Math.max(0,n*frame-len*48),aac?1024:312),65536))),body)
 video.push(...packets)
 }
 const moov=box('moov',mv,box('trak',tk,box('mdia',md,handler,minf)),audioTrack)
 return new Blob([ft,box('mdat',...video),moov],{type:'video/mp4'})
}
async function photoFilm(fmt){
 if(!window.VideoEncoder||duration()>15||(tune||mode()===2&&!muted)&&!window.AudioEncoder||!fmt.includes('mp4'))return movie(fmt)
 const samples=[],len=duration()*10
 let encoder,aborted=false,err,avcc
 modal.innerHTML='<h2>미니 영상 만드는 중</h2><p id="framesDone">사진 준비 중</p><button class="wide" id="abortFilm">제작 취소</button>'
 $('abortFilm').onclick=()=>{aborted=true;modal.close()}
 modal.oncancel=()=>{aborted=true}
 try{
 let conf
 for(const codec of ['avc1.420028','vp09.00.40.08']){
 const test={codec,width:c.width,height:c.height,bitrate:4500000,framerate:10,latencyMode:'realtime'}
 if(codec.startsWith('avc'))test.avc={format:'avc'}
 if((await VideoEncoder.isConfigSupported(test)).supported){conf=test;break}
 }
 if(!conf)throw Error()
 encoder=new VideoEncoder({output(chunk,meta){
 if(meta?.decoderConfig?.description)avcc=new Uint8Array(meta.decoderConfig.description)
 const bytes=new Uint8Array(chunk.byteLength);chunk.copyTo(bytes);samples.push({key:chunk.type==='key',bytes})
 },error:e=>err=e})
 encoder.configure(conf)
 for(let i=0;i<len;i++){
 if(aborted)return
 if(err)throw err
 t=i/10;const el=media[mediaIndex()].el
 if(el.videoWidth){let pos=(t%(pace||duration()/Math.max(5,media.length)))%(el.duration||1)
 if(Math.abs(pos-el.currentTime)>.01)await new Promise((ok,bad)=>{let timer=setTimeout(bad,3000);el.addEventListener('seeked',()=>{clearTimeout(timer);ok()},{once:true});el.currentTime=pos})}
 if(aborted)return
 draw()
 const f=new VideoFrame(c,{timestamp:i*100000,duration:100000})
 try{encoder.encode(f,{keyFrame:i%10===0})}finally{f.close()}
 if(i%5===4){await encoder.flush();if(aborted)return;$('framesDone').textContent=(i+1)+' / '+len;await new Promise(r=>setTimeout(r,0))}
 }
 if(samples.length!==len||conf.avc&&!avcc)throw Error()
 const song=(tune||mode()===2)&&!muted?await encodeAudio():null;if(aborted)return;const file=packFilm(samples,c.width,c.height,avcc,song)
 modal.oncancel=null
 popup('미니 영상이 준비됐어','<p>'+media.length+'컷 · '+duration()+'초 · '+(song?'소리 포함':'무음')+'</p><button id="get" class="wide primary">영상 다운로드</button>')
 $('get').onclick=()=>download(file,'mp4')
 }catch{if(!aborted){modal.oncancel=null;seek(0);return movie(fmt)}}
 finally{if(encoder&&encoder.state!=='closed')encoder.close();if(!rec&&!aborted){modal.oncancel=null;seek(0)}}
}


function framing(w,h,H,p,u){
 const k=p.m==='in'?u:p.m==='out'?1-u:0
 const r=Math.max(1080/w,H/h)*p.z*(1+k*(p.auto?.065:.18))
 const W=Math.max(1080,w*r),hh=Math.max(H,h*r)
 return {w:W,h:hh,x:(1080-W)*p.x,y:(H-hh)*p.y}
}
function guideLayout(){
 const rect=c.getBoundingClientRect(),host=$('picture').getBoundingClientRect()
 const w=Math.min(rect.width,rect.height*1080/c.height),h=w*c.height/1080
 Object.assign($('bounds').style,{left:rect.left-host.left+(rect.width-w)/2+'px',top:rect.top-host.top+(rect.height-h)/2+'px',width:w+'px',height:h+'px'})
}
const baseView=()=>({x:.5,y:.5,z:1,m:'in',auto:true})
let subtitleY=.82,dragView=null,changes=[],activeShot,framingOpen=false
function currentShot(){return media[mediaIndex()]}
function rememberView(){
 let item=currentShot()
 changes.push({item,view:{...(item?.view||baseView())},y:subtitleY})
 if(changes.length>30)changes.shift()
}
function updateView(){
 let item=currentShot(),p=item?.view||baseView()
 activeShot=item
 $('shotNo').textContent=item?(mediaIndex()+1)+'번 컷':'컷 없음'
 $('scaleShot').value=p.z;$('zoomLabel').textContent=Math.round(p.z*100)+'%'
 $('motionShot').value=p.auto?'auto':p.m
 $('subY').value=subtitleY
 $('undoShot').disabled=!changes.length
 $('frameTools').disabled=!item
 $('scaleShot').disabled=$('motionShot').disabled=!item
 $('subY').disabled=$('cutStyle').value==='plain'
 $('bounds').classList.toggle('adjust',framingOpen&&!playing&&!!item)
}
function changeView(patch){
 const item=currentShot();if(!item)return
 item.view={...(item.view||baseView()),...patch};draw();updateView()
}
function mountTools(){
 $('picture').insertAdjacentHTML('beforeend','<div id="bounds"><div class="safe"></div></div>')
 $('stage').insertAdjacentHTML('beforeend',`
<style>
#stage{min-width:0}
#bounds{position:absolute;pointer-events:none}
#bounds.adjust{touch-action:none;pointer-events:auto;cursor:move}
#bounds .safe{display:none;position:absolute;inset:10% 15% 20% 10%;border:1px dashed #ffe68f;box-shadow:0 0 0 1px #19140040}
#bounds.guides .safe{display:block}
#grade{background:#242320;padding:10px 14px 15px;border-top:1px solid #ffffff24;color:#fff}
#grade .rail{display:flex;gap:6px;align-items:center;justify-content:space-between}
#grade button,#grade select{border:1px solid #ffffff26;background:#373632;color:white;font-size:13px;border-radius:10px;padding:8px 10px;min-height:40px;margin:0}
#grade button[aria-pressed=true]{color:#29170e;background:#ffb490}
#grade button:disabled{opacity:.4}
#grade small,#grade output{font-size:12px;color:#ffbc9c}
#grade select{appearance:auto;flex:1;min-width:0;width:auto}
#grade input{flex:1;width:80px;accent-color:#ff905f;background:none;padding:0;margin:0}
#grade label{font-size:13px;color:white;margin:0}
#toolsBody{display:grid;gap:8px;margin-top:10px}
#grade p{font-size:12px;color:#ddd5ce;margin:2px 0}
@media(max-width:390px){#grade button{padding:7px;font-size:12px}#grade{padding:8px}}
</style>
<div id="grade"><div class="rail"><small id="shotNo"></small><button id="frameTools" aria-pressed="false">구도 · 자막</button><button id="guideSwitch" aria-pressed="false">안전 영역</button><button id="undoShot" disabled>되돌리기</button></div>
<div id="toolsBody" hidden>
<div class="rail"><label for="scaleShot">확대</label><input id="scaleShot" type="range" min="1" max="2.2" step=".01"><output id="zoomLabel"></output><button id="centerShot">컷 초기화</button></div>
<div class="rail"><select id="motionShot" aria-label="컷 움직임"><option value="auto">기본 움직임</option><option value="still">고정</option><option value="in">줌 인</option><option value="out">줌 아웃</option></select><select id="subY" aria-label="전체 자막 위치"><option value=".82">자막 하단</option><option value=".72">자막 여백 넓게</option><option value=".56">자막 중앙</option></select></div>
<p>화면을 끌어 구도를 맞춰 봐. 자막 위치는 전체에 적용돼.</p>
</div><p id="guideNote" hidden>점선은 게시용 여백 예시야. 저장 파일에는 보이지 않아.</p></div>`)
 for(let o of $('subY').options)o.value=String(+o.value)
 new ResizeObserver(guideLayout).observe(c)
 new ResizeObserver(guideLayout).observe($('picture'))
 $('guideSwitch').onclick=e=>{
 const on=$('bounds').classList.toggle('guides');e.currentTarget.setAttribute('aria-pressed',on);$('guideNote').hidden=!on;guideLayout()
 }
 $('frameTools').onclick=e=>{
 pause();framingOpen=!framingOpen;e.currentTarget.setAttribute('aria-pressed',framingOpen);$('toolsBody').hidden=!framingOpen;buttons();updateView();guideLayout()
 }
 $('centerShot').onclick=()=>{pause();rememberView();changeView(baseView())}
 $('undoShot').onclick=()=>{
 pause();const old=changes.pop();if(!old)return
 if(media.includes(old.item)){old.item.view=old.view;seek(media.indexOf(old.item)*(pace||duration()/Math.max(5,media.length))+.001)}
 subtitleY=old.y;draw();updateView()
 }
 $('subY').onchange=e=>{const val=+e.target.value;pause();rememberView();subtitleY=val;draw();updateView()}
 $('motionShot').onchange=e=>{const val=e.target.value;pause();rememberView();changeView({m:val==='auto'?'in':val,auto:val==='auto'})}
 let sliding=false
 $('scaleShot').oninput=e=>{const val=+e.target.value;pause();if(!sliding)rememberView();sliding=true;changeView({z:val})}
 $('scaleShot').onchange=$('scaleShot').onblur=()=>sliding=false
 const layer=$('bounds')
 layer.onpointerdown=e=>{
 if(!currentShot()||!e.isPrimary)return
 const el=currentShot().el,p=currentShot().view||baseView()
 const f=framing(el.naturalWidth||el.videoWidth,el.naturalHeight||el.videoHeight,c.height,p,shotPhase())
 dragView={x:e.clientX,y:e.clientY,p,f,id:e.pointerId};layer.setPointerCapture(e.pointerId);rememberView()
 }
 layer.onpointermove=e=>{
 if(!dragView||dragView.id!==e.pointerId)return
 const {x,y,p,f}=dragView,clamp=v=>Math.max(0,Math.min(1,v))
 changeView({x:f.w>1080?clamp(p.x-(e.clientX-x)*1080/layer.clientWidth/(f.w-1080)):p.x,y:f.h>c.height?clamp(p.y-(e.clientY-y)*c.height/layer.clientHeight/(f.h-c.height)):p.y})
 }
 layer.onlostpointercapture=()=>dragView=null
 $('cutStyle').addEventListener('change',updateView)
 updateView()
}
function shotPhase(){
 const span=pace||duration()/Math.max(5,media.length)
 return t>=duration()?1:(t%span)/span
}
document.addEventListener('DOMContentLoaded',mountTools)
