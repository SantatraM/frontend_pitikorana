import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import ts from 'typescript'
import * as budget from '../../utils/tetikasaBudget.ts'

const jsx=(type,props)=>({type,props:props??{}}),read=p=>readFile(new URL(p,import.meta.url),'utf8')
const dictSource=ts.transpileModule(await read('../../components/tetikasa/TetikasaDraftEditText.ts'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText.replace(/import[^\n]+useLanguage[^\n]+\n/,'const useLanguage=()=>({language:"fr"});\n');const {draftEditFr,draftEditMg}=await import('data:text/javascript;base64,'+Buffer.from(dictSource).toString('base64'));
const h={jsx,...budget,t:k=>k};globalThis.__draftEditor=h
async function load(name){const code=ts.transpileModule(await read('../../components/tetikasa/'+name+'.tsx'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText.split('\n').map(line=>{
 if(!line.startsWith('import '))return line
 if(line.includes('react/jsx-runtime'))return 'const _jsx=globalThis.__draftEditor.jsx,_jsxs=_jsx;'
 if(/from ['"]react['"]/.test(line))return 'const useState=(...a)=>globalThis.__draftEditor.state(...a),useEffect=(...a)=>globalThis.__draftEditor.effect(...a),useMemo=f=>f();'
 if(line.includes('lucide-react'))return line.replace(/import/,'const').replace(/ from .*$/,'=Object.fromEntries('+JSON.stringify(line.match(/\{([^}]+)\}/)[1].split(',').map(n=>n.trim()))+'.map(n=>[n,"icon"]));')
 if(line.includes('useLanguage'))return 'const useLanguage=()=>({t:globalThis.__draftEditor.t});'
 if(line.includes('TetikasaDraftEditText'))return 'const useDraftEditText=()=>({observation:"Observation",orderedResources:"Ressources"});'
 if(line.includes('utils/tetikasaBudget'))return 'const '+line.match(/\{[^}]+\}/)[0].replaceAll(' as ',':')+'=globalThis.__draftEditor;'
 if(line.includes('api/apiClient'))return 'const ApiError=Error;'
 if(line.includes('api/tetikasa'))return 'const getTetikasa=async()=>({data:globalThis.__draftEditor.item}),updateTetikasaBudget=(...a)=>{globalThis.__draftEditor.calls.push(a);return Promise.resolve()},updateTetikasaRessources=(...a)=>{globalThis.__draftEditor.calls.push(a);return Promise.resolve()};'
 throw Error('Unknown '+line)
 }).join('\n');return(await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64')))[name]}
const nodes=(n,type)=>Array.isArray(n)?n.flatMap(x=>nodes(x,type)):n&&typeof n==='object'?[...(n.type===type?[n]:[]),...nodes(n.props.children,type)]:[]
function hooks(){const slots=[],effects=[];let cursor=0;h.state=v=>{const i=cursor++;if(!(i in slots))slots[i]=typeof v==='function'?v():v;return[slots[i],n=>slots[i]=typeof n==='function'?n(slots[i]):n]};h.effect=(f,deps)=>{const i=cursor++;if(!slots[i]||deps.some((v,n)=>v!==slots[i][n])){slots[i]=deps;effects.push(f)}};return{render:f=>{cursor=0;return f()},flush:()=>effects.splice(0).forEach(f=>f())}}
test('budget en tableau : total exact, entier sans zéros inutiles, édition brute et écriture indépendante inchangées',async()=>{
 const Editor=await load('TetikasaBudgetEditor'),item={revision:'r-EXACT',devise:'MGA',budget:[{id:'b',designation:'Ligne',quantite:'4.000',prix_unitaire_estime:'250000.00',ordre:1}]},state=hooks(),dirty=[];h.item=item;h.calls=[];const props={id:'p',item,enabled:true,presentation:'table',onUpdated(){},onDirtyChange:v=>dirty.push(v)},render=()=>state.render(()=>Editor(props));render();state.flush();let tree=render();state.flush();assert.equal(nodes(tree,'table').length,1);assert(nodes(tree,'td').some(n=>n.props.children==='4'));assert(nodes(tree,'td').some(n=>n.props.children==='1 000 000 Ar'))
 nodes(tree,'button').find(n=>n.props['aria-expanded']===false&&n.props.children?.some?.(v=>v==='tetikasa.editItem')).props.onClick();tree=render();const input=nodes(tree,'input').find(n=>n.props.value==='4.000');assert(input);input.props.onChange({target:{value:'4.125'}});tree=render();state.flush();assert(dirty.includes(true));assert(nodes(tree,'td').some(n=>n.props.children==='1 031 250 Ar'))
 props.item={...item,revision:'r-NEW',ressources:[{description:'Autre section enregistrée'}]};tree=render();state.flush();assert(nodes(tree,'input').some(n=>n.props.value==='4.125'));h.item=props.item;
 const old=globalThis.window;globalThis.window={confirm:()=>true};try{nodes(tree,'button').find(n=>n.props.className==='primary').props.onClick();await new Promise(r=>setImmediate(r));assert.deepEqual(h.calls[0],['p','r-NEW',[{id:'b',designation:'Ligne',quantite:'4.125',prix_unitaire_estime:'250000.00',ordre:1}]]);}finally{globalThis.window=old}
})
test('traductions et source libre : aucun import automatique, styles seulement page édition',async()=>{
 assert.deepEqual(Object.keys(draftEditFr),Object.keys(draftEditMg));const page=await read('./TetikasaEditPage.tsx'),css=await read('./TetikasaDraftEdit.css');assert(page.includes('item.ressources_source_soso'));assert(!page.includes('JSON.parse(item.ressources_source_soso'));assert(page.includes('hidden={tab!=='));assert(page.includes('onDirtyChange={dirtyObservers'));assert(css.includes('font-weight:400'));assert(css.includes('display:none!important'));assert(css.includes('overflow-x:auto'))
})
