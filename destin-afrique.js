/* Scènes cinématographiques africaines — fichiers WebP animés, chargés à la demande. */
const ASSETS={
 malade:{file:'destin-afrique-malade-secouru.webp',title:'UNE VIE SECOURUE',sound:'rainHope',at:100,duration:3300},
 refus:{file:'destin-afrique-porte-fermee.webp',title:'UNE OCCASION PERDUE',sound:'rainRegret',at:100,duration:3000},
 coffre:{file:'destin-afrique-coffre.webp',title:'COFFRE PIÉGÉ',sound:'blast',at:300,duration:960},
 grenier:{file:'destin-afrique-grenier.webp',title:'SEMENCES PERDUES',sound:'wind',at:300,duration:1140},
 operation:{file:'destin-afrique-operation.webp',title:'OPÉRATION SUSPENDUE',sound:'alert',at:100,duration:1020},
 fortune:{file:'destin-afrique-fortune.webp',title:'FORTUNE INATTENDUE',sound:'coins',at:140,duration:1020},
 contrat:{file:'destin-afrique-client-cadeau.webp',title:'LE CONTRAT DU CLIENT',sound:'dealTension',at:180,duration:1800},
 allieRemplace:{file:'destin-afrique-allie-remplace.webp',title:'L’ALLIÉ SILENCIEUX',sound:'dealTension',at:160,duration:1800},
 exclusivite:{file:'destin-afrique-exclusivite-rompue.webp',title:'LA PROMESSE D’EXCLUSIVITÉ',sound:'contractLoss',at:160,duration:1800},
 villeFete:{file:'destin-afrique-ville-fete.webp',title:'LA VILLE EN FÊTE',sound:'festivalHope',at:110,duration:1680},
 villeFeteManquee:{file:'destin-afrique-ville-fete-transport-manque.webp',title:'LE DERNIER TRANSPORT MANQUÉ',sound:'festivalLate',at:100,duration:3000},
 atelier:{file:'destin-afrique-atelier-inutilise.webp',title:'LE TRIMESTRE SACRIFIÉ',sound:'emptyWorkshop',at:160,duration:1800}
};
export function choisirVisionAfricaine(echo){
 const t=(echo?.titre||'').toLowerCase(),v=(echo?.texte||'').toLowerCase();
 if(t.includes('visiteur sous la pluie')&&v.includes('que vous avez accueilli'))return ASSETS.malade;
 if(t.includes('visiteur sous la pluie')&&v.includes('apprenez son décès'))return ASSETS.refus;
 if(t.includes('coffre')&&v.includes('était piégé')&&!v.includes('sécuriser'))return ASSETS.coffre;
 if(t.includes('semences')&&v.includes('semences ont été consommées'))return ASSETS.grenier;
 if(t.includes('allié silencieux')&&/suspension évite|suspension permet/.test(v))return ASSETS.operation;
 if(echo?.delta?.[3]>0&&/commandes garanties compensent|nouveau contrat compense|licence vous assure un revenu supplémentaire|contrat est signé|vous signez sans concession/.test(v))return ASSETS.fortune;
 if(t.includes('contrat du client')&&v.includes('le client présente toujours le cadeau comme une faveur à lui rendre'))return ASSETS.contrat;
 if(t.includes('allié silencieux')&&v.includes('la faille subsiste et la confiance se dégrade'))return ASSETS.allieRemplace;
 if(t.includes("promesse d'exclusivité")&&v.includes('le contrat prévoit une rupture rapide et le client se retire'))return ASSETS.exclusivite;
 if(t.includes('ville en fête')&&v.includes('vous arrivez à temps pour honorer votre engagement commercial'))return ASSETS.villeFete;
 if(t.includes('ville en fête')&&v.includes('vous manquez le transport et payez une nuit de plus'))return ASSETS.villeFeteManquee;
 if(t.includes('trimestre sacrifié')&&v.includes('le contrat revient au concurrent; vos capacités restent inutilisées'))return ASSETS.atelier;
 return null;
}
const pending=new Map();
const CACHE_REV='destin-3d-20261129-12-scenes'; // Un chemin neuf evite tout ancien WebP du service worker.
function analyserWebpAnime(buffer){
 const data=new DataView(buffer),b=new Uint8Array(buffer);
 const text=(start,len)=>String.fromCharCode(...b.slice(start,start+len));
 if(b.length<30||text(0,4)!=='RIFF'||text(8,4)!=='WEBP')throw Error('Fichier WebP invalide');
 let frames=0,duration=0,anim=false;
 for(let offset=12;offset+8<=b.length;){
  const name=text(offset,4),size=data.getUint32(offset+4,true),p=offset+8;
  if(p+size>b.length)throw Error('WebP tronque');
  if(name==='ANIM')anim=true;
  if(name==='ANMF'){
   if(size<16)throw Error('Image animee incomplete');
   frames++;duration+=b[p+12]|(b[p+13]<<8)|(b[p+14]<<16);
  }
  offset=p+size+(size&1);
 }
 if(!anim||frames<2||duration<100)throw Error('Le fichier WebP ne contient pas une animation');
 return {frames,duration};
}
function charger(asset){
 if(pending.has(asset.file))return pending.get(asset.file);
 const url=new URL('./'+asset.file,import.meta.url);
 url.searchParams.set('v',CACHE_REV);
 const ctrl=typeof AbortController==='function'?new AbortController():null;
 let timer;
 const p=Promise.race([
  fetch(url,{...(ctrl?{signal:ctrl.signal}:{}),cache:'default'})
   .then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.blob();})
   .then(async blob=>{
    if(!blob.size)throw Error('Fichier vide');
    const meta=analyserWebpAnime(await blob.arrayBuffer());
    if(meta.frames!==6)console.warn('Nombre de frames inattendu :',asset.file,meta.frames);
    return {blob,duration:meta.duration,frames:meta.frames};
   }),
  new Promise((_,reject)=>{timer=setTimeout(()=>{ctrl?.abort();reject(Error('Delai de chargement'));},10000);})
 ]).finally(()=>clearTimeout(timer));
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
function sonScene(state,kind,maxMs=3200){
 if(!state)return;
 const {ac,v}=state,now=ac.currentTime,limit=Math.max(.25,Math.min(3,maxMs/1000));
 try{
 const out=ac.createGain();out.gain.value=v;out.connect(ac.destination);
 function note(freq,delay,duration,volume,type='sine'){
 const o=ac.createOscillator(),g=ac.createGain(),t=now+delay;
 o.type=type;o.frequency.setValueAtTime(freq,t);g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(volume,t+.025);g.gain.exponentialRampToValueAtTime(.001,t+duration);o.connect(g);g.connect(out);o.start(t);o.stop(t+duration+.03);
 }
 if(kind==='blast'||kind==='wind'){
 const n=ac.createBufferSource(),duration=Math.min(kind==='blast'?1.55:1.9,limit),b=ac.createBuffer(1,Math.ceil(ac.sampleRate*duration),ac.sampleRate),a=b.getChannelData(0);let slow=0;
 for(let i=0;i<a.length;i++){let t=i/ac.sampleRate;slow=.94*slow+.06*(Math.random()*2-1);a[i]=kind==='blast'?(slow*2.8+(Math.random()*2-1)*Math.exp(-t*14)*.5)*Math.exp(-t*3.1):slow*(.6+.4*Math.sin(t*8))*Math.sin(Math.PI*t/duration)*1.4;}
 n.buffer=b;const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=kind==='blast'?950:600;n.connect(lp);lp.connect(out);n.start(now);
 if(kind==='blast'){const o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(95,now);o.frequency.exponentialRampToValueAtTime(29,now+.7);g.gain.setValueAtTime(.7,now);g.gain.exponentialRampToValueAtTime(.001,now+.9);o.connect(g);g.connect(out);o.start(now);o.stop(now+Math.min(.92,limit));}
 }else if(kind==='rainHope'||kind==='rainRegret'){
 const dur=Math.min(2.85,limit),b=ac.createBuffer(1,Math.ceil(ac.sampleRate*dur),ac.sampleRate),samples=b.getChannelData(0);let previous=0;
 for(let i=0;i<samples.length;i++){const t=i/ac.sampleRate,raw=Math.random()*2-1;previous=.86*previous+.14*raw;samples[i]=(raw*.14+previous*.4)*Math.min(1,t*9,(dur-t)*4)*(1-t*.16);}
 const n=ac.createBufferSource(),filter=ac.createBiquadFilter();filter.type='bandpass';filter.frequency.value=1700;filter.Q.value=.55;n.buffer=b;n.connect(filter);filter.connect(out);n.start(now);
 if(kind==='rainHope'){[196,247,294,392].forEach((f,i)=>note(f,1.05+i*.23,.85,.14));}
 else{[196,175,147].forEach((f,i)=>note(f,1.15+i*.25,.9,.18));}
 }else if(kind==='dealTension'){
 [246,220,196].forEach((f,i)=>note(f,i*.30,.45,.15,'triangle'));
 }else if(kind==='contractLoss'){
 [392,294,220].forEach((f,i)=>note(f,i*.36,.60,.14,'sine'));
 }else if(kind==='festivalHope'){
 [330,440,554,660].forEach((f,i)=>note(f,i*.21,.38,.18,'triangle'));
 }else if(kind==='festivalLate'){
 [330,440,554].forEach((f,i)=>note(f,i*.19,.40,.11,'triangle'));
 [196,174,147].forEach((f,i)=>note(f,1.48+i*.30,.52,.14,'sine'));
 }else if(kind==='emptyWorkshop'){
 [130,110,92].forEach((f,i)=>note(f,i*.36,.54,.12,'sine'));
 }else if(kind==='alert'){[0,.32,.64].forEach(t=>note(480,t,.24,.35,'triangle'));}
 else{[660,880,1100,1320,1760].forEach((f,i)=>note(f,i*.13,.7,.23,'sine'));[196,294,392].forEach(f=>note(f,.25,1.3,.12,'sine'));}
 }catch{}
}
// Le jeu applique deja les gains/pertes dans avancerDestin : jamais ici.
export function jouerVisionAfricaine(echo,audio,done,ancien,options={}){
 const asset=choisirVisionAfricaine(echo);
 if(!asset){if(typeof ancien==='function')ancien(echo,audio,done);else done('sans scene');return;}
 let closed=false,objectUrl=null,root=null,dialog=null,loadingTimer=0;
 const timers=new Set(),ctx=ouvrirAudio(audio);
 const later=(fn,delay)=>{const id=setTimeout(()=>{timers.delete(id);if(!closed)fn();},Math.max(0,delay));timers.add(id);return id;};
 const finish=(reason)=>{
  if(closed)return;
  closed=true;clearTimeout(loadingTimer);
  for(const t of timers)clearTimeout(t);timers.clear();
  try{ctx?.ac.close().catch(()=>{});}catch{}
  if(dialog?.open)try{dialog.close();}catch{}
  root?.remove();
  if(objectUrl)URL.revokeObjectURL(objectUrl);
  if(typeof done==='function')done(reason);
 };
 if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){finish('mouvement reduit');return;}
 try{
  dialog=document.createElement('dialog');root=dialog;
  dialog.setAttribute('aria-label',asset.title);
  dialog.style.cssText='position:fixed;inset:0;margin:0;width:100%;height:100%;max-width:none;max-height:none;box-sizing:border-box;border:0;padding:0;background:#05070c;color:#eedcaa;overflow:hidden;z-index:2147483647';
  const img=document.createElement('img');
  img.alt=asset.title;
  img.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:contain;opacity:0';
  const top=document.createElement('div');
  top.textContent='LES ÉCHOS DU DESTIN';
  top.style.cssText='position:absolute;inset:5% 4% auto;text-align:center;font:600 clamp(15px,3vw,26px) Georgia;letter-spacing:.13em;text-shadow:0 2px 8px #000;pointer-events:none';
  const caption=document.createElement('div');
  caption.setAttribute('aria-live','polite');
  caption.style.cssText='position:absolute;bottom:12%;left:5%;right:5%;text-align:center;font:700 clamp(18px,4.5vw,34px) Georgia;text-shadow:0 2px 10px #000,0 0 5px #000;opacity:0;pointer-events:none';
  const skip=document.createElement('button');
  skip.type='button';skip.textContent='Passer';
  skip.style.cssText='position:absolute;right:5%;bottom:3%;background:#111c26;color:#eedcaa;border:1px solid #b99a59;border-radius:20px;padding:10px 18px;font:inherit';
  skip.onclick=()=>finish('passe');
  dialog.append(img,top,caption,skip);
  document.body.append(dialog);
  dialog.addEventListener('cancel',e=>{e.preventDefault();finish('passe');});
  dialog.addEventListener('close',()=>finish('ferme'),{once:true});
  if(typeof dialog.showModal!=='function'){finish('navigateur non compatible');return;}
  dialog.showModal(); // Rend les autres interactions inaccessibles pendant la scene.
  loadingTimer=setTimeout(()=>finish('chargement trop lent'),11000);
  charger(asset).then(({blob,duration})=>{
   if(closed)return;
   objectUrl=URL.createObjectURL(blob);
   img.onload=()=>{
    if(closed)return;
    clearTimeout(loadingTimer);
    img.style.opacity='1';
    // Pas de secondes inventees : un tour d'animation WebP, puis fermeture.
    const reel=Math.max(100,duration);
    if(typeof options.onStart==='function')try{options.onStart(asset,reel);}catch(e){console.warn('Voix du destin',e);}
    later(()=>{
     if(ctx?.ac.state==='running')sonScene(ctx,asset.sound,reel-Math.min(asset.at,reel-80));
     else try{audio?.playSFX?.(asset.sound==='coins'?'harmony-sfx':'game-over-sfx',.25);}catch{}
    },Math.min(asset.at,reel-80));
    later(()=>{
     caption.textContent=asset.title;
     const changes=(echo?.delta||[]).map((n,i)=>({n,i})).filter(x=>x.n!==0);
     const noms=['SPIRITUALITÉ','AMOUR','SANTÉ','BOURSE'];
     if(changes.length){
      const line=document.createElement('div');
      line.style.cssText='font:600 clamp(12px,2.5vw,20px) system-ui;margin-top:12px;line-height:1.5';
      line.textContent=changes.map(x=>noms[x.i]+' '+(x.n>0?'+':'')+x.n).join(' · ');
      caption.append(line);
     }
     caption.style.opacity='1';
    },Math.min(450,reel*.45));
    later(()=>finish('joue'),reel);
   };
   img.onerror=()=>finish('image non compatible');
   img.src=objectUrl;
  }).catch(()=>finish('fichier indisponible'));
 }catch(e){console.warn('Cinématique du destin',e);finish('cinematique indisponible');}
}
