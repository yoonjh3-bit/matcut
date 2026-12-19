const archiveKey='mffs_archive_v12'
function archiveRows(){let rows=JSON.parse(localStorage.getItem(archiveKey)||'[]');if(!Array.isArray(rows))throw Error('맛집 목록을 읽을 수 없어.');return rows}
function mergeRestaurant(item){
 const rows=archiveRows(),[name,menu,taste,mood,region,price,review]=item.fields
 const prev=rows.find(x=>x.id===item.id)||rows.find(x=>x.name===name&&x.region===region&&!x.quick)
 const row={status:'방문 전',category:'',source:'',...prev,id:item.id,name,menu,taste,mood,region,price,review,note:[taste,mood,review].filter(Boolean).join(' · '),quick:true,at:item.at}
 localStorage.setItem(archiveKey,JSON.stringify([row,...rows.filter(x=>x!==prev)]))
}
function joinRestaurants(items){
 let result=new Map(items.map(x=>[x.id,x]))
 for(let r of archiveRows()){
 let x=result.get(r.id)
 if(x&&x.at>r.at)continue
 let fields=[r.name,r.menu,r.taste||r.note,r.mood,r.region,r.price,r.review].map(s=>String(s||''))
 result.set(r.id,{media:[],history:0,sample:false,...x,id:r.id,at:r.at||x?.at||0,fields,data:x&&JSON.stringify(fields)===JSON.stringify(x.fields)?x.data:null})
 }
 return Array.from(result.values()).sort((a,b)=>b.at-a.at)
}
function exchange(store,action,key,value){
 return new Promise((resolve,reject)=>{
 let req=indexedDB.open('matcut',1)
 req.onupgradeneeded=()=>req.result.createObjectStore('items')
 req.onerror=()=>reject(req.error)
 req.onsuccess=()=>{let d=req.result,tx=d.transaction(store,'readwrite'),target=tx.objectStore(store),op=action==='put'?target.put(value,key):target[action](key);tx.oncomplete=()=>{d.close();resolve(op.result)};tx.onabort=()=>reject(tx.error)}
 })
}
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{})

