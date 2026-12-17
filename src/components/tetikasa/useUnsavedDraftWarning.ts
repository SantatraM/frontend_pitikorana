import {useEffect} from 'react'
export function useUnsavedDraftWarning(dirty:boolean,message:string){
 useEffect(()=>{
  if(!dirty)return
  const unload=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue=''}
  const follow=(event:MouseEvent)=>{
   if(event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||!(event.target instanceof Element))return
   const link=event.target.closest('a[href]') as HTMLAnchorElement|null
   if(!link||link.target==='_blank'||link.hasAttribute('download')||link.hasAttribute('data-draft-back'))return
   const next=new URL(link.href,window.location.href)
   if(next.pathname===window.location.pathname&&next.search===window.location.search)return
   if(!window.confirm(message)){event.preventDefault();event.stopPropagation()}
  }
  // BrowserRouter records its entry index. Restore the current entry before
  // asking, then allow the requested back/forward only after explicit acceptance.
  const index=window.history.state?.idx
  let restoring=false,allowNext=false,delta=0
  const pop=(event:PopStateEvent)=>{
   if(allowNext){allowNext=false;return}
   if(restoring){event.stopImmediatePropagation();restoring=false;if(window.confirm(message)){allowNext=true;window.history.go(delta)}return}
   const next=event.state?.idx
   if(typeof index!=='number'||typeof next!=='number'||next===index)return
   event.stopImmediatePropagation();delta=next-index;restoring=true;window.history.go(-delta)
  }
  window.addEventListener('beforeunload',unload);window.addEventListener('popstate',pop,true);document.addEventListener('click',follow,true)
  return()=>{window.removeEventListener('beforeunload',unload);window.removeEventListener('popstate',pop,true);document.removeEventListener('click',follow,true)}
 },[dirty,message])
}
