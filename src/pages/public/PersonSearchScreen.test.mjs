import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';

const read = path => readFile(new URL(path,import.meta.url),'utf8');
const url = code => `data:text/javascript;base64,${Buffer.from(code).toString('base64')}`;
const compile = code => ts.transpileModule(code,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2023,jsx:ts.JsxEmit.ReactJSX}}).outputText;
const jsx=url("export const jsx=(type,props)=>({type,props});export const jsxs=jsx;export const Fragment='fragment';");
const router=url("export const Link='a';");
const icons=url("export const ArrowLeft='icon',ArrowRight='icon',Check='icon',FileText='icon',ListOrdered='icon',Table2='icon',CalendarDays='calendar',Eye='icon',Info='icon',List='icon',MapPin='location',Plus='icon',Search='icon',UserPlus='icon',UserRound='icon',UsersRound='icon',Network='icon',X='icon',Activity='icon',Building2='icon',Globe='icon',House='icon',Link='icon',Mail='icon',Map='icon',MessageCircle='icon',Phone='icon',Tag='icon',VenusAndMars='icon',Award='icon',BookOpen='icon',BriefcaseBusiness='icon',Camera='icon',GraduationCap='icon',Layers='icon',Star='icon',Trash2='icon',Upload='icon',ClipboardCheck='icon',LockKeyhole='icon',Image='icon',Link2='icon',PencilLine='icon';");
const messageStub=url('export const vaovaoFr={},vaovaoMg={},tetiaranaFr={},tetiaranaMg={};');
const dictionaries={};
for(const lang of ['fr','mg']) dictionaries[lang]=(await import(url(compile(await read(`../../i18n/${lang}.ts`)).replace(/from (["'])([^"']+)\1/g,()=>`from ${JSON.stringify(messageStub)}`)))).default;
let screen=compile(await read('./PersonSearchScreen.tsx')).replace(/import ['"]\.\/PersonSearchScreen\.css['"];?/g,'');
screen=screen.replace(/from (["'])([^"']+)\1/g,(_,q,name)=>`from ${JSON.stringify({'react/jsx-runtime':jsx,'react-router-dom':router,'lucide-react':icons}[name])}`);
const screenUrl=url(screen);
const {PersonSearchScreen}=await import(screenUrl);
const mode=compile(await read('./PersonModeScreen.tsx')).replace(/import ['"]\.\/[^'"]+\.css['"];?/g,'').replace(/from (["'])([^"']+)\1/g,(_,q,name)=>`from ${JSON.stringify({'react/jsx-runtime':jsx,'lucide-react':icons}[name])}`);
const modeUrl=url(mode);
const identity=compile(await read('./PersonIdentityPresentation.tsx')).replace(/import ['"]\.\/[^'"]+\.css['"];?/g,'').replace(/from (["'])([^"']+)\1/g,(_,q,name)=>`from ${JSON.stringify({'react/jsx-runtime':jsx,'lucide-react':icons}[name])}`);
const identityUrl=url(identity);
const deps={
  react:url('export const useState=v=>globalThis.__searchHarness.state(v);export const useRef=v=>globalThis.__searchHarness.ref(v);export const useEffect=()=>{};'),
  'react/jsx-runtime':jsx,'react-router-dom':router,'lucide-react':icons,'./PersonSearchScreen':screenUrl,'./PersonModeScreen':modeUrl,'./PersonIdentityPresentation':identityUrl,
  '../../api/apiClient':url('export class ApiError extends Error{};'),
  '../../components/tetiarana/hooks':url('export const errorText=(e,t)=>t("tetiarana.invalid");'),
  '../../api/demandesInscription':url('export const rechercherPersonnesInscription=q=>globalThis.__searchHarness.search(q);'),
  '../../api/personnes':url('export const createPersonne=(...args)=>globalThis.__searchHarness.provisional(...args);export const createPersonneComplete=(...args)=>globalThis.__searchHarness.complete(...args);'),
  '../../api/photosPersonne':url('export const uploadPhotoPersonne=()=>{throw Error("Unexpected upload")};'),
  '../../api/personFormReferences':url('export const loadPersonCoreReferences=()=>Promise.resolve({});export const loadPersonCatalogReferences=()=>Promise.resolve({});'),
  '../../components/branches/BranchCreateModal':url("export const BranchCreateModal='family-dialog';"),
  '../../hooks/useLanguage':url('export const useLanguage=()=>({t:globalThis.__searchHarness.t,language:globalThis.__searchHarness.language});'),
};
const pageSource=await read('./PersonneNouvellePage.tsx');
const page=compile(pageSource).replace(/import ['"]\.\/Person(?:RelationModal|ProfilePresentation|ReviewPresentation)\.css['"];?/g,'').replace(/from (["'])([^"']+)\1/g,(_,q,name)=>{assert(deps[name],name);return `from ${JSON.stringify(deps[name])}`});
const {PersonneNouvellePage}=await import(url(page));
const fixtures=count=>Array.from({length:count},(_,i)=>({id:`fixture-${i}`,nom:'Même nom',prenom:'Même prénom',nom_usage:null,annee_naissance:i?null:1980,lieu_naissance:i?'Lieu fixture':null,email:'NOT_AUTHORIZED',ville:'NOT_IN_CONTRACT'}));
function nodes(tree,type){if(!tree)return[];if(Array.isArray(tree))return tree.flatMap(n=>nodes(n,type));if(typeof tree!=='object')return[];return [...(tree.type===type?[tree]:[]),...nodes(tree.props?.children,type)]}
function text(tree){if(tree==null||typeof tree==='boolean')return '';if(Array.isArray(tree))return tree.map(text).join(' ');if(typeof tree!=='object')return String(tree);return text(tree.props?.children)}
function harness({count=0,language='fr'}={}){
  const slots=[],calls=[];let index=0;
  const h={language,t:key=>key.split('.').reduce((v,k)=>v?.[k],dictionaries[language])??key,
    state(value){const i=index++;if(!(i in slots))slots[i]=value!==null&&typeof value==='object'?structuredClone(value):value;return[slots[i],v=>{slots[i]=typeof v==='function'?v(slots[i]):v}]},
    ref(value){const i=index++;if(!(i in slots))slots[i]={current:value};return slots[i]},
    search:async q=>{calls.push(q);return {data:fixtures(count)}},
  };
  function expand(node){if(Array.isArray(node))return node.map(expand);if(!node||typeof node!=='object')return node;if(typeof node.type==='function')return expand(node.type(node.props));return {...node,props:{...node.props,children:expand(node.props?.children)}}}
  const render=()=>{globalThis.__searchHarness=h;index=0;return expand(PersonneNouvellePage())};
  const submit=async query=>{nodes(render(),'input')[0].props.onChange({target:{value:query}});await nodes(render(),'form')[0].props.onSubmit({preventDefault(){}});return render()};
  return{h,calls,slots,render,submit,t:h.t};
}
const createButton=tree=>nodes(tree,'button').find(n=>n.props.className==='ps-create');

test('recherche préalable obligatoire et contrôle minimum conservé',async()=>{
  const x=harness();assert(!createButton(x.render()));assert.equal(nodes(x.render(),'ol')[0].props.children.length,3);
  const tree=await x.submit('x');assert.equal(x.calls.length,0);assert(!createButton(tree));assert(nodes(tree,'p').some(n=>n.props.role==='alert'));
});
for(const count of [0,1,3])test(`recherche réussie : ${count} résultat(s), création autorisée vers le choix existant`,async()=>{
  const x=harness({count});const tree=await x.submit('  Même nom  ');assert.deepEqual(x.calls,['Même nom']);assert(createButton(tree));
  if(count){assert.equal(nodes(tree,'article').length,count);assert(text(tree).includes(x.t('admin.duplicateResults').replace('{count}',String(count))));for(let i=0;i<count;i++)assert(nodes(tree,'a').some(n=>n.props.to===`/personnes/fixture-${i}`));}
  else{assert(text(tree).includes(x.t('admin.duplicateEmptyTitle')));assert.equal(nodes(tree,'article').length,0)}
  createButton(tree).props.onClick();assert.equal(x.slots[0],'mode');assert(text(x.render()).includes(x.t('admin.guidedModeTitle')));
});
test('chargement et échec après un succès : aucun résultat périmé ni accès à la création',async()=>{
  const x=harness({count:1});await x.submit('Nom');let reject;
  x.h.search=()=>new Promise((resolve,rejectPromise)=>{reject=rejectPromise});
  nodes(x.render(),'input')[0].props.onChange({target:{value:'Autre'}});const pending=nodes(x.render(),'form')[0].props.onSubmit({preventDefault(){}});
  let tree=x.render();assert(!createButton(tree));assert.equal(nodes(tree,'article').length,0);assert.equal(nodes(tree,'button').find(n=>n.props.className==='ps-search-button').props.disabled,true);assert(nodes(tree,'p').some(n=>n.props.role==='status'));assert(text(tree).includes(x.t('personSearch.loading')));assert.doesNotMatch(text(tree),/personSearch\./);
  reject(Error('Simulated network failure'));await pending;tree=x.render();assert(!createButton(tree));assert.equal(nodes(tree,'article').length,0);assert(!text(tree).includes(x.t('admin.duplicateEmptyTitle')));assert(nodes(tree,'p').some(n=>n.props.role==='alert'));
  x.h.search=async()=>({data:[]});tree=await x.submit('Nouvelle recherche');assert(createButton(tree));
});
test('données minimales réelles : homonymes distincts par UUID, année et lieu seulement',async()=>{
  const x=harness({count:3});const tree=await x.submit('Nom');assert.equal(nodes(tree,'article').length,3);assert(text(tree).includes('1980'));assert(text(tree).includes('Lieu fixture'));
  assert.doesNotMatch(text(tree),/NOT_AUTHORIZED|NOT_IN_CONTRACT/);assert.equal(nodes(tree,'calendar').length,1);assert.equal(nodes(tree,'location').length,2);
  const avatars=nodes(tree,'span').filter(n=>n.props.className==='ps-avatar');assert(avatars.every(n=>text(n)==='MM'));
});
test('FR/MG : messages traduits, compteur dynamique et absence de texte ajouté codé en dur',async()=>{
  assert.deepEqual(Object.keys(dictionaries.fr.personSearch),Object.keys(dictionaries.mg.personSearch));
  for(const language of ['fr','mg']){const x=harness({count:1,language});const tree=await x.submit('Nom');assert(text(tree).includes(x.t('personSearch.resultsInfo')));assert.doesNotMatch(text(tree),/personSearch\.|registration\.newForm\.searching/)}
});
test('styles limités à cet écran, responsive et contraste des boutons',async()=>{
  const css=await read('./PersonSearchScreen.css');const selectors=css.split('\n').map(s=>s.trim()).filter(s=>s.includes('{')&&!s.startsWith('@'));assert(selectors.every(s=>s.startsWith('.person-search-screen')));
  assert.match(css,/@container \(max-width: 500px\)/);assert.match(css,/@media \(max-width: 420px\)/);
  const lum=hex=>{const rgb=hex.match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]};
  for(const [a,b]of [['102b50','ff7900'],['ffffff','005bcb'],['005bcb','edf4ff']]){const l=[lum(a),lum(b)].sort((a,b)=>b-a);assert((l[0]+.05)/(l[1]+.05)>=4.5,a+'/'+b)}
});
test('écran de présentation sans API ni mutation et sans changement de progression',()=>{
  assert.equal(typeof PersonSearchScreen,'function');assert(pageSource.includes('progress={stepper(1)}'));assert(pageSource.includes('onCreate={() => setStage("mode")}'));
});

test('choix du mode : progression réelle et deux cartes sans clic global',async()=>{
  const x=harness();createButton(await x.submit('Nom')).props.onClick();const tree=x.render();
  const steps=nodes(tree,'ol')[0];assert.equal(steps.props.children.length,4);assert.equal(steps.props.children[1].props['aria-current'],'step');
  const cards=nodes(tree,'section').filter(n=>n.props.className?.includes('pm-card'));assert.equal(cards.length,2);assert(cards.every(n=>!n.props.onClick));
  assert.equal(nodes(tree,'li').length,10);assert.equal(nodes(tree,'button').length,3);
});
test('choix du mode : retour et deux ouvertures conservent le même brouillon et la recherche',async()=>{
  const x=harness({count:1});createButton(await x.submit('Nom conservé')).props.onClick();const draft=x.slots[1];draft.nom='Brouillon conservé';
  let tree=x.render();nodes(tree,'button').find(n=>n.props.className==='ps-back').props.onClick();assert.equal(x.slots[0],'search');assert.equal(nodes(x.render(),'input')[0].props.value,'Nom conservé');assert(createButton(x.render()));
  createButton(x.render()).props.onClick();tree=x.render();nodes(tree,'button').find(n=>n.props.className==='pm-start pm-start-guided').props.onClick();assert.equal(x.slots[0],'guided');assert.strictEqual(x.slots[1],draft);
  x.slots[0]='mode';nodes(x.render(),'button').find(n=>n.props.className==='pm-start pm-start-grouped').props.onClick();assert.equal(x.slots[0],'grouped');assert.strictEqual(x.slots[1],draft);assert.equal(x.calls.length,1);
});
test('choix du mode : FR/MG, styles isolés et organisation responsive',async()=>{
  for(const language of ['fr','mg']){const x=harness({language});createButton(await x.submit('Nom')).props.onClick();const content=text(x.render());for(const key of ['admin.newPersonModeHelp','admin.guidedModeTitle','admin.groupedModeTitle','admin.guidedStart','admin.groupedStart']){assert.notEqual(x.t(key),key);assert(content.includes(x.t(key)))}}
  const css=await read('./PersonModeScreen.css');const selectors=css.split('\n').map(s=>s.trim()).filter(s=>s.includes('{')&&!s.startsWith('@'));assert(selectors.every(s=>s.startsWith('.person-mode-screen')));
  assert.match(css,/grid-template-columns: repeat\(2,minmax\(0,1fr\)\)/);assert.match(css,/@container \(max-width: 620px\)/);assert.match(css,/grid-template-columns: 1fr/);assert.match(css,/prefers-reduced-motion/);
});

function field(tree,label){const node=nodes(tree,'label').find(n=>(Array.isArray(n.props.children)?n.props.children.filter(c=>typeof c==='string').join(''):text(n)).replace(/\s*\*\s*$/,'').trim()===label);assert(node,label);return nodes(node,'input')[0]??nodes(node,'select')[0]}
function identityHarness(stage='guided',language='fr'){
  const x=harness({language});x.render();x.slots[0]=stage;
  x.slots[3]=[{id:'alive',code:'VIVANT'},{id:'dead',code:'DECEDE'}];
  x.slots[5]=[{id:'r',nom:'Racine',type_element:{code:'RAZAMBE'},parent:null},{id:'t',nom:'Enfant',type_element:{code:'TARANAKA'},parent:{id:'r'}},{id:'s',nom:'Branche',type_element:{code:'SAMPANA'},parent:{id:'t'}}];
  x.slots[7]=[{id:'country',nom:'Pays fixture'}];x.slots[8]=[{id:'region',id_pays:'country',nom:'Région fixture'}];x.slots[9]=[{id:'city',id_region:'region',nom:'Commune fixture'}];return x;
}
const sections=tree=>nodes(tree,'div').find(n=>n.props.className==='pif-sections');
test('identité : mêmes composants et contrôles, différence e-mail préexistante conservée',()=>{
  const x=identityHarness();let tree=x.render();const guided=sections(tree);assert.equal(nodes(guided,'section').filter(n=>n.props.className?.startsWith('pif-card')).length,3);
  field(guided,x.t('registration.newForm.name')).props.onChange({target:{value:'Nom conservé'}});assert.equal(field(guided,x.t('registration.newForm.email')).props.type,'email');
  const controls=nodes(guided,'input').map(n=>[n.props.type,n.props.required??false]);x.slots[0]='grouped';tree=x.render();const grouped=sections(tree);
  assert.equal(field(grouped,x.t('registration.newForm.name')).props.value,'Nom conservé');assert.equal(field(grouped,x.t('registration.newForm.email')).props.type,'text');
  assert.deepEqual(nodes(grouped,'input').map(n=>[n.props.type==='text'?'email':n.props.type,n.props.required??false]),controls.map(([type,required])=>[type==='text'?'email':type,required]));
  assert.equal(nodes(tree,'ol').length,0);assert(!nodes(tree,'button').some(n=>text(n).includes(x.t('admin.continue'))));
});
test('identité : décès et dépendances pays/région/commune préservés dans les deux modes',()=>{
  for(const stage of ['guided','grouped']){const x=identityHarness(stage);let tree=sections(x.render());field(tree,x.t('registration.newForm.status')).props.onChange({target:{value:'dead'}});
    tree=sections(x.render());field(tree,x.t('registration.newForm.deathDate')).props.onChange({target:{value:'2000-01-01'}});field(tree,x.t('registration.newForm.status')).props.onChange({target:{value:'alive'}});assert.equal(x.slots[1].date_deces,'');
    tree=sections(x.render());assert.equal(field(tree,x.t('registration.newForm.region')).props.disabled,true);field(tree,x.t('registration.newForm.country')).props.onChange({target:{value:'country'}});
    tree=sections(x.render());field(tree,x.t('registration.newForm.region')).props.onChange({target:{value:'region'}});tree=sections(x.render());assert.equal(field(tree,x.t('registration.newForm.city')).props.disabled,false);
    field(tree,x.t('registration.newForm.city')).props.onChange({target:{value:'city'}});field(tree,x.t('registration.newForm.country')).props.onChange({target:{value:''}});assert.equal(x.slots[1].id_region,'');assert.equal(x.slots[1].id_ville,'');
  }
});
test('identité : hiérarchie familiale, ouverture intégrée et sélection du résultat conservées',()=>{
  for(const stage of ['guided','grouped']){const x=identityHarness(stage);let tree=sections(x.render());assert.equal(field(tree,x.t('admin.taranaka')).props.disabled,true);
    field(tree,x.t('admin.razambe')).props.onChange({target:{value:'r'}});tree=sections(x.render());field(tree,x.t('admin.taranaka')).props.onChange({target:{value:'t'}});tree=sections(x.render());assert.equal(field(tree,x.t('admin.sampana')).props.disabled,false);
    nodes(tree,'button').find(n=>n.props['aria-label']===x.t('admin.addSampana')).props.onClick();const dialog=nodes(x.render(),'family-dialog')[0];assert(dialog);assert.equal(dialog.props.initialTaranakaId,'t');
    dialog.props.onCreated({id:'s-new',nom:'Nouvelle branche',type_element:{code:'SAMPANA'},parent:{id:'t'}},{filiation_differee:true});assert.equal(x.slots[1].id_sampana,'s-new');assert.equal(x.calls.length,0);
  }
});
test('identité : modales hors du nouveau cadre, relations locales et navigation conservées',()=>{
  const x=identityHarness();let tree=x.render();const frame=nodes(tree,'section').find(n=>n.props.className==='person-search-screen person-identity-screen');assert(frame);
  nodes(sections(tree),'button').find(n=>text(n).includes(x.t('admin.addRelation'))).props.onClick();tree=x.render();assert(nodes(tree,'div').some(n=>n.props.role==='dialog'));
  const newFrame=nodes(tree,'section').find(n=>n.props.className==='person-search-screen person-identity-screen');assert(!nodes(newFrame,'div').some(n=>n.props.role==='dialog'));
  x.slots[1].relations=[{person:fixtures(1)[0],typeId:'parent'}];tree=sections(x.render());nodes(tree,'button').find(n=>text(n)===x.t('admin.remove')).props.onClick();assert.equal(x.slots[1].relations.length,0);
  const continueButton=nodes(x.render(),'button').find(n=>text(n).includes(x.t('admin.continue')));continueButton.props.onClick();assert.equal(x.slots[0],'profile');assert.equal(x.calls.length,0);
});
test('identité : FR/MG et styles strictement limités, sans navigateur ni modale',async()=>{
  for(const stage of ['guided','grouped'])for(const language of ['fr','mg']){const x=identityHarness(stage,language);const content=text(sections(x.render()));for(const key of ['admin.guidedSituationHelp','admin.guidedCoordinatesHelp','admin.guidedFamilyHelp']){assert.notEqual(x.t(key),key);assert(content.includes(x.t(key)))}}
  const css=await read('./PersonIdentityPresentation.css');const selectors=css.split('\n').map(s=>s.trim()).filter(s=>s.includes('{')&&!s.startsWith('@'));assert(selectors.every(s=>s.startsWith('.pif-sections')||s.startsWith('.person-identity-screen')||s.startsWith('.person-identity-grouped')));
  assert.match(css,/repeat\(4,minmax\(0,1fr\)\)/);assert.match(css,/@container \(max-width: 900px\)/);assert.match(css,/@container \(max-width: 480px\)/);
  assert.doesNotMatch(css,/tet-dialog|admin-relation-modal/);
});

function relationHarness({stage='guided',count=0,language='fr'}={}){
  const x=identityHarness(stage,language);x.slots[10]=[{id:'parent',libelle:'Parent fixture'}];x.slots[1].nom='Fiche principale conservée';
  x.h.search=async query=>{x.calls.push(query);return {data:fixtures(count)}};
  nodes(sections(x.render()),'button').find(n=>text(n).includes(x.t('admin.addRelation'))).props.onClick();
  return x;
}
const modal=x=>nodes(x.render(),'section').find(n=>n.props.className==='person-search-screen person-relation-dialog');
async function relationSubmit(x,query='Homonyme'){nodes(modal(x),'input')[0].props.onChange({target:{value:query}});await nodes(modal(x),'form')[0].props.onSubmit({preventDefault(){}});return modal(x)}
for(const count of [0,1,3])test(`relation : création provisoire accessible après ${count} résultat(s), dans les deux modes`,async()=>{
  for(const stage of ['guided','grouped']){const x=relationHarness({stage,count});assert(!createButton(modal(x)));let tree=await relationSubmit(x);assert(createButton(tree));assert.equal(nodes(tree,'article').length,count);
    createButton(tree).props.onClick();tree=modal(x);assert.equal(nodes(tree,'form').length,0);assert.equal(nodes(tree,'input').length+nodes(tree,'select').length,9);assert(text(tree).includes(x.t('admin.provisionalTitle')));assert.equal(x.slots[1].nom,'Fiche principale conservée');assert.equal(x.calls.length,1);
  }
});
test('relation : sélection précise d’un homonyme, définition directe et ajout au brouillon',async()=>{
  const x=relationHarness({count:3});let tree=await relationSubmit(x);const choices=nodes(tree,'button').filter(n=>n.props.className==='pr-select');assert.equal(choices.length,3);assert(nodes(tree,'a').some(n=>n.props.to==='/personnes/fixture-2'));
  choices[2].props.onClick();tree=modal(x);assert.equal(nodes(tree,'input').length,0);assert.equal(nodes(tree,'select').length,1);assert(!text(tree).includes(x.t('admin.provisionalHelp')));
  let add=nodes(tree,'button').find(n=>text(n).includes(x.t('admin.relationAdd')));assert.equal(add.props.disabled,true);nodes(tree,'select')[0].props.onChange({target:{value:'parent'}});tree=modal(x);add=nodes(tree,'button').find(n=>text(n).includes(x.t('admin.relationAdd')));assert.equal(add.props.disabled,false);add.props.onClick();
  assert.equal(x.slots[1].relations[0].person.id,'fixture-2');assert.equal(x.slots[1].relations[0].typeId,'parent');assert.equal(x.slots[1].nom,'Fiche principale conservée');assert(!modal(x));assert.equal(x.calls.length,1);
});
test('relation : fiche provisoire enregistrée au moment existant, nom requis et erreurs conservés',async()=>{
  const x=relationHarness({count:1});createButton(await relationSubmit(x)).props.onClick();let tree=modal(x);let calls=0;let release;
  x.h.provisional=payload=>{calls++;assert.equal(payload.id_element,null);assert(!('pin' in payload));return new Promise(resolve=>{release=resolve})};
  const create=()=>nodes(modal(x),'button').find(n=>n.props.className==='pr-primary');await create().props.onClick();assert.equal(calls,0);assert(text(modal(x)).includes(x.t('registration.newForm.requiredName')));
  field(modal(x),x.t('registration.newForm.name')).props.onChange({target:{value:'Nom provisoire'}});const pending=create().props.onClick();assert.equal(create().props.disabled,true);assert.equal(calls,1);
  release({data:{...fixtures(1)[0],id:'new-provisional',nom:'Nom provisoire'}});await pending;tree=modal(x);assert.equal(nodes(tree,'select').length,1);assert(text(tree).includes('Nom provisoire'));assert.equal(x.slots[1].relations.length,0);assert.equal(x.slots[1].nom,'Fiche principale conservée');
  nodes(tree,'select')[0].props.onChange({target:{value:'parent'}});nodes(modal(x),'button').find(n=>text(n).includes(x.t('admin.relationAdd'))).props.onClick();assert.equal(x.slots[1].relations[0].person.id,'new-provisional');
});
test('relation : seuil, chargement, erreur et absence de résultat restent distincts',async()=>{
  const x=relationHarness({count:1});let tree=await relationSubmit(x,'x');assert.equal(x.calls.length,0);assert(!createButton(tree));assert(nodes(tree,'p').some(n=>n.props.role==='alert'));
  await relationSubmit(x);let reject;let calls=0;x.h.search=()=>{calls++;return new Promise((resolve,rejectPromise)=>{reject=rejectPromise})};
  const form=nodes(modal(x),'form')[0];const pending=form.props.onSubmit({preventDefault(){}});await form.props.onSubmit({preventDefault(){}});tree=modal(x);assert.equal(calls,1);assert(!createButton(tree));assert.equal(nodes(tree,'article').length,0);assert(nodes(tree,'p').some(n=>n.props.role==='status'));
  reject(Error('Fixture failure'));await pending;tree=modal(x);assert(!createButton(tree));assert(!text(tree).includes(x.t('admin.relationNoResult')));assert(nodes(tree,'p').some(n=>n.props.role==='alert'));
});
test('relation : fermeture et retour conservent les données, étape provisoire facultative',async()=>{
  const x=relationHarness({count:1});nodes(await relationSubmit(x),'button').find(n=>n.props.className==='pr-select').props.onClick();let tree=modal(x);const steps=nodes(tree,'ol')[0].props.children;assert.equal(steps[1].props.className,'');assert.equal(steps[2].props['aria-current'],'step');
  nodes(tree,'button').find(n=>n.props.className==='pr-secondary').props.onClick();tree=modal(x);assert(createButton(tree));assert.equal(nodes(tree,'input')[0].props.value,'Homonyme');nodes(tree,'button').find(n=>n.props.className==='pr-close').props.onClick();assert(!modal(x));assert.equal(x.slots[1].nom,'Fiche principale conservée');
});
test('relation : parité FR/MG, bandeau singulier/pluriel, styles limités à la modale',async()=>{
  assert.deepEqual(Object.keys(dictionaries.fr.personRelation),Object.keys(dictionaries.mg.personRelation));
  for(const language of ['fr','mg'])for(const count of [1,3]){const x=relationHarness({language,count});const content=text(await relationSubmit(x));assert(content.includes(x.t(count===1?'personRelation.resultsInfoOne':'personRelation.resultsInfoMany')));assert.doesNotMatch(content,/personRelation\./)}
  const css=await read('./PersonRelationModal.css');const selectors=css.split('\n').map(s=>s.trim()).filter(s=>s.includes('{')&&!s.startsWith('@'));assert(selectors.every(s=>s.startsWith('.person-relation-')));assert.match(css,/max-height: 92dvh/);assert.match(css,/@container \(max-width: 480px\)/);
});

test('004-BIS : cadre blanc commun et progression conservés, modales exclues',()=>{
  const x=identityHarness();let tree=x.render();const frame=nodes(tree,'section').find(n=>n.props.className==='person-search-screen person-identity-screen');assert(frame);assert(sections(frame));assert(nodes(frame,'footer').some(n=>n.props.className==='admin-guided-footer pif-footer'));assert.equal(nodes(frame,'ol')[0].props.children.length,3);
  x.slots[0]='grouped';tree=x.render();const grouped=nodes(tree,'section').find(n=>n.props.className==='admin-guided-page admin-grouped-page person-identity-grouped');assert(grouped);assert(sections(grouped));assert.equal(nodes(grouped,'ol').length,0);
});
test('004-BIS : icônes décoratives communes sans changement des champs, dates natives intactes',()=>{
  for(const stage of ['guided','grouped']){const x=identityHarness(stage);let tree=sections(x.render());const icons=nodes(tree,'span').filter(n=>n.props.className==='pif-control-icon');assert.equal(icons.length,21);assert(icons.every(n=>n.props['aria-hidden']==='true'));
    const birth=field(tree,x.t('registration.newForm.birthDate'));assert.equal(birth.props.type,'date');const wrappers=nodes(tree,'div').filter(n=>n.props.className?.startsWith('pif-control-wrap'));assert(!wrappers.some(n=>nodes(n,'input').some(i=>i.props.type==='date')));
    field(tree,x.t('registration.newForm.name')).props.onChange({target:{value:'Nom réel saisi'}});assert.equal(x.slots[1].nom,'Nom réel saisi');field(tree,x.t('registration.newForm.status')).props.onChange({target:{value:'dead'}});tree=sections(x.render());assert.equal(nodes(tree,'span').filter(n=>n.props.className==='pif-control-icon').length,22);assert.equal(field(tree,x.t('registration.newForm.deathDate')).props.type,'date');
  }
});
test('004-BIS : fonds, accents, neutralité des icônes et contraste des actions Ajouter',async()=>{
  const css=await read('./PersonIdentityPresentation.css');assert.match(css,/border-left: 5px solid #ff7900/);assert.match(css,/li\.active small \{ background: #e3eeff/);assert.match(css,/pointer-events: none/);assert.match(css,/\.person-identity-grouped .*background: #fff/);
  const lum=hex=>{const a=hex.match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*a[0]+.7152*a[1]+.0722*a[2]};assert((lum('d9f7ee')+.05)/(lum('006f59')+.05)>=4.5);
});

function profileHarness(stage='profile',language='fr') {
  const x=identityHarness(stage,language);
  x.slots[11]=[{id:'domain-a',traductions:[{code_langue:'fr',libelle:'Domaine A'},{code_langue:'mg',libelle:'Sehatra A'}]},{id:'domain-b',traductions:[{code_langue:'fr',libelle:'Domaine B'}]}];
  for(const [slot,prefix]of [[12,'activity'],[13,'skill'],[14,'interest']])x.slots[slot]=Array.from({length:8},(_,i)=>({id:prefix+'-'+i,id_domaine_activite:i===7?'domain-b':'domain-a',traductions:[{code_langue:'fr',libelle:prefix+' '+i},{code_langue:'mg',libelle:prefix+' MG '+i}]}));
  return x;
}
const profile=x=>nodes(x.render(),'div').find(n=>n.props.className==='pif-sections person-profile-sections');
const profileCards=x=>nodes(profile(x),'section').filter(n=>n.props.className?.startsWith('pif-card'));
const chips=tree=>nodes(tree,'button').filter(n=>n.props.className==='reference-chip');
const selectedCards=tree=>nodes(tree,'article').filter(n=>n.props.className==='admin-profile-selected');
test('profil : mêmes quatre rubriques, numérotation propre à chaque mode, progression conservée',()=>{
  for(const stage of ['profile','grouped']){const x=profileHarness(stage);const cards=profileCards(x);assert.equal(cards.length,4);const headings=cards.map(n=>text(nodes(n,'h2')[0]));assert(headings[0].startsWith(stage==='grouped'?'4.':'1.'));assert(headings[3].startsWith(stage==='grouped'?'7.':'4.'));const tree=x.render();assert.equal(nodes(tree,'ol').length,stage==='profile'?1:0);}
});
test('profil : activité, domaine, recherche et cinq informations complémentaires conservés',()=>{
  for(const stage of ['profile','grouped']){const x=profileHarness(stage);let card=profileCards(x)[0];assert.equal(chips(card).length,6);nodes(card,'select')[0].props.onChange({target:{value:'domain-b'}});card=profileCards(x)[0];assert.equal(chips(card).length,1);
    chips(card)[0].props.onClick();assert.equal(x.slots[1].activites[0].id_activite,'activity-7');card=profileCards(x)[0];let selected=selectedCards(card)[0];const details=nodes(selected,'input');assert.equal(details.length,5);assert(text(selected).includes(x.t('registration.newForm.diploma')));
    details.forEach((node,i)=>node.props.onChange({target:{value:'Détail '+i}}));assert.equal(x.slots[1].activites[0].diplome_ou_apprentissage,'Détail 4');assert.equal(x.slots[1].activites[0].formations,'Détail 2');
    nodes(card,'select')[0].props.onChange({target:{value:''}});field(profileCards(x)[0],x.t('registration.newForm.searchActivity')).props.onChange({target:{value:'activity 1'}});card=profileCards(x)[0];assert.equal(chips(card).length,1);chips(card)[0].props.onClick();assert.equal(x.slots[1].activites.length,2);assert.equal(x.slots[1].activites[0].diplome_ou_apprentissage,'Détail 4');
    nodes(selectedCards(profileCards(x)[0])[1],'button')[0].props.onClick();assert.equal(x.slots[1].activites.length,1);assert.equal(x.calls.length,0);
  }
});
test('profil : compétences, partage et intérêts sélectionnés/supprimés dans les deux modes',()=>{
  for(const stage of ['profile','grouped']){const x=profileHarness(stage);field(profileCards(x)[1],x.t('registration.newForm.searchSkill')).props.onChange({target:{value:'skill 3'}});let card=profileCards(x)[1];assert.equal(chips(card).length,1);chips(card)[0].props.onClick();assert.equal(x.slots[1].competences[0].partageable,false);
    card=profileCards(x)[1];const selected=selectedCards(card)[0];const checkbox=nodes(selected,'input')[0];assert.equal(checkbox.props.checked,false);checkbox.props.onChange({target:{checked:true}});assert.equal(x.slots[1].competences[0].partageable,true);
    field(profileCards(x)[2],x.t('registration.newForm.searchInterest')).props.onChange({target:{value:'interest 2'}});card=profileCards(x)[2];chips(card)[0].props.onClick();assert.equal(x.slots[1].centres[0].id_centre_interet,'interest-2');nodes(selectedCards(profileCards(x)[2])[0],'button')[0].props.onClick();nodes(selectedCards(profileCards(x)[1])[0],'button')[0].props.onClick();assert.equal(x.slots[1].centres.length,0);assert.equal(x.slots[1].competences.length,0);
  }
});
test('profil : Voir plus affiche le reste réel, limite existante des activités conservée',()=>{
  for(const stage of ['profile','grouped']){const x=profileHarness(stage);for(const i of [0,1,2]){let card=profileCards(x)[i];assert.equal(chips(card).length,6);const more=nodes(card,'button').find(n=>n.props.className==='admin-catalog-toggle');assert(text(more).includes('(2)'));more.props.onClick();assert.equal(chips(profileCards(x)[i]).length,8)}
    x.slots[1].activites=Array.from({length:20},(_,i)=>({id_activite:'selected-'+i}));const chip=chips(profileCards(x)[0])[0];if(stage==='profile')assert.equal(chip.props.disabled,true);else{assert.equal(chip.props.disabled,false);chip.props.onClick();assert.equal(x.slots[1].activites.length,20)}
  }
});
test('profil : photo facultative, formats et plafond, remplacement et retrait réutilisés',()=>{
  for(const stage of ['profile','grouped']){const x=profileHarness(stage);let card=profileCards(x)[3];let file=nodes(card,'input').find(n=>n.props.type==='file');assert.equal(file.props.accept,'image/jpeg,image/png,image/webp');
    for(const invalid of [{type:'image/gif',size:5},{type:'image/png',size:5*1024*1024+1}]){file.props.onChange({target:{files:[invalid]}});assert.equal(x.slots[1].photo,null)}
    file.props.onChange({target:{files:[{name:'photo-fixture.png',type:'image/png',size:1024}]}});assert.equal(x.slots[1].photo.name,'photo-fixture.png');x.slots[37]='blob:mock-preview';card=profileCards(x)[3];assert.equal(nodes(card,'img')[0].props.src,'blob:mock-preview');assert(text(card).includes('photo-fixture.png'));assert(text(card).includes(x.t('admin.photoReplace')));
    file=nodes(card,'input').find(n=>n.props.type==='file');file.props.onChange({target:{files:[{name:'replacement.jpg',type:'image/jpeg',size:2048}]}});assert.equal(x.slots[1].photo.name,'replacement.jpg');nodes(profileCards(x)[3],'button').find(n=>n.props.className==='admin-photo-remove').props.onClick();assert.equal(x.slots[1].photo,null);assert.equal(x.calls.length,0);
  }
});
test('profil : navigation conserve les sélections ; FR/MG et CSS isolés',async()=>{
  const x=profileHarness();chips(profileCards(x)[1])[0].props.onClick();const draft=x.slots[1];const previous=nodes(x.render(),'button').find(n=>n.props.onClick&&text(n).trim()===x.t('registration.newForm.previous'));previous.props.onClick();assert.equal(x.slots[0],'guided');assert.strictEqual(x.slots[1],draft);x.slots[0]='profile';nodes(x.render(),'button').find(n=>text(n).includes(x.t('admin.continue'))).props.onClick();assert.equal(x.slots[0],'validation');assert.strictEqual(x.slots[1],draft);
  assert.deepEqual(Object.keys(dictionaries.fr.personProfile),Object.keys(dictionaries.mg.personProfile));for(const language of ['fr','mg']){const h=profileHarness('profile',language);assert.doesNotMatch(text(profile(h)),/personProfile\./)}
  const css=await read('./PersonProfilePresentation.css');assert(css.split('\n').map(s=>s.trim()).filter(s=>s.includes('{')&&!s.startsWith('@')).every(s=>s.startsWith('.person-profile-sections')));assert.match(css,/object-fit: contain/);assert.match(css,/@container \(max-width: 700px\)/);
});

function reviewHarness(stage='validation',language='fr'){
  const x=profileHarness(stage,language);const d=x.slots[1];Object.assign(d,{nom:'Nom de la fiche',prenom:'Prénom',adresse:'Adresse saisie',telephone:'Téléphone saisi',email:'contact@example.invalid',id_razambe:'r',id_taranaka:'t',id_sampana:'s',id_statut:'alive'});
  d.activites=[{id_activite:'activity-0',lieu_travail:'Lieu de travail saisi',etude_en_cours:null,formations:null,experience_anterieur:null,diplome_ou_apprentissage:'Diplôme saisi'}];d.competences=[{id_competence:'skill-0',partageable:false},{id_competence:'skill-1',partageable:true}];d.centres=[{id_centre_interet:'interest-0'}];d.relations=[{person:fixtures(1)[0],typeId:'parent'}];return x;
}
const review=x=>nodes(x.render(),'div').find(n=>n.props.className==='pif-sections person-review-sections');
const reviewCards=x=>nodes(review(x),'article').filter(n=>n.props.className==='admin-complete-card');
const finalButton=x=>nodes(x.render(),'button').find(n=>n.props.onClick&&(text(n)===x.t('admin.completeCreate')||text(n)===x.t('admin.completeCreating')));
test('validation : six groupes radios natifs, ordre et correspondances PRIVE/MEMBRES inchangés',()=>{
  for(const stage of ['validation','grouped']){const x=reviewHarness(stage);const tree=review(x);const fields=nodes(tree,'fieldset');assert.equal(fields.length,6);const radios=nodes(tree,'input').filter(n=>n.props.type==='radio');assert.equal(radios.length,12);assert.equal(radios.filter(n=>n.props.checked).length,6);assert.deepEqual(fields.map(n=>nodes(n,'input')[0].props.name),['email','telephone','whatsapp','facebook','adresse','photo']);
    for(const name of ['email','telephone','whatsapp','facebook','adresse','photo']){const pair=radios.filter(n=>n.props.name===name);assert.deepEqual(pair.map(n=>n.props.value),['PRIVE','MEMBRES']);assert.equal(pair[0].props.checked,true);pair[1].props.onChange();assert.equal(x.slots[1].confidentialite[name],'MEMBRES');pair[0].props.onChange();assert.equal(x.slots[1].confidentialite[name],'PRIVE')}
  }
});
test('validation : récapitulatif réel, compteurs et photo identiques dans les deux modes',()=>{
  for(const stage of ['validation','grouped']){const x=reviewHarness(stage);let cards=reviewCards(x);assert.equal(cards.length,6);assert(text(cards[0]).includes('Nom de la fiche'));assert(text(cards[0]).includes('Racine'));assert(text(cards[0]).includes('→'));assert(text(cards[0]).replace(/\s+/g,' ').includes(': 1'));
    assert(text(cards[1]).includes('Adresse saisie'));assert(text(cards[1]).includes('contact@example.invalid'));assert(text(nodes(cards[2],'h3')[0]).includes('(1)'));assert(text(nodes(cards[3],'h3')[0]).includes('(2)'));assert(text(nodes(cards[4],'h3')[0]).includes('(1)'));assert(text(cards[3]).includes(x.t('registration.newForm.notShareable')));assert(text(cards[3]).includes(x.t('registration.newForm.shareable')));assert(text(cards[5]).includes(x.t('admin.completeNoPhoto')));
    x.slots[1].photo={name:'private-photo.png',size:1024,type:'image/png'};x.slots[37]='blob:fixture-review';cards=reviewCards(x);assert.equal(nodes(cards[5],'img')[0].props.src,'blob:fixture-review');assert.equal(nodes(review(x),'button').filter(n=>text(n).trim()===x.t('admin.edit')).length,6);
  }
});
test('validation : Modifier dans le guidé conserve données, sélections, photo et confidentialité',()=>{
  const x=reviewHarness();x.slots[1].photo={name:'photo.png'};x.slots[1].confidentialite.email='MEMBRES';const draft=x.slots[1];
  for(let i=0;i<6;i++){x.slots[0]='validation';nodes(reviewCards(x)[i],'button')[0].props.onClick();assert.equal(x.slots[0],i<2?'guided':'profile');assert.strictEqual(x.slots[1],draft);assert.equal(x.slots[1].confidentialite.email,'MEMBRES');assert.equal(x.slots[1].photo.name,'photo.png');assert.equal(x.slots[1].relations.length,1)}
});
test('validation : Modifier regroupé recentre et focalise sans quitter ce mode',()=>{
  const x=reviewHarness('grouped');const previous=globalThis.document;const calls=[];
  globalThis.document={querySelector(selector){calls.push(['section',selector]);return {scrollIntoView:options=>calls.push(['scroll',options]),querySelector:selector=>({focus:options=>calls.push(['focus',selector,options])})}}};
  try{for(let i=0;i<6;i++){nodes(reviewCards(x)[i],'button')[0].props.onClick();assert.equal(x.slots[0],'grouped')}assert.deepEqual(calls.filter(n=>n[0]==='section').map(n=>n[1]),['identity','coordinates','activity','skill','interest','photo'].map(n=>'.admin-grouped-page .pif-'+n));assert.equal(calls.filter(n=>n[0]==='focus').length,6);assert.equal(nodes(x.render(),'ol').length,0)}finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous}
});
test('validation : soumission simulée unique, valeurs privées préservées et réussite confirmée',async()=>{
  for(const stage of ['validation','grouped']){const x=reviewHarness(stage);nodes(review(x),'input').find(n=>n.props.name==='telephone'&&n.props.value==='MEMBRES').props.onChange();let release;const calls=[];x.h.complete=payload=>{calls.push(structuredClone(payload));return new Promise(resolve=>{release=resolve})};
    const button=finalButton(x);assert.equal(button.props.disabled,false);const pending=button.props.onClick();button.props.onClick();assert.equal(calls.length,1);assert.equal(finalButton(x).props.disabled,true);assert.equal(finalButton(x).props['aria-busy'],true);assert.equal(calls[0].confidentialite.telephone,'MEMBRES');assert.equal(calls[0].confidentialite.email,'PRIVE');assert.equal(calls[0].confidentialite.photo,'PRIVE');assert.equal(calls[0].competences[0].partageable,false);assert.equal(calls[0].personne.id_element,'s');assert.equal(calls[0].relations[0].id_personne_liee,'fixture-0');
    release({data:{id_personne:'created-by-fixture'}});await pending;assert(nodes(x.render(),'a').some(n=>n.props.to==='/personnes/created-by-fixture'));if(stage==='validation')assert(text(x.render()).includes(x.t('admin.completeSuccess')));
  }
});
test('validation : erreur, reprise d’une proposition gelée et navigation précédente conservées',async()=>{
  const x=reviewHarness();x.slots[0]='guided';nodes(sections(x.render()),'button').find(n=>n.props['aria-label']===x.t('admin.addRazambe')).props.onClick();nodes(x.render(),'family-dialog')[0].props.onProposed({operation_id:'fixture-operation',element:{type:'RAZAMBE',nom:'Proposition conservée',parent_id:null}});x.slots[0]='validation';
  const calls=[];x.h.complete=async payload=>{calls.push(structuredClone(payload));if(calls.length===1)throw Error('Fixture lost response');return {data:{id_personne:'resumed-fixture'}}};await finalButton(x).props.onClick();assert(text(x.render()).includes(x.t('tetiarana.uncertain')));assert.equal(x.slots[1].nom,'Nom de la fiche');assert.equal(finalButton(x).props.disabled,false);await finalButton(x).props.onClick();assert.equal(calls.length,2);assert.deepEqual(calls[0],calls[1]);assert.equal(calls[0].element_represente.operation_id,'fixture-operation');
  const previous=reviewHarness();const draft=previous.slots[1];nodes(previous.render(),'button').find(n=>text(n).trim()===previous.t('registration.newForm.previous')).props.onClick();assert.equal(previous.slots[0],'profile');assert.strictEqual(previous.slots[1],draft);
});
test('validation : parité FR/MG et styles isolés, cartes sans hauteur fixe',async()=>{
  assert.deepEqual(Object.keys(dictionaries.fr.personReview),Object.keys(dictionaries.mg.personReview));for(const language of ['fr','mg'])for(const stage of ['validation','grouped']){const x=reviewHarness(stage,language);const content=text(review(x));assert(content.includes(x.t('personReview.privacyTitle')));assert(content.includes(x.t('personReview.reviewHelp')));assert.doesNotMatch(content,/personReview\./)}
  const css=await read('./PersonReviewPresentation.css');assert(css.split('\n').map(s=>s.trim()).filter(s=>s.includes('{')&&!s.startsWith('@')).every(s=>s.startsWith('.person-review-')));assert.match(css,/repeat\(2,minmax\(0,1fr\)\)/);assert.match(css,/@container \(max-width: 620px\)/);assert.match(css,/\.admin-complete-card \{[^}]*min-height: 0/);
});
