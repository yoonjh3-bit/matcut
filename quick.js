function projectSnapshot(){
 const id=crypto.randomUUID()
 return {...purposeFields(),id,history:1,fields:values(),cutStyle:$('cutStyle').value,miniLines:miniLines?.slice(),media:media.map(m=>m.f),track,voice:mode(),ratio:$('ratio').selectedIndex,duration:duration(),data:structuredClone(data),sample,at:Date.now(),muted}
}
async function goPro(action='home'){
 pause()
 if(action==='edit'&&!media.length)return toast('사진이나 영상을 추가해 줘.')
 const x=projectSnapshot()
 try{
 if(action==='edit'&&!x.fields[0])return toast('상호명을 입력해 줘.')
 if(action==='edit'&&mode()===2&&(!track||!Number.isFinite(audio.duration)))return toast('재생 가능한 음성 파일을 선택해 줘.')
 if(action==='edit'&&mode()===2&&!muted&&audio.duration>duration())return toast('내레이션보다 긴 영상 길이를 선택해 줘.')
 if(action==='edit')await exchange('items','put',x.id,x)
 
 x.recordId=recordId;x.history=2
 const previous=sessionStorage.getItem('quickDraft')
 await exchange('items','put','draft-'+x.id,x)
 sessionStorage.setItem('quickDraft','draft-'+x.id)
 if(previous)await exchange('items','delete',previous)
 for(const old of await db('getAll'))if(old.history===0&&!archiveRows().some(r=>r.id===old.id))mergeRestaurant(old)
 location.href='./editor.html#'+action
 }catch(e){toast('편집 내용을 저장할 수 없어. 기기 저장 공간을 확인해 줘.')}
}
async function loadQuick(){
 const key=sessionStorage.getItem('quickDraft')
 try{
 let x=key&&await exchange('items','get',key)
 if(x){await restore(x);recordId=x.recordId;muted=!!x.muted;buttons()}else restore()
 if(location.hash==='#history')page(2)
 if(location.hash==='#restaurants')page(1)
 }catch{restore();toast('직전 편집 내용을 복원하지 못했어.')}
}
function installGuide(){
 popup('맛컷 스튜디오 2.0','<h3>아이폰 홈 화면에 설치</h3><p>Safari에서 이 사이트를 연 뒤 공유 메뉴에서 <b>홈 화면에 추가</b>를 선택해 줘. ‘웹 앱으로 열기’가 보이면 켜고 추가하면 돼.</p><button class=wide id=siteLink>사이트 주소 복사</button><h3>컴퓨터와 안드로이드</h3><p>Chrome 또는 Edge에서 브라우저 메뉴의 설치 항목을 이용해 줘. 설치 메뉴가 없으면 이 주소로 계속 사용할 수 있어.</p><h3>기록 옮기기</h3><p>저장소는 기기와 브라우저별로 분리될 수 있어. 맛집 목록에서 기존 v1.5의 JSON을 가져올 수 있어. 사진·영상과 편집 프로젝트는 이 기기에만 저장돼.</p>')
 $('siteLink').onclick=()=>copyText(new URL('./',location.href).href)
}
function toolsForList(k){
 let bar=document.createElement('div');bar.className='row wrap';bar.style.marginBottom='18px'
 if(k===1){
 bar.innerHTML='<button id=loadJson>맛집 JSON 가져오기</button><button id=saveJson>목록 다운로드</button><input type=file accept=".json,application/json" hidden id=jsonFile><button onclick="goPro(\'archive\')">맛집 상세 관리</button>'
 $('list').querySelector('.title').after(bar)
 $('saveJson').onclick=async()=>{
 const rows=archiveRows(),old=(await db('getAll')).filter(x=>x.history===0)
 for(let x of old)if(!rows.some(r=>r.id===x.id))mergeRestaurant(x)
 download(new Blob([JSON.stringify(archiveRows(),null,2)],{type:'application/json'}),'json')
 }
 $('loadJson').onclick=()=>$('jsonFile').click()
 $('jsonFile').onchange=async e=>{
 try{
 const a=JSON.parse(await e.target.files[0].text()),rows=archiveRows();let count=0
 if(!Array.isArray(a))throw Error()
 for(let r of a){
 if(typeof r?.name!=='string'||!r.name.trim())throw Error()
 let x={id:crypto.randomUUID(),at:Date.now()}
 for(let k of ['name','region','category','menu','price','status','note','source','taste','mood','review'])x[k]=typeof r[k]==='string'?r[k].trim():''
 if(rows.some(y=>y.name===x.name&&y.region===x.region))continue
 rows.push(x);count++
 }
 localStorage.setItem(archiveKey,JSON.stringify(rows));await page(1);toast(count+'곳 추가 · 중복 '+(a.length-count)+'곳 제외')
 }catch{toast('맛집 목록 JSON과 저장 공간을 확인해 줘.')}
 }
 }else{
 bar.innerHTML='<button onclick="goPro()">고급 편집 프로젝트 관리</button>'; $('list').querySelector('.title').after(bar);linkedProjects(bar).catch(()=>{})
 }
}
window.addEventListener('pageshow',e=>{if(e.persisted&&!document.querySelector('.ttsFlow')&&sessionStorage.getItem('quickDraft'))loadQuick()})
loadQuick()
async function linkedProjects(bar){
 if(indexedDB.databases&&!(await indexedDB.databases()).some(x=>x.name==='myfoodfilm'))return
 const req=indexedDB.open('myfoodfilm')
 req.onupgradeneeded=()=>req.transaction.abort()
 req.onsuccess=()=>{
 const d=req.result
 if(!d.objectStoreNames.contains('projects')){d.close();return}
 const q=d.transaction('projects').objectStore('projects').getAll()
 q.onsuccess=()=>{
 let group=document.createElement('section')
 for(let p of q.result.sort((a,b)=>b.updated-a.updated)){
 let a=document.createElement('article');a.className='record row wrap between'
 a.innerHTML='<div><h2>'+esc(p.name)+'</h2><small>고급 편집 · '+p.scenes.length+'장면 · '+new Date(p.updated).toLocaleString('ko-KR')+'</small></div><button>편집 이어서 하기</button>'
 a.querySelector('button').onclick=()=>goPro('project-'+p.id);group.append(a)
 }
 if(group.children.length)bar.after(group)
 d.close()
 }
 }
}

