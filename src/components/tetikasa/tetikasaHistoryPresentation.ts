// Read-only projection. Keys are whitelisted; unknown/private snapshot data is never rendered.
export const historyText={fr:{absent:'Non renseignée',unknown:'Information non identifiable',unavailable:'Ce relevé ne permet pas de présenter le détail avec certitude.',before:'Avant',after:'Après',detail:'Détail des modifications',changes:'modification(s) dans ce relevé',recorded:'Événement enregistré',event:'Événement du projet',added:'Ajout',removed:'Suppression',changed:'Modification',unmatched:'Éléments sans identité stable : rapprochement indisponible'},mg:{absent:'Tsy voafaritra',unknown:'Antsipirihany tsy fantatra',unavailable:'Tsy ampy ny angona hahafantarana marina ny antsipirihany.',before:'Talohan’ny fanovana',after:'Taorian’ny fanovana',detail:'Antsipirihan’ny fanovana',changes:'fanovana voarakitra',recorded:'Zava-nitranga voarakitra',event:'Zava-nitranga amin’ny tetikasa',added:'Fanampiana',removed:'Fanesorana',changed:'Fanovana',unmatched:'Tsy misy famantarana maharitra: tsy azo ampitahaina'}}
const fields:Record<string,[string,string]>={titre:['Titre','Lohateny'],description:['Description','Famaritana'],raison:['Raison','Antony'],objectif:['Objectif','Tanjona'],beneficiaires:['Bénéficiaires','Tombontsoa'],lieu:['Lieu','Toerana'],lieu_non_defini:['Lieu non défini','Toerana tsy voafaritra'],date_debut_prevue:['Date de début prévue','Daty fiandohana vinavinaina'],date_fin_prevue:['Date de fin prévue','Daty fiafarana vinavinaina'],devise:['Devise','Sandam-bola'],designation:['Désignation','Anarana'],quantite:['Quantité','Habetsahana'],unite:['Unité','Venty'],observation:['Observations','Fanamarihana'],prix_unitaire_estime:['Prix unitaire estimé','Vidiny isanisany vinavinaina'],ordre:['Ordre','Laharana'],type_responsabilite:['Fonction','Andraikitra'],type_ressource:['Catégorie de ressource','Karazana loharano'],responsables:['Responsables','Tompon’andraikitra'],actions:['Actions','Asa'],ressources:['Ressources','Loharano'],budget:['Budget prévisionnel','Teti-bola vinavinaina'],id_personne:['Personne désignée','Olona voatendry'],id_responsable:['Responsable désigné','Tompon’andraikitra voatendry']}
const enums:Record<string,[string,string]>={PRINCIPAL:['Responsable principal','Tompon’andraikitra lehibe'],ASSOCIE:['Responsable associé','Tompon’andraikitra mpiara-miasa'],OLONA:['Personnes','Olona'],FAHAIZA_MANAO:['Compétences','Fahaiza-manao'],FITAOVANA_ZAVATRA:['Matériel / objets','Fitaovana / Zavatra'],FITATERANA:['Transport','Fitaterana'],TOERANA:['Lieu','Toerana'],HAFA:['Autre','Hafa']}
const uuid=/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/ig
export function safeHistoryValue(value:unknown,language:'fr'|'mg'):string{
 const c=historyText[language],i=language==='fr'?0:1
 if(value==null||value==='')return c.absent
 if(typeof value==='boolean')return language==='fr'?(value?'Oui':'Non'):(value?'Eny':'Tsia')
 if(typeof value!=='string'&&typeof value!=='number')return c.unavailable
 const text=String(value);if(enums[text])return enums[text][i]
 return text.replace(uuid,c.unknown)
}
type Change={label:string;before:string;after:string}
type Row=Record<string,unknown>
const record=(v:unknown):Row=>v!=null&&typeof v==='object'&&!Array.isArray(v)?v as Row:{}
const equal=(a:unknown,b:unknown)=>JSON.stringify(a??null)===JSON.stringify(b??null)
export function historyChanges(before:unknown,after:unknown,language:'fr'|'mg'):Change[]{
 const result:Change[]=[],c=historyText[language],i=language==='fr'?0:1
 const walk=(left:Row,right:Row,prefix='')=>{
 for(const key of new Set([...Object.keys(left),...Object.keys(right)])){
 if(!fields[key]||equal(left[key],right[key]))continue
 const label=prefix+fields[key][i],a=left[key],b=right[key]
 if(['responsables','actions','ressources','budget'].includes(key)){
  // Missing sides are unknown, not an empty collection. Never invent removals.
  if(!Array.isArray(a)||!Array.isArray(b)){result.push({label,before:c.unavailable,after:c.unavailable});continue}
  const old=a.map(record),next=b.map(record)
  const stable=(row:Row)=>typeof row.id==='string'?row.id:key==='responsables'&&typeof row.id_personne==='string'?row.id_personne:null
  const ids=new Set([...old,...next].map(stable).filter((id):id is string=>id!=null))
  for(const id of ids){const l=old.find(r=>stable(r)===id),r=next.find(r=>stable(r)===id)
   if(l&&r){const caption=safeHistoryValue(r.designation??r.titre??r.description??r.type_responsabilite,language);walk(l,r,label+' · '+caption+' · ')}
   else {const row=l??r!;const caption=safeHistoryValue(row.titre??row.designation??row.description??row.type_responsabilite,language)
    result.push({label:label+' · '+(l?c.removed:c.added),before:l?caption:c.absent,after:r?caption:c.absent})
    // Show the full whitelisted values of the added/removed element, without pairing by index.
    walk(l??{},r??{},label+' · ')
   }
  }
  if(old.some(r=>!stable(r))||next.some(r=>!stable(r)))result.push({label:label+' · '+c.unmatched,before:String(old.filter(r=>!stable(r)).length),after:String(next.filter(r=>!stable(r)).length)})
 }else {const format=(v:unknown)=>key==='quantite'&&typeof v==='string'?safeHistoryValue(v.replace(/(\.\d*?[1-9])0+$|\.0+$/,'$1'),language):safeHistoryValue(v,language);result.push({label,before:format(a),after:format(b)})}
 }
 }
 walk(record(before),record(after));return result
}
