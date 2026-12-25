let pace=0,look=0,tune=0,pin=null,mix=null,source,ac,shown
const fx=['none','saturate(1.16) contrast(1.06)','sepia(.36) saturate(.9)','contrast(1.23) saturate(.8)']
const grid=document.querySelector('#studio .grid'),panes=[$('form'),$('preview'),grid.querySelector('.output')]
const choices=(key,arr)=>arr.map((n,i)=>'<button data-'+key+'="'+i+'">'+n+'</button>').join('')
grid.insertAdjacentHTML('afterbegin',`
<article id="stage"><div id="picture"><button id="overlay" aria-label="미리보기 재생" onclick="toggle()">${icon('play')}</button><small>● &nbsp; MATCUT &nbsp; / &nbsp; 03</small></div><div id="transport"></div></article>
<article id="desk">
<div class="row between"><h2>오늘의 한 컷</h2><b id="stats"></b></div>
<div id="shoot"><button id="camera" class="primary"><svg viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="2"><rect x="2" y="6" width="20" height="15" rx="4"/><circle cx="12" cy="13" r="4"/><path d="M7 6l2-3h6l2 3"/></svg>1초 촬영</button><button onclick="$('files').click()">＋ 앨범에서 선택</button></div>
<div class="row between" id="timeline"><b>타임라인</b></div>
<div id="filmCuts"></div>
<div class="options"><b>컷 길이</b>${choices('pace',['전체','1초','2초','3초'])}</div>
<div id="total" class="row"></div>
<div id="looks">${choices('look',['원본','필름','빈티지','시네마'])}</div>
<div class="options"><b>음악</b>${choices('music',['없음','산책','선셋'])}</div>
<div class="options" id="capt"><b>자막</b></div><small id="hint"></small></article>
<article id="more"><div id="sections">${choices('pane',['맛집 정보','내레이션','대본 · 자막'])}</div></article>`)
$('picture').prepend(c);$('transport').append($('progress'),grid.querySelector('.controls'))
$('timeline').append($('arrange'));$('filmCuts').append($('strip'));$('total').append($('length'),$('ratio'));$('capt').append($('cutStyle'))
$('cutPanel').hidden=true;$('preview').firstElementChild.remove()
$('form').querySelector('label[for=files]').parentElement.hidden=true
$('fields').insertAdjacentHTML('afterend','<label for="visit">방문 날짜</label><input type="date" id="visit"><div class="row wrap" style="margin:10px 0"><button id="loc">현재 위치 기록</button><button id="unpin">위치 지우기</button></div><small id="pinNote" role="status"></small>')
$('more').append(...panes)
function mark(key,val){for(let b of $$('[data-'+key+']'))b.setAttribute('aria-pressed',String(+b.dataset[key]===val))}
function pane(i){panes.forEach((el,j)=>el.hidden=i!==j);mark('pane',i)}
$$('[data-pane]').forEach((b,i)=>b.onclick=()=>pane(i));pane(0)
function back(el){
 if(shown===el)return;shown=el
 $('stage').style.setProperty('--photo',el.naturalWidth?'url("'+el.src+'")':'none')
 $('looks').style.setProperty('--photo',el.naturalWidth?'url("'+el.src+'")':'url(0.jpg)')
}
function addLen(n){if(![...$('length').options].some(o=>+o.value===n))$('length').add(new Option(n+'초',n))}
function fit(){
 const n=media.length
 if(pace&&n){
 let len=pace*n
 if(len>60){len=60;pace=0;toast('60초 안에 모든 컷을 나눠 담았어.')}
 addLen(len);$('length').value=len;$('progress').max=len;if(data)render()
 }
 mark('look',look);mark('music',tune);mark('pace',pace)
 $('stats').textContent=n+'컷 · '+duration()+'초'
 $('hint').textContent=pace?'컷마다 '+pace+'초 · '+(tune?'음악 박자에 맞춰 전환':'사진을 누르면 해당 컷으로 이동'):'전체 길이 기준 · 5컷 미만이면 장면 반복'
}
function autoFilm(){
 if(sample&&values().every((v,i)=>v===example[i])){
 labels.forEach((_,i)=>$('f'+i).value='');sample=false;recordId=null;miniLines=null;title();data=compose();render()
 }
 clearDemoTrack()
 if(!track){$('voice').selectedIndex=0;voiceInfo();pace=pace||1}
 if(!values()[0])$('cutStyle').value='plain';buttons()
}
$$('[data-pace]').forEach((b,i)=>b.onclick=()=>{
 if(!i){$('length').onchange();$('length').focus();return}
 if(!media.length||i*media.length>60)return toast(media.length?'60초 이하로 선택해 줘.':'사진이나 영상을 먼저 추가해 줘.')
 pause();clearDemoTrack();pace=i;fit();cutInfo();seek(0)
 if(mode()===2&&audio.duration>duration())toast('내레이션보다 짧아. 전체 길이를 늘려 줘.')
})
$$('[data-look]').forEach((b,i)=>{b.insertAdjacentHTML('afterbegin','<span></span>');b.onclick=()=>{look=i;mark('look',i);draw()}})
$$('[data-music]').forEach((b,i)=>b.onclick=()=>{tune=i;if(i){muted=false;audio.muted=false}fit();buttons();stopMusic();if(playing)music();else if(i&&media.length)toggle()})
function score(){
 const rate=48000,pcm=new Float32Array(8*rate)
 const notes=tune===1?[60,64,67,71,57,64,67,72,53,60,64,69,55,62,65,71]:[50,57,65,69,55,62,65,69,48,55,64,67,57,64,67,72]
 notes.forEach((pitch,i)=>{
 const f=440*2**((pitch-69)/12)
 for(let j=0;j<rate*1.5;j++){
 const s=j/rate,ph=6.2831853*f*s,k=(i*rate/2+j)%pcm.length
 pcm[k]+=.27*Math.min(1,s*180)*Math.exp(-s*(tune===1?6:3.8))*(Math.sin(ph)+.18*Math.sin(2*ph))
 if(i%2===0)pcm[k]+=.24*Math.exp(-s*22)*Math.sin(6.2831853*(64*s+1-Math.exp(-s*38)))
 if(tune===1&&i%2)pcm[k]+=.048*Math.exp(-s*60)*Math.sin(j*j*.007)
 }
 })
 return pcm
}
function stopMusic(){if(source){source.stop();source.disconnect();source=null}}
function music(){
 if(!tune||muted)return
 try{
 const ctx=mix?.context||(ac??=new AudioContext());ctx.resume()
 const buf=ctx.createBuffer(1,384000,48000);buf.getChannelData(0).set(score())
 const gain=ctx.createGain();gain.gain.value=mode()===2&&!muted?.32:.73;gain.connect(mix||ctx.destination)
 source=ctx.createBufferSource();source.buffer=buf;source.loop=true;source.connect(gain);source.onended=()=>gain.disconnect();source.start(0,t%8)
 }catch{toast('이 기기에서 음악을 시작할 수 없어.')}
}
async function encodeAudio(){
 const pcm=new Float32Array(duration()*48000),voice=mode()===2&&!muted
 if(tune){const loop=score();for(let i=0;i<pcm.length;i++)pcm[i]=loop[i%loop.length]*(voice?.32:.73)*Math.min(1,(pcm.length-i)/5000)}
 if(voice){
 const clip=await new OfflineAudioContext(1,pcm.length,48000).decodeAudioData(await track.arrayBuffer())
 for(let i=0;i<clip.numberOfChannels;i++){let ch=clip.getChannelData(i);for(let j=0;j<Math.min(ch.length,pcm.length);j++)pcm[j]+=ch[j]/clip.numberOfChannels}
 }
 let err,config
 const packets=[],cfg={codec:'mp4a.40.2',sampleRate:48000,numberOfChannels:1,bitrate:96000}
 const aac=(await AudioEncoder.isConfigSupported(cfg)).supported
 if(!aac)cfg.codec='opus'
 const encoder=new AudioEncoder({output(chunk,meta){
 if(meta?.decoderConfig?.description)config=new Uint8Array(meta.decoderConfig.description)
 const bytes=new Uint8Array(chunk.byteLength);chunk.copyTo(bytes);packets.push(bytes)
 },error:e=>err=e})
 try{encoder.configure(cfg)
 for(let i=0;i<pcm.length;i+=4800){
 const f=new AudioData({format:'f32',sampleRate:48000,numberOfChannels:1,numberOfFrames:4800,timestamp:i/48000*1e6,data:pcm.subarray(i,i+4800)})
 try{encoder.encode(f)}finally{f.close()}
 }
 await encoder.flush();if(err||!packets.length)throw Error();return {aac,config,packets}
 }finally{if(encoder.state!=='closed')encoder.close()}
}
$('camera').onclick=async()=>{
 pause()
 popup('1초 촬영','<video autoplay muted playsinline id="finder" style="width:100%;max-height:54dvh"></video><p id="notice">카메라를 허용해 줘. 소리는 녹음하지 않아.</p><button disabled class="wide primary" id="shootOne">1초 찍기</button><button id="nativeBtn" class="wide">기본 카메라로 찍기</button><input type=file id="native" capture=environment accept="video/*" hidden>')
 let stream,writer,closed=false
 const view=$('finder'),msg=$('notice'),b=$('shootOne'),native=$('native')
 function close(){closed=true;stream?.getTracks().forEach(x=>x.stop());view.srcObject=null;window.removeEventListener('pagehide',close)}
 modal.addEventListener('close',close,{once:true});window.addEventListener('pagehide',close)
 $('nativeBtn').onclick=()=>{modal.close();native.click()}
 native.onchange=()=>{if(native.files.length)loadMedia([...native.files],demo,true)}
 try{
 if(!window.MediaRecorder)throw Error()
 stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false})
 if(closed){close();return}
 view.srcObject=stream;await view.play();b.disabled=false;msg.textContent='한 번 누르면 1초가 담겨. 다 찍으면 ×를 눌러 줘.'
 b.onclick=()=>{
 if(b.disabled||closed)return
 b.disabled=true;b.textContent='촬영 중…';const parts=[]
 function done(){b.disabled=false;b.textContent='1초 더 찍기'}
 try{
 writer=new MediaRecorder(stream);writer.ondataavailable=e=>{if(e.data.size)parts.push(e.data)}
 writer.onstop=async()=>{
 if(closed)return
 try{
 const type=writer.mimeType||parts[0]?.type||'video/mp4',before=demo?0:media.length
 if(!parts.length)throw Error()
 await loadMedia([new File(parts,'clip'+Date.now()+(type.includes('mp4')?'.mp4':'.webm'),{type})],demo,true)
 msg.textContent=media.length>before?media.length+'컷 담았어.':'영상을 읽을 수 없어.'
 }catch{msg.textContent='다시 찍어 줘.'}finally{done()}
 }
 writer.start();setTimeout(()=>{if(writer.state==='recording')writer.stop()},1000)
 }catch{done();msg.textContent='기본 카메라를 이용해 줘.'}
 }
 }catch{close();view.hidden=b.hidden=true;msg.textContent='카메라를 사용할 수 없어. 권한을 확인하거나 기본 카메라로 촬영해 줘.'}
}
let geoId=0
function pinInfo(){geoId++;$('loc').disabled=false;$('unpin').hidden=!pin;$('pinNote').textContent=pin?'선택한 위치는 맛집 저장을 누르면 이 기기에 기록돼.':'위치 기록은 선택 사항이야.'}
$('unpin').onclick=()=>{pin=null;pinInfo()}
$('loc').onclick=()=>{
 if(!navigator.geolocation)return toast('이 브라우저에서는 현재 위치를 지원하지 않아.')
 const id=++geoId;$('loc').disabled=true;$('pinNote').textContent='확인 중…'
 navigator.geolocation.getCurrentPosition(p=>{if(id===geoId){pin=[p.coords.latitude,p.coords.longitude];pinInfo()}},()=>{if(id===geoId){pinInfo();$('pinNote').textContent='위치 권한을 확인해 줘.'}},{timeout:9000})
}
function journal(items){
 const el=document.createElement('article')
 $('list').querySelector('.title').after(el)
 el.innerHTML='<div class="row wrap"><button id="cal">방문 달력</button><button id="mapBtn">맛집 지도</button><button id="allVisits">전체</button></div><div id="diary"></div>'
 const body=$('diary'),m=new Date();m.setDate(1)
 const filter=key=>$$('#list article.record').slice(0,items.length).forEach((a,i)=>a.hidden=!!key&&items[i].visit!==key)
 function calendar(key){
 filter(key)
 const y=m.getFullYear(),mo=m.getMonth()
 body.innerHTML='<div class="row between"><button aria-label="이전 달">‹</button><b>'+y+'년 '+(mo+1)+'월</b><button aria-label="다음 달">›</button></div><div class="days"></div>'
 body.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{m.setMonth(mo+(i?1:-1));calendar()})
 const days=body.lastChild
 for(const d of '일월화수목금토'){let x=document.createElement('small');x.textContent=d;days.append(x)}
 for(let i=0;i<m.getDay();i++)days.append(document.createElement('span'))
 for(let day=1;day<=new Date(y,mo+1,0).getDate();day++){
 const date=[y,String(mo+1).padStart(2,'0'),String(day).padStart(2,'0')].join('-')
 const n=items.filter(x=>x.visit===date).length,b=document.createElement('button')
 b.disabled=!n;b.textContent=day+(n?'·'+n:'');b.ariaLabel=date+' 방문 '+n+'곳';b.setAttribute('aria-pressed',String(key===date));b.onclick=()=>calendar(key===date?null:date);days.append(b)
 }
 body.append(key?key+' 방문 기록':'방문 날짜를 저장한 맛집이 표시돼.')
 }
 $('cal').onclick=()=>calendar()
 $('allVisits').onclick=()=>{filter();body.replaceChildren()}
 $('mapBtn').onclick=()=>{
 filter();body.replaceChildren()
 const pins=items.filter(x=>x.pin?.length===2&&x.pin.every(Number.isFinite))
 if(pins.length){
 const b=document.createElement('button');b.textContent='OpenStreetMap 지도 열기 · '+pins.length+'곳';body.append(b)
 b.onclick=()=>{const panel=document.createElement('div');b.replaceWith(panel);mapPins(panel,pins)}
 }else body.append('매장에서 현재 위치를 기록하고 맛집을 저장하면 핀으로 볼 수 있어.')
 items.forEach(x=>{const a=document.createElement('a');a.textContent=x.fields[0]+' · 네이버 지도 검색 ↗';a.target='_blank';a.rel='noopener noreferrer';a.href='https://map.naver.com/p/search/'+encodeURIComponent([x.fields[4],x.fields[0]].join(' ').trim());body.append(a)})
 }
}
function mapPins(el,pins){
 el.innerHTML='<div class="mapbox"></div><div class="row"><button>−</button><button>＋</button><select aria-label="지도 중심"></select></div><small></small>'
 const box=el.firstChild,sel=el.querySelector('select')
 pins.forEach((x,i)=>sel.add(new Option((i+1)+'. '+x.fields[0],i)))
 let z=12
 function pos([lat,lon]){let n=256*2**z;return [n*(lon+180)/360,n*(1-Math.asinh(Math.tan(Math.max(-85,Math.min(85,lat))*Math.PI/180))/Math.PI)/2]}
 function paint(){
 box.replaceChildren();el.lastChild.textContent=''
 const [x,y]=pos(pins[+sel.value].pin),left=x-box.clientWidth/2,top=y-145
 for(let i=Math.floor(left/256);i*256<left+box.clientWidth;i++)for(let j=Math.floor(top/256);j*256<top+290;j++){
 const im=new Image();im.style.cssText='position:absolute;width:256px;height:256px;left:'+Math.round(i*256-left)+'px;top:'+Math.round(j*256-top)+'px'
 im.src='https://tile.openstreetmap.org/'+z+'/'+((i+2**z)%2**z)+'/'+j+'.png';im.onerror=()=>{if(im.isConnected)el.lastChild.textContent='지도를 불러올 수 없어. 아래 검색을 이용해 줘.'};box.append(im)
 }
 pins.forEach((p,i)=>{const [a,b]=pos(p.pin),btn=document.createElement('button');btn.textContent=i+1;btn.ariaLabel=p.fields[0];btn.style.left=(a-left)+'px';btn.style.top=(b-top)+'px';btn.onclick=()=>{sel.value=i;paint()};box.append(btn)})
 box.insertAdjacentHTML('beforeend','<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a>')
 }
 el.querySelectorAll('.row button').forEach((b,i)=>b.onclick=()=>{z=Math.max(2,Math.min(18,z+(i?1:-1)));paint()});sel.onchange=paint;paint()
}
