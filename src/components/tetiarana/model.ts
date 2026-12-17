import type { TreeFrontier, TreeLink, TreePerson, MutationResult } from '../../types/tetiarana'

export const canManageTree = (role?: string) => role === 'ADMIN' || role === 'PASTEUR'
export const personName = (p?: TreePerson | null) => p ? [p.nom, p.prenom].filter(Boolean).join(' ') : ''
export function confirmAbsence(current: string[], id: string, checked: boolean) {
  if (!checked) return current.filter(value => value !== id)
  return current.includes(id) || current.length >= 50 ? current : [...current, id]
}
export function initializationSummary(result: MutationResult) {
  const created = Array.isArray(result.operations) ? result.operations.filter(o => o.action === 'CREER').length : null
  return { created: result.compteurs?.personnes_creees ?? created, associations: result.compteurs?.associations_creees ?? created, processed: result.compteurs?.elements_traites ?? result.operations?.length ?? null, excluded: result.compteurs?.elements_exclus ?? result.exclus?.length ?? null, filiations: result.compteurs?.filiations_creees ?? null, reused: result.compteurs?.filiations_reutilisees ?? null, failures: result.compteurs?.echecs ?? null }
}
export interface Graph { people: Record<string, TreePerson>; links: TreeLink[]; expandable: string[]; continuations: Record<string, string | null>; loaded: string[] }
export const emptyGraph = (): Graph => ({ people: {}, links: [], expandable: [], continuations: {}, loaded: [] })
export function mergeFrontier(graph: Graph, data: TreeFrontier, parent: string): Graph {
  const links = new Map(graph.links.map(l => [`${l.type}:${l.source}:${l.cible}`, l]))
  for (const l of data.liens) links.set(`${l.type}:${l.source}:${l.cible}`, l)
  return { people: { ...graph.people, ...Object.fromEntries(data.personnes.map(p => [p.id, { id: p.id, nom: p.nom, prenom: p.prenom, ...(['RAZAMBE', 'TARANAKA', 'SAMPANA'].includes(p.type_familial ?? '') ? { type_familial: p.type_familial } : {}) }])) },
    links: [...links.values()], expandable: [...new Set([...graph.expandable, ...data.developpables])],
    continuations: { ...graph.continuations, [parent]: data.continuation?.apres ?? null }, loaded: [...new Set([...graph.loaded, parent])] }
}
export interface Occurrence { key: string; person: TreePerson; path: string[]; depth: number; x: number; y: number; spouses: TreePerson[]; cycle: boolean; parent?: string }
export function treeLayout(graph: Graph, root: string, expanded: Set<string>, budget = 500, maxGenerations = Infinity, direction:'ASCENDANTS'|'DESCENDANTS'='DESCENDANTS') {
  const occurrences: Occurrence[] = [], lines: { from: string; to: string }[] = []
  let overflow = false
  function visit(id: string, path: string[], depth: number, left: number, parent?: string): number {
    if (occurrences.length >= budget) { overflow = true; return 0 }
    const person = graph.people[id]
    if (!person) return 0
    const cycle = path.includes(id), nextPath = [...path, id], key = nextPath.join('/')
    const spouses = graph.links.filter(l => l.type === 'CONJOINT' && l.source === id).map(l => graph.people[l.cible]).filter(Boolean)
    const node: Occurrence = { key, person, path: nextPath, depth, x: left, y: depth * 170 + 24, spouses, cycle, parent }
    occurrences.push(node)
    const ownWidth = 220 + spouses.length * 185
    let width = 0
    if (expanded.has(key) && !cycle && depth + 1 < maxGenerations) {
      for (const edge of graph.links.filter(l => l.type === (direction==='ASCENDANTS'?'PARENT':'ENFANT') && l.source === id)) {
        const before = occurrences.length
        const childWidth = visit(edge.cible, nextPath, depth + 1, left + width, key)
        if (occurrences.length > before) lines.push(direction==='ASCENDANTS'?{from:occurrences[before].key,to:key}:{ from: key, to: occurrences[before].key })
        width += childWidth
      }
    }
    const result = Math.max(ownWidth, width)
    node.x = left + (result - ownWidth) / 2
    return result + 28
  }
  const width = visit(root, [], 0, 24)
  if(direction==='ASCENDANTS'){const deepest=Math.max(0,...occurrences.map(o=>o.depth));for(const o of occurrences)o.y=(deepest-o.depth)*170+24}
  return { occurrences, lines, width: Math.max(500, width + 24), height: Math.max(330, ...occurrences.map(o => o.y + 145)), overflow }
}

// Volatile per-form operation: no PIN, no browser persistence, same key after uncertainty.
export class PendingTreeOperation {
  readonly id: string
  readonly payload: object
  constructor(payload: object, id = crypto.randomUUID()) {
    if (/"pin"\s*:/.test(JSON.stringify(payload))) throw new Error('PIN_NOT_ALLOWED_IN_OPERATION')
    this.id = id
    this.payload = JSON.parse(JSON.stringify(payload)) as object
  }
  body(pin?: string) { return { ...this.payload, operation_id: this.id, ...(pin ? { pin } : {}) } }
}

// Expand only known paths, bounded independently from progressive network loading.
export function loadedPaths(graph:Graph,root:string,maxGenerations=12,budget=500,direction:'ASCENDANTS'|'DESCENDANTS'='DESCENDANTS'){
 const paths=new Set<string>();
 function visit(id:string,path:string[]){if(paths.size>=budget||path.length>=maxGenerations||path.includes(id)||!graph.people[id])return;const next=[...path,id];paths.add(next.join('/'));for(const edge of graph.links)if(edge.type===(direction==='ASCENDANTS'?'PARENT':'ENFANT')&&edge.source===id)visit(edge.cible,next)}
 visit(root,[]);return paths
}

export function closeFamilyLayout(graph:Graph,root:string,budget=500){
 const persons=(kind:string)=>graph.links.filter(l=>l.source===root&&l.type===kind).map(l=>graph.people[l.cible]).filter(Boolean),parents=persons('PARENT'),children=persons('ENFANT'),siblings=persons('FRATRIE'),spouses=persons('CONJOINT');
 const width=Math.max(600,parents.length*250+48,children.length*250+48,(siblings.length+1)*250+spouses.length*185+48),occurrences:Occurrence[]=[],lines:{from:string;to:string;type?:string}[]=[];let overflow=false;
 const add=(person:TreePerson,x:number,y:number,depth:number,partner:TreePerson[]=[])=>{if(occurrences.length>=budget){overflow=true;return null}const key=person.id===root?root:'near/'+person.id;occurrences.push({key,person,path:[person.id],depth,x,y,spouses:partner,cycle:false});return key};
 const rootX=24;add(graph.people[root],rootX,194,0,spouses);parents.forEach((p,i)=>{const key=add(p,24+i*250,24,-1);if(key)lines.push({from:key,to:root})});children.forEach((p,i)=>{const key=add(p,24+i*250,364,1);if(key)lines.push({from:root,to:key})});siblings.forEach((p,i)=>{const key=add(p,rootX+250+spouses.length*185+i*250,194,0);if(key)lines.push({from:root,to:key,type:'FRATRIE'})});return{occurrences,lines,width,height:children.length?510:340,overflow}
}
