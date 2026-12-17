import type {TransparencyPage,TransparencyRow} from '../../types/tetikasaDelivery'

export type ProjectFilter='all'|'open'|'notOpen'|'finished'
export const listFr={
 title:'Les projets de l’Église',subtitle:'Cette page présente les projets de l’Église et les façons dont les membres peuvent les soutenir.',
 table:'Les projets de l’Église',all:'Tous',open:'Ouverts',notOpen:'Pas encore ouverts',finished:'Terminés',
 group:'Indicateurs · périmètre et devise',unassigned:'Périmètre non renseigné',allProjects:'Tous les projets consultables, périmètres et devises distincts.',
 count:'Projets consultables',budget:'Budget prévisionnel total',money:'Donations monétaires affectées',nonMoney:'Apports non monétaires valorisés',
 received:'Apports affectés',need:'Besoin restant',coverage:'Couverture budgétaire',state:'État du projet',project:'Projet',
 participate:'Handray anjara',participateHelp:'Vous pouvez soutenir les projets de ces différentes façons :',choose:'Sélectionnez un projet ouvert dans la liste pour participer.',
 moneyTitle:'Lela-vola',moneyHelp:'Une participation monétaire directe pour soutenir le projet.',
 otherTitle:'Fanomezana hafa',otherHelp:'Matériel, travail ou compétences, transport et autres prestations utiles au projet.',
 promise:'TONONA',promiseTag:'Promesse',promiseHelp:'Une promesse de participation future, qui ne constitue pas une réception effective.',
 openedTitle:'Projets ouverts aux participations',openedHelp:'Ces projets MISOKATRA sont actuellement ouverts aux participations des membres.',
 noOpen:'Aucun projet ouvert aux participations.',shown:'Projets affichés',viewOpen:'Voir tous les projets ouverts',
 remember:'À garder à l’esprit',openHelp:'Un projet MISOKATRA est ouvert aux participations.',workHelp:'L’ouverture aux participations ne signifie pas que les travaux ont commencé.',
 promiseNote:'TONONA est une promesse, et non une contribution reçue.',validated:'Seules les réceptions validées sont officielles.',
 unavailable:'Indisponible',loading:'Chargement des indicateurs…',retry:'Réessayer',noPhoto:'Aucune photographie disponible',photoError:'Photographie indisponible',photo:'Photographie du projet',
 shortcuts:'Accès utiles',neutral:'État non disponible',physical:'Réalisation',empty:'Aucun projet pour ce filtre.',emptyHelp:'Essayez un autre filtre pour consulter les autres projets.',
}
export const listMg:typeof listFr={
 title:'Ny tetikasan’ny Fiangonana',subtitle:'Ity pejy ity dia mampiseho ny tetikasan’ny fiangonana sy ny fomba ahafahan’ny mpikambana manohana azy.',
 table:'Tetikasan’ny fiangonana',all:'Rehetra',open:'Misokatra',notOpen:'Tsy mbola misokatra',finished:'Efa vita',
 group:'Famantarana · sehatra sy vola',unassigned:'Sehatra tsy voafaritra',allProjects:'Ny tetikasa rehetra azo jerena, avahana ny sehatra sy ny vola.',
 count:'Tetikasa azo jerena',budget:'Teti-bola manontolo',money:'Lela-vola voatokana',nonMoney:'Sandan’ny fanomezana hafa',
 received:'Fandraisan’anjara voatokana',need:'Sisa ilaina',coverage:'Fahafenoan’ny tetibola',state:'Toetry ny tetikasa',project:'Tetikasa',
 participate:'Handray anjara',participateHelp:'Azonao tohanana amin’ireto fomba ireto ny tetikasa:',choose:'Misafidiana tetikasa misokatra ao amin’ny lisitra mba handray anjara.',
 moneyTitle:'Lela-vola',moneyHelp:'Fandraisana anjara ara-bola mivantana ho fanohanana ny tetikasa.',
 otherTitle:'Fanomezana hafa',otherHelp:'Fitaovana, akora, asa na serivisy ilaina amin’ny tetikasa.',
 promise:'TONONA',promiseTag:'Fampanantenana',promiseHelp:'Fampanantenana handray anjara any aoriana (tsy vola voaray izao).',
 openedTitle:'Tetikasa nosokafana ho an’ny fandraisan’anjara',openedHelp:'Ireto ny tetikasa MISOKATRA, ka azon’ny mpikambana andraisana anjara amin’izao fotoana izao.',
 noOpen:'Tsy misy tetikasa misokatra ho an’ny fandraisan’anjara.',shown:'Tetikasa aseho',viewOpen:'Hijery ny tetikasa misokatra rehetra',
 remember:'Zava-dehibe hatao ao an-tsaina',openHelp:'Ny tetikasa misy sata MISOKATRA dia misokatra ho an’ny fandraisan’anjara.',workHelp:'Ny fanokafana ho an’ny fandraisan’anjara dia tsy midika fa efa nanomboka ny asa.',
 promiseNote:'TONONA dia fampanantenana fotsiny, fa tsy vola voaray.',validated:'Ny fandraisana voamarina ihany no ofisialy.',
 unavailable:'Tsy azo alaina',loading:'Eo am-pakana ny famantarana…',retry:'Hanandrana indray',noPhoto:'Tsy mbola misy sary',photoError:'Tsy azo alaina ny sary',photo:'Sarin’ny tetikasa',
 shortcuts:'Rohy ilaina',neutral:'Tsy azo alaina ny sata',physical:'Fanatanterahana',empty:'Tsy misy tetikasa amin’ity sivana ity.',emptyHelp:'Misafidiana sivana hafa mba hijerena ny tetikasa hafa.',
}

export function isListedProjectOpen(project:TransparencyRow|undefined){
 return project?.statut==='MISOKATRA'&&project.cloture_etat!=='CLOTURE'
}
export function matchesProjectFilter(project:TransparencyRow|undefined,filter:ProjectFilter){
 if(filter==='all')return true
 if(!project)return false
 if(filter==='open')return isListedProjectOpen(project)
 if(filter==='finished')return project.realisation_etat==='TERMINE'
 return project.statut!=='MISOKATRA'&&project.cloture_etat!=='CLOTURE'&&project.realisation_etat!=='TERMINE'
}

// Collect every authorized page before applying local filters. No financial aggregation.
export async function collectProjectPages(read:(query:URLSearchParams)=>Promise<TransparencyPage>){
 const first=await read(new URLSearchParams({page:'1'})),items=[...first.items]
 for(let page=2;page<=Math.ceil(first.pagination.total/first.pagination.limit);page++){
  const next=await read(new URLSearchParams({page:String(page)}))
  if(next.pagination.total!==first.pagination.total)throw Error('Project catalogue changed')
  items.push(...next.items)
 }
 if(new Set(items.map(p=>p.id)).size!==first.pagination.total)throw Error('Incomplete project catalogue')
 return {...first,items}
}
