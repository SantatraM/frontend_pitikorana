import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';
const source=p=>readFile(new URL(p,import.meta.url),'utf8');
const url=s=>`data:text/javascript;base64,${Buffer.from(s).toString('base64')}`;
const compile=s=>ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2023,jsx:ts.JsxEmit.ReactJSX}}).outputText;
const react=url(`export const useState=v=>globalThis.__familyHarness.state(v);export const useRef=v=>globalThis.__familyHarness.ref(v);export const useEffect=()=>{};`);
const jsx=url(`export const jsx=(type,props)=>({type,props});export const jsxs=jsx;export const Fragment='fragment';`);
const lang=url(`export const useLanguage=()=>({t:k=>k});`);
const auth=url(`export const useAuth=()=>({user:{compte:{role:globalThis.__familyHarness.role}}});`);
const api=url(`export class ApiError extends Error{};export const apiClient=(...args)=>globalThis.__familyHarness.api(...args);`);
const icons=url(`export const UserPlus='icon';export const Info='icon';`);
const shared=url(`export const TreePin='pin';export const Failure='failure';`);
const deps={'react':react,'react/jsx-runtime':jsx,'lucide-react':icons,'../../hooks/useLanguage':lang,'../../hooks/useAuth':auth,'../../api/apiClient':api,'../tetiarana/Shared':shared};
const compiled=compile(await source('./BranchCreateModal.tsx')).replace(/from (["'])([^"']+)\1/g,(_,q,name)=>{assert(deps[name],name);return `from ${JSON.stringify(deps[name])}`});
const {BranchCreateModal}=await import(url(compiled));
function harness(props={}){
 const values=[];let index=0;const calls=[],created=[],proposals=[];let closed=0;
 const h={role:'MEMBRE',state(initial){const i=index++;if(!(i in values))values[i]=initial;return[values[i],v=>{values[i]=typeof v==='function'?v(values[i]):v}]},ref(initial){const i=index++;if(!(i in values))values[i]={current:initial};return values[i]},api:async(path,options)=>{calls.push({path,options});return{success:true,data:{element_id:'new-element',filiation_differee:true}}}};
 const p={open:true,elements:[],typesElement:[{id:'type-root',code:'RAZAMBE'}],initialType:'RAZAMBE',onClose:()=>{closed++},onCreated:(...args)=>created.push(args),onProposed:v=>proposals.push(v),...props};
 const render=()=>{globalThis.__familyHarness=h;index=0;let node=BranchCreateModal(p);while(typeof node?.type==='function')node=node.type(node.props);return node};
 return{h,p,render,calls,created,proposals,get closed(){return closed}};
}
function nodes(tree,type){if(!tree)return[];if(Array.isArray(tree))return tree.flatMap(t=>nodes(t,type));if(typeof tree!=='object')return[];return[...(tree.type===type?[tree]:[]),...nodes(tree.props?.children,type)]}
const submit=async tree=>{nodes(tree,'form')[0].props.onSubmit({preventDefault(){}});await new Promise(resolve=>setImmediate(resolve))};
test('03B formulaire intégré : création par défaut, rappel, sélection possible et conservation du formulaire parent',async()=>{
 const h=harness();let tree=h.render();nodes(tree,'input')[0].props.onChange({target:{value:'Nom familial'}});
 await submit(h.render());assert.equal(h.calls.length,1);assert.equal(h.calls[0].path,'/api/elements/avec-representant');
 assert.equal(h.calls[0].options.body.representant.mode,'NOUVELLE');assert(!('pin' in h.calls[0].options.body));
 assert.equal(h.created[0][0].id,'new-element');assert.equal(h.created[0][1].filiation_differee,true);assert.equal(h.closed,1);
 assert.equal(h.p.initialType,'RAZAMBE');
});
test('03B représentant non enregistré : proposition explicite sans requête ni seconde fiche',async()=>{
 const h=harness();let tree=h.render();nodes(tree,'input')[0].props.onChange({target:{value:'Moi'}});nodes(tree,'input')[1].props.onChange({target:{checked:true}});
 await submit(h.render());assert.equal(h.calls.length,0);assert.equal(h.proposals.length,1);assert.equal(h.proposals[0].element.nom,'Moi');assert.equal(h.created.length,0);assert.equal(h.closed,1);
});
test('03B annulation et fiche existante : aucune mutation ; MEMBRE ne contourne pas les protections',async()=>{
 const h=harness({currentPersonId:'existing'});let tree=h.render();nodes(tree,'input')[0].props.onChange({target:{value:'Moi'}});nodes(tree,'input')[1].props.onChange({target:{checked:true}});
 await submit(h.render());assert.equal(h.calls.length,0);assert.equal(h.proposals.length,0);
 const clean=harness();nodes(clean.render(),'button').find(b=>b.props.type==='button').props.onClick();assert.equal(clean.closed,1);assert.equal(clean.calls.length,0);
});
test('03B double soumission et réponse perdue : commande unique conservée, reprise sans nouvelle clé',async()=>{
 const h=harness();let release;h.h.api=async(path,options)=>{h.calls.push({path,options});return new Promise(resolve=>{release=resolve})};
 nodes(h.render(),'input')[0].props.onChange({target:{value:'Nom'}});const tree=h.render();const first=submit(tree);await submit(tree);assert.equal(h.calls.length,1);
 release({data:{element_id:'id',filiation_differee:false}});await first;
 const lost=harness();lost.h.api=async(path,options)=>{lost.calls.push({path,options});if(lost.calls.length===1)throw Error('Lost response');return{data:{element_id:'id',filiation_differee:false}}};
 nodes(lost.render(),'input')[0].props.onChange({target:{value:'Nom'}});await submit(lost.render());await submit(lost.render());
 assert.equal(lost.calls[0].options.body.operation_id,lost.calls[1].options.body.operation_id);assert.deepEqual(lost.calls[0].options.body,lost.calls[1].options.body);
});
test('03B inscription : déclaration seulement sur proposition, marquage lié au niveau et seconde déclaration bloquée',async()=>{
 const registration=compile(await source('../registration/DeclaredOriginField.tsx')).replace(/from (["'])([^"']+)\1/g,(_,q,name)=>`from ${JSON.stringify(name==='react'?react:name==='react/jsx-runtime'?jsx:lang)}`);
 const {DeclaredOriginField}=await import(url(registration));const empty={id:null,nom_propose:null};let output;
 const h=harness();h.render(); // supplies deterministic, inert hooks.
 const value={razambe:{id:null,nom_propose:'Racine'},taranaka:{id:null,nom_propose:'Enfant'},sampana:empty};
 const tree=DeclaredOriginField({elements:[],value,onChange:v=>{output=v}});const checks=nodes(tree,'input').filter(n=>n.props.type==='checkbox');assert.equal(checks.length,2);
 checks[1].props.onChange({target:{checked:true}});assert.equal(output.taranaka.representant_demandeur,true);assert(!output.razambe.representant_demandeur);
 h.render();const marked=DeclaredOriginField({elements:[],value:output,onChange(){}});assert.equal(nodes(marked,'input').filter(n=>n.props.type==='checkbox')[0].props.disabled,true);
});
test('03B déclarations FR/MG nouvelles en parité et sans stockage persistant',async()=>{
 const messages=await import(url(compile(await source('../../i18n/tetiarana.ts'))));assert.deepEqual(Object.keys(messages.tetiaranaFr).sort(),Object.keys(messages.tetiaranaMg).sort());
 for(const key of ['familyCreated','filiationDeferred','applicantRepresentative','currentPersonRepresentative','adminRepresentativeConfirm','proposalBecameExisting'])assert(messages.tetiaranaFr[key]&&messages.tetiaranaMg[key]);
 assert.doesNotMatch(await source('./BranchCreateModal.tsx'),/localStorage|sessionStorage|console\./);
});
test('03B fiche existante ADMIN : identité humaine et PIN requis, PIN effacé après opération',async()=>{
 const h=harness({currentPersonId:'existing'});h.h.role='ADMIN';let tree=h.render();
 nodes(tree,'input')[0].props.onChange({target:{value:'Ma famille'}});nodes(tree,'input')[1].props.onChange({target:{checked:true}});
 tree=h.render();await submit(tree);assert.equal(h.calls.length,0);
 nodes(tree,'input').find(n=>n.props.type==='checkbox'&&n.props.checked===false).props.onChange({target:{checked:true}});
 nodes(tree,'pin')[0].props.change('654321');await submit(h.render());
 assert.equal(h.calls[0].options.body.representant.identite_confirmee,true);assert.equal(h.calls[0].options.body.representant.id,'existing');assert.equal(h.calls[0].options.body.pin,'654321');
 // The dialog is closed after success. Re-rendered success contains no PIN field.
 assert.equal(nodes(h.render(),'pin').length,0);assert.equal(h.closed,1);
});
function visibleText(tree){if(tree==null||typeof tree==='boolean')return '';if(Array.isArray(tree))return tree.map(visibleText).join(' ');if(typeof tree!=='object')return String(tree);return visibleText(tree.props?.children)}
test('03D libellé, aide et messages A/B/C reflètent seulement les états existants',()=>{
 const keys=['familyCreationPermanent','familyCreationWithCurrentDraft','familyCreationWithExistingPerson'];
 for(const [self,currentPersonId,role,expected] of [[false,undefined,'MEMBRE',0],[false,'existing','ADMIN',0],[true,undefined,'MEMBRE',1],[true,'existing','ADMIN',2],[true,'existing','PASTEUR',2]]){
  const h=harness({currentPersonId});h.h.role=role;let tree=h.render();
  assert(visibleText(tree).includes('tetiarana.currentPersonRepresentative'));
  assert(nodes(tree,'small').some(n=>visibleText(n)==='tetiarana.currentPersonRepresentativeHelp'));
  if(self){nodes(tree,'input').find(n=>n.props.type==='checkbox').props.onChange({target:{checked:true}});tree=h.render()}
  const text=visibleText(tree);keys.forEach((key,index)=>assert.equal(text.includes('tetiarana.'+key),index===expected));
  assert(!text.includes('tetiarana.proposalPending'));assert.equal(h.calls.length,0);
 }
});
test('03D MEMBRE avec fiche existante : restriction conservée, aucune promesse d’association',()=>{
 const h=harness({currentPersonId:'existing'});nodes(h.render(),'input').find(n=>n.props.type==='checkbox').props.onChange({target:{checked:true}});
 const text=visibleText(h.render());assert(text.includes('tetiarana.existingRepresentativeBlocked'));assert(!text.includes('tetiarana.familyCreationWithExistingPerson'));assert.equal(h.calls.length,0);
});
test('03D textes FR/MG présents et conformes aux libellés demandés',async()=>{
 const messages=await import(url(compile(await source('../../i18n/tetiarana.ts'))));
 const expected={
  currentPersonRepresentative:['La personne concernée par cette fiche représente cet élément familial.',"Ny olona voarakitra ato amin'ity rakitra ity no solontenan'ity singam-pianakaviana ity."],
  currentPersonRepresentativeHelp:['Cochez cette case pour utiliser cette même fiche comme représentante, sans créer de fiche supplémentaire.',"Mariho ity efajoro ity raha ity rakitra ity ihany no hampiasaina ho an'ny solontena, fa tsy hamorona rakitra olona fanampiny."],
  familyCreationPermanent:['Le nouvel élément familial et sa fiche représentante seront conservés après leur enregistrement, même si vous abandonnez le formulaire en cours.',"Rehefa voatahiry ilay singam-pianakaviana vaovao sy ny rakitry ny solontenany, dia hijanona ho voatahiry izy ireo na dia ajanonao aza ny famenoana ity taratasy ity."],
  familyCreationWithCurrentDraft:["Le nouvel élément familial sera créé lors de l'enregistrement définitif de cette fiche. Cette même fiche sera utilisée comme représentante.","Rehefa voatahiry tanteraka ity rakitra olona ity vao hoforonina ilay singam-pianakaviana vaovao. Ity rakitra ity ihany no hampiasaina ho an'ny solontena."],
  familyCreationWithExistingPerson:['Le nouvel élément familial sera associé à cette fiche existante, sans créer de fiche supplémentaire.',"Hampifandraisina amin'ity rakitra olona efa misy ity ilay singam-pianakaviana vaovao, ka tsy hisy rakitra olona fanampiny hoforonina."]
 };
 for(const [key,[fr,mg]]of Object.entries(expected)){assert.equal(messages.tetiaranaFr[key],fr);assert.equal(messages.tetiaranaMg[key],mg)}
});
