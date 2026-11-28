/* Scènes cinématographiques africaines — fichiers WebP animés, chargés à la demande. */
const ASSETS={
 malade:{file:'destin-afrique-malade-secouru.webp',title:'UNE VIE SECOURUE',sound:'rainHope',at:100},
 refus:{file:'destin-afrique-porte-fermee.webp',title:'UNE OCCASION PERDUE',sound:'rainRegret',at:100},
 coffre:{file:'destin-afrique-coffre.webp',title:'COFFRE PIÉGÉ',sound:'blast',at:1200},
 grenier:{file:'destin-afrique-grenier.webp',title:'SEMENCES PERDUES',sound:'wind',at:400},
 operation:{file:'destin-afrique-operation.webp',title:'OPÉRATION SUSPENDUE',sound:'alert',at:400},
 fortune:{file:'destin-afrique-fortune.webp',title:'FORTUNE INATTENDUE',sound:'coins',at:800}
};
export function choisirVisionAfricaine(echo){
 const t=(echo?.titre||'').toLowerCase(),v=(echo?.texte||'').toLowerCase();
 if(t.includes('visiteur sous la pluie')&&v.includes('que vous avez accueilli'))return ASSETS.malade;
 if(t.includes('visiteur sous la pluie')&&v.includes('apprenez son décès'))return ASSETS.refus;
 if(t.includes('coffre')&&v.includes('était piégé')&&!v.includes('sécuriser'))return ASSETS.coffre;
 if(t.includes('semences')&&v.includes('semences ont été consommées'))return ASSETS.grenier;
 if(t.includes('allié silencieux')&&/suspension évite|suspension permet/.test(v))return ASSETS.operation;
 if(echo?.delta?.[3]>0&&/commandes garanties compensent|nouveau contrat compense|licence vous assure un revenu supplémentaire|contrat est signé|vous signez sans concession/.test(v))return ASSETS.fortune;
 return null;
}
const pending=new Map();
function charger(asset){
 if(pending.has(asset.file))return pending.get(asset.file);
 const url=new URL('./'+asset.file,import.meta.url);
 const ctrl=typeof AbortController==='function'?new AbortController():null;
 let timer;
 const p=Promise.race([fetch(url,{...(ctrl?{signal:ctrl.signal}:{}),cache:'force-cache'}).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.blob();}).then(b=>{if(!/^image\/webp$/i.test(b.type)||!b.size)throw Error('Image indisponible');return b;}),new Promise((_,reject)=>{timer=setTimeout(()=>{ctrl?.abort();reject(Error('Délai de chargement'));},6000);})]).finally(()=>clearTimeout(timer));
 if(pending.size>=2)pending.delete(pending.keys().next().value);
 pending.set(asset.file,p);
 p.catch(()=>{if(pending.get(asset.file)===p)pending.delete(asset.file);});
 return p;
}
export function preparerVisionAfricaine(plan){
 if(!plan?.e)return;
 const [titre,texte,delta]=plan.e;
 const asset=choisirVisionAfricaine({titre,texte,delta});
 if(asset)charger(asset).catch(()=>{});
}
function ouvrirAudio(audio){
 const v=Math.max(0,Math.min(.22,.22*(audio?.settings?.master??1)*(audio?.settings?.sfx??1)));
 const AC=window.AudioContext||window.webkitAudioContext;
 if(!v||!AC)return null;
 try{const ac=new AC();ac.resume().catch(()=>{});return {ac,v};}catch{return null;}
}
function sonScene(state,kind){
 if(!state)return;
 const {ac,v}=state,now=ac.currentTime;
 try{
 const out=ac.createGain();out.gain.value=v;out.connect(ac.destination);
 function note(freq,delay,duration,volume,type='sine'){
 const o=ac.createOscillator(),g=ac.createGain(),t=now+delay;
 o.type=type;o.frequency.setValueAtTime(freq,t);g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(volume,t+.025);g.gain.exponentialRampToValueAtTime(.001,t+duration);o.connect(g);g.connect(out);o.start(t);o.stop(t+duration+.03);
 }
 if(kind==='blast'||kind==='wind'){
 const n=ac.createBufferSource(),duration=kind==='blast'?1.55:1.9,b=ac.createBuffer(1,Math.ceil(ac.sampleRate*duration),ac.sampleRate),a=b.getChannelData(0);let slow=0;
 for(let i=0;i<a.length;i++){let t=i/ac.sampleRate;slow=.94*slow+.06*(Math.random()*2-1);a[i]=kind==='blast'?(slow*2.8+(Math.random()*2-1)*Math.exp(-t*14)*.5)*Math.exp(-t*3.1):slow*(.6+.4*Math.sin(t*8))*Math.sin(Math.PI*t/duration)*1.4;}
 n.buffer=b;const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=kind==='blast'?950:600;n.connect(lp);lp.connect(out);n.start(now);
 if(kind==='blast'){const o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(95,now);o.frequency.exponentialRampToValueAtTime(29,now+.7);g.gain.setValueAtTime(.7,now);g.gain.exponentialRampToValueAtTime(.001,now+.9);o.connect(g);g.connect(out);o.start(now);o.stop(now+.92);}
 }else if(kind==='rainHope'||kind==='rainRegret'){
 const dur=2.85,b=ac.createBuffer(1,Math.ceil(ac.sampleRate*dur),ac.sampleRate),samples=b.getChannelData(0);let previous=0;
 for(let i=0;i<samples.length;i++){const t=i/ac.sampleRate,raw=Math.random()*2-1;previous=.86*previous+.14*raw;samples[i]=(raw*.14+previous*.4)*Math.min(1,t*9,(dur-t)*4)*(1-t*.16);}
 const n=ac.createBufferSource(),filter=ac.createBiquadFilter();filter.type='bandpass';filter.frequency.value=1700;filter.Q.value=.55;n.buffer=b;n.connect(filter);filter.connect(out);n.start(now);
 if(kind==='rainHope'){[196,247,294,392].forEach((f,i)=>note(f,1.05+i*.23,.85,.14));}
 else{[196,175,147].forEach((f,i)=>note(f,1.15+i*.25,.9,.18));}
 }else if(kind==='alert'){[0,.32,.64].forEach(t=>note(480,t,.24,.35,'triangle'));}
 else{[660,880,1100,1320,1760].forEach((f,i)=>note(f,i*.13,.7,.23,'sine'));[196,294,392].forEach(f=>note(f,.25,1.3,.12,'sine'));}
 }catch{}
}
export function jouerVisionAfricaine(echo,audio,done,ancien){
 const asset=choisirVisionAfricaine(echo);
 if(!asset){if(typeof ancien==='function')ancien(echo,audio,done);else done();return;}
 let closed=false,timeout=0,soundTimer=0,objectUrl=null,root=null,dialog=null,ac=ouvrirAudio(audio);
 const finish=(reason)=>{if(closed)return;closed=true;clearTimeout(timeout);clearTimeout(soundTimer);try{ac?.ac.close().catch(()=>{});}catch{}if(dialog?.open)try{dialog.close();}catch{}root?.remove();if(objectUrl)URL.revokeObjectURL(objectUrl);done(reason);};
 if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){finish('mouvement réduit');return;}
 try{
 dialog=document.createElement('dialog');root=dialog;
 dialog.setAttribute('aria-label',asset.title);dialog.style.cssText='position:fixed;inset:0;margin:0;width:100%;height:100%;max-width:none;max-height:none;box-sizing:border-box;border:0;padding:0;background:#05070c;color:#eedcaa;overflow:hidden;z-index:2147483647';
 const img=document.createElement('img');img.alt=asset.title;img.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:contain;opacity:0';
 const top=document.createElement('div');top.textContent='LES ÉCHOS DU DESTIN';top.style.cssText='position:absolute;inset:5% 4% auto;text-align:center;font:600 clamp(15px,3vw,26px) Georgia;letter-spacing:.13em;text-shadow:0 2px 8px #000;pointer-events:none';
 const caption=document.createElement('div');caption.style.cssText='position:absolute;bottom:12%;left:5%;right:5%;text-align:center;font:700 clamp(20px,5vw,40px) Georgia;text-shadow:0 2px 10px #000,0 0 5px #000;opacity:0;pointer-events:none';
 const skip=document.createElement('button');skip.type='button';skip.textContent='Passer';skip.style.cssText='position:absolute;right:5%;bottom:3%;background:#111c26;color:#eedcaa;border:1px solid #b99a59;border-radius:20px;padding:10px 18px;font:inherit';skip.onclick=()=>finish('passé');
 dialog.append(img,top,caption,skip);document.body.append(dialog);
 dialog.addEventListener('cancel',e=>{e.preventDefault();finish('passé');});dialog.addEventListener('close',()=>finish('fermé'),{once:true});
 if(typeof dialog.showModal!=='function'){finish('navigateur non compatible');return;}
 dialog.showModal();timeout=setTimeout(()=>finish('chargement trop lent'),6500);
 charger(asset).then(blob=>{
 if(closed)return;objectUrl=URL.createObjectURL(blob);
 img.onload=()=>{if(closed)return;clearTimeout(timeout);img.style.opacity='1';
 soundTimer=setTimeout(()=>{if(!closed){if(ac?.ac.state==='running')sonScene(ac,asset.sound);else try{audio?.playSFX?.(asset.sound==='coins'?'harmony-sfx':'game-over-sfx',.25);}catch{}}},asset.at);
 setTimeout(()=>{if(closed)return;caption.textContent=asset.title;const n=echo.delta?.[3]||0;if(n){const br=document.createElement('br'),money=document.createElement('span');money.style.color=n>0?'#9ce8bc':'#ff998e';money.textContent=(n>0?'+':'')+n+' ARGENT';caption.append(br,money);}caption.style.opacity='1';},1650);
 timeout=setTimeout(()=>finish('joué'),3200);};
 img.onerror=()=>finish('image non compatible');img.src=objectUrl;
 }).catch(()=>finish('fichier indisponible'));
 }catch{finish('cinématique indisponible');}
}
