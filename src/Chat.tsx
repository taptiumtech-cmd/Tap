import React,{useState,useEffect,useRef} from 'react';
import {MessageCircle,X} from 'lucide-react';
import {AssistantView} from './components/assistant/AssistantView';
export function Chat(){
 const [open,toggle]=useState(false),[draft,set]=useState(''),[used,mark]=useState(false);
 const ref=useRef<HTMLButtonElement>(null);
 useEffect(()=>{
  function show(e:Event){mark(true);set((e as CustomEvent).detail||'');toggle(true)}
  function close(){toggle(false);set('')}
  function key(e:KeyboardEvent){if(e.key==='Escape')close()}
  window.addEventListener('open-assistant',show);window.addEventListener('close-assistant',close);window.addEventListener('keydown',key);
  return ()=>{window.removeEventListener('open-assistant',show);window.removeEventListener('close-assistant',close);window.removeEventListener('keydown',key)}
 },[]);
 useEffect(()=>{if(open)ref.current?.focus()},[open]);
 return <>
 {!open&&<button className="bubble" aria-label="Open assistant" title="Ask TapConnet" onClick={()=>{mark(true);toggle(true)}}><MessageCircle size={24}/></button>}
 {used&&<section aria-label="Network assistant" className="chat" hidden={!open}>
 <button className="closechat" ref={ref} aria-label="Close assistant" onClick={()=>{toggle(false);set('')}}><X size={20}/></button>
 <AssistantView draft={draft}/></section>}
 </>
}
