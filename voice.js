let utter,watch,run=0
const mode=()=>$('voice').selectedIndex
function note(msg,alert=false){
 $('voiceStatus').textContent=msg
 $('voiceStatus').style.color=alert?'#a3341c':'#615d75'
 if(alert)toast(msg)
}
function silence(){
 run++;clearTimeout(watch);window.speechSynthesis?.cancel();utter=null
}
function speak(test=false){
 if(muted||mode()!==1||rec)return
 silence()
 let id=run
 const fail=()=>{if(id!==run)return;silence();note('한국어 음성을 시작하지 못했어. 기기의 한국어 음성 설정을 확인하거나 음성 파일을 올려 줘.',true)}
 if(!window.speechSynthesis||!window.SpeechSynthesisUtterance)return fail()
 let ko=speechSynthesis.getVoices().filter(v=>/^ko($|[-_])/i.test(v.lang))
 let line=test?'안녕하세요. 맛컷 스튜디오 한국어 음성 테스트입니다.':data[0][scene()].trim()
 if(!line)return
 let u=utter=new SpeechSynthesisUtterance(line)
 u.lang='ko-KR';if(ko.length)u.voice=ko.find(v=>v.localService)||ko[0]
 u.rate=test?1:Math.min(1.7,Math.max(1,line.length/duration()))
 u.volume=1
 u.onstart=()=>{if(id===run){clearTimeout(watch);note('한국어 음성 재생 중 · '+(u.voice?.name||'기본 음성'))}}
 u.onend=()=>{if(id===run){clearTimeout(watch);note('기기 음성은 미리듣기 전용이야. 영상에는 음성 파일이 필요해.')}}
 u.onerror=fail
 watch=setTimeout(fail,2700)
 try{if(speechSynthesis.paused)speechSynthesis.resume();speechSynthesis.speak(u)}catch{fail()}
}
function testVoice(){
 pause();muted=false;buttons()
 if(mode()===1)speak(true)
 else if(track&&mode()===2){audio.muted=false;audio.currentTime=0;audio.play().catch(()=>note('음성 파일 재생에 실패했어. 다른 파일을 선택해 줘.',true))}
}
function voiceInfo(){
 let file=mode()===2
 $('voiceinfo').innerHTML='<div class="row wrap" style="margin:10px 0">'+(mode()===1||file&&track?'<button class="compact" onclick="testVoice()">음성 테스트</button><button class="compact" onclick="pause();note(\'재생 중지\')">중지</button>':'')+(file?'<button class="compact" onclick="$(\'audiofile\').click()">파일 선택</button>':'')+'</div>'+(file&&track?'<small style="display:block;overflow-wrap:anywhere">'+esc(track.name)+'</small>':'')
 note(['음성을 끈 상태야.','기기 음성은 미리듣기 전용이야. 영상에 넣으려면 음성 파일을 선택해 줘.',track?'영상 길이에 맞춰 음성이 잘릴 수 있어.':'음성 파일을 선택해 줘.'][mode()])
 buttons()
}
