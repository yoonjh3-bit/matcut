// Ppaso-TTS browser inference. Model attribution, modifications and notices in licenses.txt.
importScripts('ort.wasm.min.js')
ort.env.wasm.numThreads=1
ort.env.wasm.proxy=false
ort.env.wasm.wasmPaths=new URL('./',self.location.href).href
ort.env.logLevel='error'
let lex,vocab,models={}
function koreanNumber(s){
 const digits='영일이삼사오육칠팔구'
 if(s.length>12||s[0]==='0')return [...s].map(c=>digits[c]).join('')
 let result=''
 for(let j=0;s;j++){
 let block=s.slice(-4),str='';s=s.slice(0,-4)
 for(let i=0;i<block.length;i++){
 const n=+block[block.length-1-i]
 if(n)str=(n===1&&i?'':digits[n])+['','십','백','천'][i]+str
 }
 if(str)result=(j===1&&str==='일'?'':str)+['','만','억'][j]+result
 }
 return result
}
function normalize(s){
 return s.normalize('NFKC').replace(/(\d+)\s*[~-]\s*(\d+)\s*만/g,'$1만에서 $2만').replace(/(\d+):(\d\d)/g,(_,h,m)=>h+'시 '+(+m?+m+'분':'' )).replace(/(\d+)(?=시(?!간))/g,(_,n)=>['영','한','두','세','네','다섯','여섯','일곱','여덟','아홉','열','열한','열두'][+n]||n).replace(/(\d),(?=\d{3})/g,'$1').replace(/(\d)\.(?=\d)/g,'$1점').replace(/\d+/g,koreanNumber).replace(/%/g,'퍼센트').replace(/~/g,'에서 ').replace(/kg/gi,'킬로그램').replace(/ml/gi,'밀리리터').replace(/\bAI\b/gi,'에이아이').replace(/\bSNS\b/gi,'에스엔에스').replace(/\bVIP\b/gi,'브이아이피').replace(/[A-Za-z]/g,c=>'에이 비 씨 디 이 에프 지 에이치 아이 제이 케이 엘 엠 엔 오 피 큐 알 에스 티 유 브이 더블유 엑스 와이 지'.split(' ')[c.toUpperCase().charCodeAt(0)-65]+' ').replace(/[^가-힣.,!?\s]/g,' ').trim()
}
const initials='k k͈ n t t͈ ɾ m p p͈ sʰ s͈  tɕ tɕ͈ tɕʰ kʰ tʰ pʰ h'.split(' '),vowels='ɐ ɛ jɐ jɛ ʌ e jʌ je o wɐ wɛ we jo u wʌ we wi ju ɨ ɰi i'.split(' '),finals=' k̚ k̚ k̚ n n n t̚ ɭ k̚ m p̚ ɭ ɭ p̚ ɭ m p̚ p̚ t̚ t̚ ŋ t̚ t̚ k̚ t̚ p̚ t̚'.split(' ')
function word(w){
 let ph=[]
 while(w){
 let n=Math.min(w.length,18)
 while(n>0&&!lex[w.slice(0,n)])n--
 if(n)ph.push(...lex[w.slice(0,n)].split(' '))
 else{
 const c=w.charCodeAt(0)-44032
 for(let x of [initials[Math.floor(c/588)],vowels[Math.floor(c/28)%21],finals[c%28]])if(x)ph.push(...(vocab[x]?[x]:[...x]))
 }
 w=w.slice(n||1)
 }
 for(let i=0;i+1<ph.length;i++){
 const a=ph[i],b=ph[i+1],c={'k̚':'k','p̚':'p','t̚':'t'}[a]
 if(c&&/^[ɐɑaeɛʌoiuɨ]/u.test(b))ph[i]=c
 else if(c&&['m','n'].includes(b))ph[i]={k:'ŋ',p:'m',t:'n'}[c]
 else if(c&&['k','p','t','sʰ','tɕ'].includes(b))ph[i+1]=b.replace('ʰ','')+'͈'
 else if(a==='ɭ'&&b==='n')ph[i+1]='ɭ'
 }
 return ph.map(x=>vocab[x]||1)
}
const styles={
 natural:{base:0,span:1.01,energy:1,arc:.09,end:-.12,rise:.54,pace:1,stress:.04,trail:.065,gap:.32},
 news:{base:-.23,span:.88,energy:1.14,arc:.13,end:-.42,rise:.26,pace:.99,stress:.04,trail:.14,gap:.38},
 warm:{base:-.42,span:.93,energy:.91,arc:.16,end:-.13,rise:.59,pace:.92,stress:.075,trail:.21,gap:.46},
 lively:{base:.43,span:1.24,energy:1.17,arc:.35,end:.12,rise:1.15,pace:1.13,stress:.14,trail:.06,gap:.16}
}
function splitText(text){
 const all=[]
 for(const match of normalize(text).matchAll(/([^.!?\n]+)([.!?\n]*)/g)){
 let ids=[],boundaries=[]
 function emit(mark){if(ids.some(i=>i!==4))all.push({ids,boundaries,mark});ids=[];boundaries=[]}
 for(const w of match[1].match(/[가-힣]+|,/g)||[]){
 let p=w===','?[4]:word(w)
 if(ids.length&&ids.length+p.length>78)emit(',')
 while(p.length>78){ids=p.splice(0,78);emit(',')}
 boundaries.push(ids.length);ids.push(...p)
 }
 emit(match[2].trim()[0]||'.')
 }
 return all
}
function contour(ids,boundaries,mark,style){
 const pr=new Float32Array(128).fill(1),pc=new Float32Array(128),er=pr.slice(),ec=pc.slice(),timing=pr.slice()
 const count=ids.length-4
 for(let i=0;i<count;i++){
 const j=i+2,x=i/Math.max(1,count-1),edge=Math.max(0,(x-.77)/.23)
 const k=Math.max(0,boundaries.findLastIndex(b=>b<=i)),length=(boundaries[k+1]??count)-boundaries[k]
 const local=(i-boundaries[k])/Math.max(length,1),accent=Math.sin(Math.PI*local)*(k%3===1?1:.65)
 if(ids[j]===4){timing[j]=style.gap*3.6;continue}
 pr[j]=style.span
 pc[j]=style.base+style.arc*(Math.sin(Math.PI*x)+accent-.8)+(mark==='?'?style.rise:mark==='!'?.42:mark===','?.17:style.end)*edge
 er[j]=style.energy
 ec[j]=.12*accent-.055*edge
 timing[j]=1+style.stress*(accent-.45+Math.sin(2*Math.PI*x)*.52)+style.trail*edge
 }
 const tens=d=>new ort.Tensor('float32',d,[1,128])
 return {inputs:{pitch_range:tens(pr),pitch_curve:tens(pc),energy_range:tens(er),energy_curve:tens(ec)},timing}
}
const N=1024,tw=Math.PI*2/N
const cos=Float64Array.from({length:N},(_,i)=>Math.cos(i*tw)),sin=Float64Array.from({length:N},(_,i)=>Math.sin(i*tw))
const rev=Uint16Array.from({length:N},(_,i)=>parseInt(i.toString(2).padStart(10,'0').split('').reverse().join(''),2))
function inverse(mag,phase,T){
 const real=new Float64Array(N),imag=new Float64Array(N),out=new Float32Array(T*256+N),norm=new Float32Array(out.length)
 for(let t=0;t<T;t++){
 for(let i=0;i<N;i++){
 let p=(i>512?N-i:i)*T+t
 real[rev[i]]=mag[p]*Math.cos(phase[p])
 imag[rev[i]]=i===0||i===512?0:mag[p]*Math.sin(phase[p])*(i>512?-1:1)
 }
 for(let size=2;size<=N;size*=2){
 for(let k=0;k<N;k+=size)for(let i=0;i<size/2;i++){
 const a=k+i,b=a+size/2,j=i*N/size,rx=real[b]*cos[j]-imag[b]*sin[j],ix=real[b]*sin[j]+imag[b]*cos[j]
 real[b]=real[a]-rx;imag[b]=imag[a]-ix;real[a]+=rx;imag[a]+=ix
 }}
 for(let i=0;i<N;i++){const j=t*256+i,w=(1-cos[i])/2;out[j]+=real[i]*w/N;norm[j]+=w*w}
 }
 const y=out.subarray(512,512+(T-1)*256)
 for(let i=0;i<y.length;i++)y[i]/=norm[i+512]
 return y
}
async function utterance({ids:tokens,boundaries,mark},rate,style){
 const ids=[2,4,...tokens,4,3],seq=new BigInt64Array(128)
 ids.forEach((v,i)=>seq[i]=BigInt(v))
 const vec=d=>new ort.Tensor('int64',d,[1,128])
 const {hidden}=await models.text_encoder.run({phoneme_ids:vec(seq),tone_ids:vec(new BigInt64Array(128))})
 const {inputs,timing}=contour(ids,boundaries,mark,style)
 const {log_duration,hidden_with_variance}=await models.prosody.run({hidden,...inputs})
 const dur=ids.map((v,i)=>Math.min(50,Math.max(1,Math.round(Math.exp(log_duration.data[i])*timing[i]/(rate*style.pace)))))
 const T=dur.reduce((s,x)=>s+x,0)
 if(T>492&&tokens.length>12){
 const mid=Math.floor(tokens.length/2),k=boundaries.filter(v=>v>=mid*.5&&v<=mid*1.5).sort((a,b)=>Math.abs(a-mid)-Math.abs(b-mid))[0]||mid
 return [...await utterance({ids:tokens.slice(0,k),boundaries:boundaries.filter(v=>v<k),mark:','},rate,style),...await utterance({ids:tokens.slice(k),boundaries:[0,...boundaries.filter(v=>v>k).map(v=>v-k)],mark},rate,style)]
 }
 const frames=new Float32Array(T*192)
 for(let ch=0;ch<192;ch++){
 let j=ch*T;dur.forEach((d,i)=>{frames.fill(hidden_with_variance.data[ch*128+i],j,j+d);j+=d})
 }
 const {mel}=await models.acoustic.run({frame_hidden:new ort.Tensor('float32',frames,[1,192,T])})
 const {mag,phase}=await models.vocoder.run({mel})
 const signal=inverse(mag.data,phase.data,T)
 let first=0,last=signal.length
 while(first<last&&Math.abs(signal[first])<.004)first++
 while(last>first&&Math.abs(signal[last-1])<.004)last--
 const clip=signal.slice(Math.max(0,first-700),last+1050)
 for(let i=0;i<Math.min(180,clip.length);i++){clip[i]*=i/180;clip[clip.length-i-1]*=i/180}
 clip.pause=Math.round(22050*style.gap*(mark===','?.36:mark==='?'?1.16:1)/rate)
 return [clip]
}
function wave(parts){
 const n=parts.reduce((s,x)=>s+x.length+x.pause,0)
 const buffer=new ArrayBuffer(44+n*2),v=new DataView(buffer)
 function tag(i,s){for(const c of s)v.setUint8(i++,c.charCodeAt(0))}
 tag(0,'RIFF');v.setUint32(4,36+n*2,true);tag(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,22050,true);v.setUint32(28,44100,true);v.setUint16(32,2,true);v.setUint16(34,16,true);tag(36,'data');v.setUint32(40,n*2,true)
 let peak=0,j=44
 for(let p of parts)for(let x of p)peak=Math.max(peak,Math.abs(x))
 if(!(peak>.005&&Number.isFinite(peak)))throw Error('음성이 비어 있어요.')
 for(let p of parts){for(let x of p){v.setInt16(j,Math.round(x*30000/peak),true);j+=2}j+=p.pause*2}
 return buffer
}
async function init(){
 if(lex)return
 const resources=['text_encoder','prosody','acoustic','vocoder']
 for(const [i,name] of resources.entries()){
 postMessage({status:'한국어 음성 모델 준비 중 · '+(i+1)+' / 4'})
 const res=await fetch(name+'.onnx')
 if(!res.ok)throw Error('모델 다운로드 실패')
 models[name]=await ort.InferenceSession.create(new Uint8Array(await res.arrayBuffer()),{executionProviders:['wasm'],enableCpuMemArena:false})
 }
 vocab=await (await fetch('phone_vocab.json')).json();lex=await(await fetch('lexicon.json')).json();Object.assign(lex,{'여의도':'j ʌ i d o','우아라':'uː ɐ ɾ ɐ','카이센동':'kʰ ɐ i sʰ e n d o ŋ','연어':'j ʌ n ʌ','한가득':'h ɐ n ɡ ɐ d ɨ k̚','와규':'w ɐ ɡ j u'})
}
self.onmessage=async({data})=>{
 try{
 if(!data.text?.trim()||data.text.length>900)throw Error('대본을 1~900자로 입력해 줘.')
 await init()
 const chunks=splitText(data.text),parts=[]
 const base=styles[data.style]||styles.natural
 if(!chunks.length)throw Error('한국어 대본을 입력해 줘.')
 for(let i=0;i<chunks.length;i++){
 postMessage({status:'음성 합성 중 · '+(i+1)+' / '+chunks.length})
 const chunk=chunks[i],question=chunk.mark==='?',short=chunk.ids.length<22
 const style={...base,base:base.base+(question?.055:short?.018:-.01),pace:base.pace*(short?.978:1),gap:base.gap*(short?.85:question?1.06:1)}
 const clips=await utterance(chunk,data.rate,style)
 for(const clip of clips)clip.pause=Math.round(clip.pause*(data.breath||1))
 if(i===chunks.length-1)clips.at(-1).pause=2205
 parts.push(...clips)
 }
 const wav=wave(parts);postMessage({wav},[wav])
 }catch(e){postMessage({error:String(e.message||e).slice(0,260)})}
}

