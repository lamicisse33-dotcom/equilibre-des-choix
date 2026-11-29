import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';
import {choisirVisionAfricaine} from '../destin-afrique.js';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const entries=JSON.parse(readFileSync(resolve(root,'assets/animations-destin-manifest.json'),'utf8')).files;
function infoWebp(bytes){
 assert.equal(bytes.subarray(0,4).toString(),'RIFF');
 assert.equal(bytes.subarray(8,12).toString(),'WEBP');
 let frames=0,durationMs=0,anim=false;
 for(let i=12;i+8<=bytes.length;){
  const type=bytes.toString('ascii',i,i+4),size=bytes.readUInt32LE(i+4),p=i+8;
  assert.ok(p+size<=bytes.length,'WebP invalide ou tronque');
  if(type==='ANIM')anim=true;
  if(type==='ANMF'){
   assert.ok(size>=16,'Trame WebP trop courte');
   frames++;
   durationMs+=bytes.readUIntLE(p+12,3);
  }
  i=p+size+(size%2);
 }
 assert.ok(anim,'Ce WebP doit contenir une animation');
 return {frames,durationMs};
}
for(const asset of entries)test('WebP anime exact : '+asset.path,()=>{
 const bytes=readFileSync(resolve(root,asset.path));
 assert.equal(bytes.length,asset.size,'Le fichier actuel doit etre physiquement remplace');
 assert.equal(createHash('sha256').update(bytes).digest('hex'),asset.sha256,'Ce n est pas le WebP optimise fourni');
 assert.deepEqual(infoWebp(bytes),{frames:asset.frames,durationMs:asset.durationMs});
});
test('Chaque consequence choisit une scene unique et pertinente',()=>{
 const cases=[
  ['destin-afrique-malade-secouru.webp',{titre:'Le visiteur sous la pluie',texte:'Le vieil homme que vous avez accueilli est revenu.',delta:[15,12,0,-2]}],
  ['destin-afrique-porte-fermee.webp',{titre:'Le visiteur sous la pluie',texte:'Vous apprenez son décès après votre refus.',delta:[-19,-15,-4,0]}],
  ['destin-afrique-coffre.webp',{titre:'Le coffre sans serrure',texte:'Le coffre était piégé.',delta:[-5,0,-15,-20]}],
  ['destin-afrique-grenier.webp',{titre:'Les dernières semences',texte:'Les semences ont été consommées.',delta:[-5,-8,-14,-22]}],
  ['destin-afrique-operation.webp',{titre:"L'allié silencieux",texte:'La suspension évite une catastrophe.',delta:[11,6,4,12]}],
  ['destin-afrique-fortune.webp',{titre:'Le trimestre sacrifié',texte:'Les commandes garanties compensent le sacrifice.',delta:[4,5,0,20]}],
  ['destin-afrique-client-cadeau.webp',{titre:'Le contrat du client',texte:'Le client présente toujours le cadeau comme une faveur à lui rendre; la négociation se tend.',delta:[4,4,0,-8]}],
  ['destin-afrique-allie-remplace.webp',{titre:"L'allié silencieux",texte:'Le nouvel responsable ignore les détails du dossier; la faille subsiste et la confiance se dégrade.',delta:[-6,-13,-3,-8]}],
  ['destin-afrique-exclusivite-rompue.webp',{titre:"La promesse d'exclusivité",texte:'Le contrat prévoit une rupture rapide et le client se retire après quelques semaines.',delta:[-5,4,-7,-24]}],
  ['destin-afrique-ville-fete.webp',{titre:'La ville en fête',texte:'La fête continue après le départ. Vous arrivez à temps pour honorer votre engagement commercial.',delta:[-5,0,-3,12]}],
  ['destin-afrique-atelier-inutilise.webp',{titre:'Le trimestre sacrifié',texte:'Le contrat revient au concurrent; vos capacités restent inutilisées.',delta:[0,-4,-3,-15]}],
  ['destin-afrique-ville-fete-transport-manque.webp',{titre:'La ville en fête',texte:'Vous manquez le transport et payez une nuit de plus, mais conservez de nouveaux liens.',delta:[0,-6,-2,-9]}]
 ];
 for(const [expected,echo] of cases)assert.equal(choisirVisionAfricaine(echo)?.file,expected);
 assert.equal(choisirVisionAfricaine({titre:'Le coffre sans serrure',texte:'Vous décidez de sécuriser le coffre piégé.',delta:[0,0,0,0]}),null);
 assert.equal(choisirVisionAfricaine({titre:'Inventaire',texte:'Aucune conséquence',delta:[0,0,0,0]}),null);
 assert.equal(choisirVisionAfricaine({titre:'La ville en fête',texte:'Vous manquez le transport et payez une nuit de plus.',delta:[0,-6,-2,-9]})?.file,'destin-afrique-ville-fete-transport-manque.webp');
 assert.equal(choisirVisionAfricaine({titre:'Le trimestre sacrifié',texte:'Un concurrent accepte les conditions initiales.',delta:[0,-3,0,-12]}),null);
 assert.equal(choisirVisionAfricaine({titre:"L'allié silencieux",texte:"La correction locale ne suffit pas; l'opération doit être reprise.",delta:[-5,-5,-3,-9]}),null);
});