const speakingStyles=[
 ['natural','자연스러운 톤','친구에게 말하듯 부드럽게'],
 ['news','아나운서 톤','또렷한 강세와 단정한 끝맺음'],
 ['warm','감성 톤','낮은 음높이와 여유 있는 호흡'],
 ['lively','쇼츠 톤','밝은 억양과 빠른 전개']
]
function freeNarration(script,apply,advanced=false){
 const dialog=document.createElement('dialog')
 dialog.className='ttsFlow'
 dialog.innerHTML=`<div class="ttsTop"><h2>한국어 AI 내레이션</h2><button type="button" aria-label="닫기">✕</button></div>
 <p>톤을 고르고 같은 문장으로 비교해 봐. 한 화자의 억양과 강세, 호흡을 바꿔 들려줘.</p>
 <div class="toneGrid" role="group" aria-label="내레이션 톤">${speakingStyles.map(([id,label,desc])=>`<button class="toneCard" data-style="${id}" type="button" aria-label="${label}" aria-pressed="false"><strong>${label}</strong><span>${desc}</span></button>`).join('')}</div>
 <button type="button" class="listenTone"></button><audio class="toneSample" preload="none"></audio>
 <label>음성용 대본</label><textarea aria-label="음성용 대본" rows="5" maxlength="900"></textarea>
 <div class="ttsTop"><small class="total"></small><button type="button" class="copyOnly">대본 복사</button></div>
 <label class="ttsTop">말하기 속도<select aria-label="말하기 속도"><option value="0.88">느리게 · 0.88배</option><option value="1" selected>기본 · 1배</option><option value="1.14">빠르게 · 1.14배</option></select></label>
 <button type="button" class="synth">음성만들기</button>
 <p role="status" class="copyState"></p>
 <div class="voiceResult" hidden><audio controls playsinline></audio><div class="ttsActions"><a download="맛컷_내레이션.wav">WAV 저장</a><button type="button" class="applyNow">${advanced?'음성 파일로 사용':'영상에 적용'}</button></div></div>
 <small>첫 합성 시 약 50MB 다운로드 · 대본은 기기에서 처리</small><br><small>Ppaso-TTS · akamotaco / 132262b · <a class="license" href="licenses.txt" target="_blank" rel="noopener">라이선스</a></small>`
 document.body.append(dialog)
 const get=s=>dialog.querySelector(s),field=get('textarea'),msg=get('.copyState'),result=get('.voiceResult'),player=get('.voiceResult audio'),speed=get('select'),make=get('.synth'),use=get('.applyNow')
 let worker,file,url,timer,busy=false
 const cards=[...dialog.querySelectorAll('.toneCard')],listen=get('.listenTone'),sampleAudio=get('.toneSample')
 let current='natural'
 try{current=localStorage.getItem('matcut-tone')||current}catch{}
 let style=speakingStyles.find(t=>t[0]===current)||speakingStyles[0]
 const label=()=>style[1]
 function syncTone(){
 cards.forEach(card=>card.setAttribute('aria-pressed',String(card.dataset.style===style[0])))
 listen.textContent=sampleAudio.paused?'▶  '+label()+' 미리듣기':'Ⅱ  예시 멈추기'
 }
 function preview(){
 if(!sampleAudio.paused){sampleAudio.pause();return}
 player.pause();sampleAudio.src=''+style[0]+'.mp3'
 sampleAudio.play().catch(e=>{if(e.name!=='AbortError')msg.textContent='예시를 불러오지 못했어. 연결을 확인해 줘.'})
 }
 sampleAudio.onplay=sampleAudio.onpause=sampleAudio.onended=syncTone
 player.onplay=()=>sampleAudio.pause()
 listen.onclick=preview
 cards.forEach((card,i)=>card.onclick=()=>{
 if(busy)return
 const resume=!sampleAudio.paused
 sampleAudio.pause()
 if(style!==speakingStyles[i]){style=speakingStyles[i];reset()}
 try{localStorage.setItem('matcut-tone',style[0])}catch{}
 syncTone();if(resume)preview()
 })
 syncTone()
 field.value=script.trim()
 function stop(release=true){busy=false;clearTimeout(timer);if(release){worker?.terminate();worker=null}cards.forEach(b=>b.disabled=false);listen.disabled=false;make.textContent='음성만들기';field.readOnly=false;speed.disabled=false}
 function reset(){player.pause();if(url)URL.revokeObjectURL(url);url=null;file=null;result.hidden=true;get('.total').textContent=field.value.length+'자';msg.textContent='고유명사는 발음대로 적으면 더 정확해.'}
 field.oninput=speed.onchange=reset;reset()
 get('button').onclick=()=>dialog.close()
 dialog.onclose=()=>{sampleAudio.pause();stop();reset();dialog.remove()}
 get('.copyOnly').onclick=async()=>{try{await navigator.clipboard.writeText(field.value);msg.textContent='대본을 복사했어.'}catch{field.select();msg.textContent='선택한 대본을 직접 복사해 줘.'}}
 function fail(err){stop();msg.textContent='합성 실패 · '+err+' 다시 시도하거나 음성 파일을 불러와 줘.'}
 make.onclick=()=>{sampleAudio.pause();
 if(busy){stop();msg.textContent='합성을 취소했어.';return}
 if(!field.value.trim()||field.value.length>900){msg.textContent='대본을 1~900자로 입력해 줘.';return}
 reset()
 try{
 busy=true;cards.forEach(b=>b.disabled=true);listen.disabled=true;worker??=new Worker('voice-worker.js?v=24')
 make.textContent='합성 취소';field.readOnly=true;speed.disabled=true;msg.textContent='음성 모델을 불러오는 중이야.'
 timer=setTimeout(()=>fail('처리 시간을 초과했어.'),180000)
 worker.onerror=e=>fail(e.message||'기기에서 음성 엔진을 시작하지 못했어.')
 worker.onmessage=({data:d})=>{
 if(d.error)return fail(d.error)
 if(d.status){msg.textContent=d.status;return}
 if(!d.wav)return
 stop(false)
 file=new File([d.wav],'맛컷_'+label().replaceAll(' ','')+'.wav',{type:'audio/wav'})
 url=URL.createObjectURL(file);player.src=url;get('[download]').href=url;get('[download]').download=file.name;result.hidden=false
 let seconds=(file.size-44)/44100
 msg.textContent=label()+' 생성 완료 · '+seconds.toFixed(1)+'초'+(!advanced&&seconds>duration()?' · 영상보다 길어. 속도를 높이거나 영상 길이를 늘려 줘.':' · 재생해서 발음을 확인해 줘.')
 result.scrollIntoView({block:'nearest'})
 }
 worker.postMessage({text:field.value,rate:+speed.value,style:style[0]})
 }catch(e){fail(e.message)}
 }
 use.onclick=async()=>{if(!file)return;player.pause();use.disabled=true
 try{await apply(file,field.value);dialog.close()}catch(e){msg.textContent='적용 실패 · '+e.message}finally{use.disabled=false}}
 dialog.showModal();get('button').focus({preventScroll:true});dialog.scrollTop=0
}
