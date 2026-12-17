import type {TreePerson,TreeLink} from '../../types/tetiarana'
import type {CompleteTree,Boundary} from '../../api/completeGenealogy'
export type CompleteGraph={people:Record<string,TreePerson>;links:TreeLink[];frontiers:Boundary[];restricted:boolean}
export const emptyCompleteGraph=():CompleteGraph=>({people:{},links:[],frontiers:[],restricted:false})
export const boundaryKey=(b:Boundary)=>b.personne_id+':'+b.direction
export function mergeComplete(old:CompleteGraph,data:CompleteTree,consumed?:Boundary):CompleteGraph{
 if(data.relations_accessibles===false)return{people:{[data.racine.id]:data.racine},links:[],frontiers:[],restricted:true}
 const links=new Map(old.links.map(l=>[l.type+':'+l.source+':'+l.cible,l]));for(const l of data.liens){const symmetric=l.type==='CONJOINT'||l.type==='FRATRIE',source=symmetric&&l.source>l.cible?l.cible:l.source,cible=symmetric&&l.source>l.cible?l.source:l.cible;links.set(l.type+':'+source+':'+cible,{...l,source,cible})}
 const next=new Map(old.frontiers.filter(b=>!consumed||boundaryKey(b)!==boundaryKey(consumed)).map(b=>[boundaryKey(b),b]));for(const b of data.frontieres??[])next.set(boundaryKey(b),b)
 return{people:{...old.people,...Object.fromEntries(data.personnes.map(p=>[p.id,p]))},links:[...links.values()],frontiers:[...next.values()],restricted:false}
}
export const NODE_WIDTH=224,NODE_HEIGHT=76
// One node per identity, ranks derived solely from recorded edges. A shared
// ancestor remains one node; conflicting paths are retained and marked, not
// converted into extra people or invented parenthood.
export function completeLayout(graph:CompleteGraph,root:string,generations=2,collapsed=new Set<string>()){
 const ranks=new Map<string,number>([[root,0]]),distance=new Map<string,number>([[root,0]]),queue=[root],max=Math.max(1,Math.min(generations,8));
 while(queue.length&&ranks.size<=240){const current=queue.shift()!,depth=distance.get(current)!;if(depth>=max||collapsed.has(current))continue;
  const adjacent=graph.links.filter(l=>l.source===current||l.cible===current).sort((a,b)=>(a.type==='ENFANT'?0:1)-(b.type==='ENFANT'?0:1));
  for(const l of adjacent){const other=l.source===current?l.cible:l.source;if(!graph.people[other]||ranks.has(other))continue;if(ranks.size>=240)break;const delta=l.type==='ENFANT'?(l.source===current?1:-1):l.type==='PARENT'?(l.source===current?-1:1):0;ranks.set(other,ranks.get(current)!+delta);distance.set(other,depth+1);queue.push(other)}
 }
 const rows=new Map<number,string[]>();for(const[id,rank]of ranks)rows.set(rank,[...(rows.get(rank)??[]),id]);
 const rootSpouses=new Set(graph.links.filter(l=>l.type==='CONJOINT'&&(l.source===root||l.cible===root)).map(l=>l.source===root?l.cible:l.source));
 for(const row of rows.values())row.sort((a,b)=>{const order=(x:string)=>x===root?1:rootSpouses.has(x)?2:0;return order(a)-order(b)||a.localeCompare(b)})
 const min=Math.min(0,...rows.keys()),width=Math.max(650,...[...rows.values()].map(row=>row.length*(NODE_WIDTH+28)+24)),nodes=[...rows.entries()].flatMap(([rank,row])=>row.map((id,index)=>({id,person:graph.people[id],rank,x:(width-row.length*(NODE_WIDTH+28))/2+index*(NODE_WIDTH+28),y:20+(rank-min)*144}))),byId=new Map(nodes.map(n=>[n.id,n]));
 const edges=graph.links.filter(l=>byId.has(l.source)&&byId.has(l.cible)).map(l=>{const a=byId.get(l.source)!,b=byId.get(l.cible)!,parent=l.type==='ENFANT',review=Boolean(l.a_examiner||parent&&a.rank>=b.rank);const ax=a.x+NODE_WIDTH/2,bx=b.x+NODE_WIDTH/2,ay=a.y+NODE_HEIGHT,by=b.y;
  const path=parent&&!review?`M ${ax} ${ay} V ${(ay+by)/2} H ${bx} V ${by}`:parent?`M ${ax} ${ay} C ${ax+80} ${ay+90},${bx+80} ${by-90},${bx} ${by}`:`M ${ax} ${a.y} V ${Math.min(a.y,b.y)-12} H ${bx} V ${b.y}`;
  return{...l,path,review}
 });return{nodes,edges,width,height:Math.max(300,...nodes.map(n=>n.y+NODE_HEIGHT+30)),truncated:ranks.size<Object.keys(graph.people).length}
}
