import React,{useState,useEffect,useSyncExternalStore} from 'react';
import {Network,ArrowRight,LogOut,ShieldCheck,Eye,EyeOff} from 'lucide-react';
import {connect,call,account,config,logout,flush,status,subscribe,channel} from './services/cloud';
const App=React.lazy(()=>import('./App'));
import {StorageService} from './services/storageService';
export function Gate(){
 const [mode,set]=useState('loading'),[err,error]=useState(''),[busy,wait]=useState(false),[visible,show]=useState(false);
 useEffect(()=>{connect().then(ok=>set(ok?'app':'login')).catch(()=>set('offline'))},[]);
 if(mode==='app')return <React.Suspense fallback={<main className="welcome">Opening TapConnet…</main>}><App/><Sync/></React.Suspense>;
 if(mode==='offline')return <main className="welcome"><button onClick={()=>location.reload()}>Unable to connect. Retry</button></main>;
 if(mode==='loading')return <main className="welcome">Opening TapConnet…</main>;
 const signup=mode==='register';
 return <main className="welcome"><div className="entry">
 <aside><strong><Network size={23}/> TapConnet</strong>
 <div><h1>Pick up where<br/>you left off.</h1><p>Keep your contacts, conversations and next steps together.</p></div>
 <small>Taptium</small></aside>
 <form onSubmit={async e=>{
  e.preventDefault();error('');wait(true);
  try{await call(mode,Object.fromEntries(new FormData(e.currentTarget)));channel?.postMessage('login');location.reload()}
  catch(e:any){error(e.message);wait(false)}
 }}>
 <h2>{signup?'Create your account':'Welcome back'}</h2>
 <p>{signup?'Start with a private workspace.':'Sign in to your network.'}</p>
 {signup&&<label>Full name<input required name="name" maxLength={80} autoComplete="name"/></label>}
 <label>Email<input required type="email" name="email" autoComplete="email" maxLength={254}/></label>
 <label>Password <span className="relative block"><input required name="password" type={visible?'text':'password'} minLength={12} maxLength={128} autoComplete={signup?'new-password':'current-password'}/><button type="button" className="absolute right-3 top-5" aria-label={visible?'Hide password':'Show password'} onClick={()=>show(!visible)}>{visible?<EyeOff size={17}/>:<Eye size={17}/>}</button></span></label>
 {signup&&<small>Use at least 12 characters.</small>}
 {signup&&config.invite&&<label>Invitation code<input type="password" name="invite" required autoComplete="off"/></label>}
 {err&&<p role="alert">{err}</p>}
 <button className="primary" disabled={busy}>{busy?'Please wait…':signup?'Create account':'Sign in'} <ArrowRight size={17}/></button>
 <button type="button" disabled={busy} className="switch" onClick={()=>{set(signup?'login':'register');error('');show(false)}}>{signup?'Already registered? Sign in':'New to TapConnet? Create account'}</button>
 </form></div></main>
}
function Sync(){
 const message=useSyncExternalStore(subscribe,status);
 if(!message)return null;
 if(message==='Saving…')return <div className="saving" role="status">{message}</div>;
 return <div role="alert" className="syncerror">{message.startsWith('A newer')?'':'Unsaved changes. '}{message}
 {!message.startsWith('A newer')&&<button onClick={()=>flush().catch(()=>{})}>Retry</button>}
 <button onClick={()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([StorageService.exportAllData()],{type:'application/json'}));a.download='tapconnet-recovery.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}}>Export</button>
 <button onClick={()=>location.reload()}>Reload</button></div>
}
export function Account(){
 const [msg,set]=useState('');
 return <div className="account space-y-5">
 <section><div className="flex gap-3 items-center flex-wrap justify-between"><div><h2>Signed in as</h2><p className="break-all">{account.email}</p></div>
 <button className="inline-flex gap-2 items-center" onClick={()=>logout().catch(e=>set(e.message))}><LogOut size={16}/>Sign out</button></div></section>
 <section><form onSubmit={async e=>{e.preventDefault();const data=Object.fromEntries(new FormData(e.currentTarget));if(data.password!==data.repeat)return set('Passwords do not match.');
 try{await flush();await call('password',data);channel?.postMessage('logout');location.reload()}catch(e:any){set(e.message)}}}>
 <h2 className="flex gap-2 items-center"><ShieldCheck size={19}/>Change password</h2><p>Updating your password signs you out on every device.</p>
 <label>Current password<input required name="current" type="password" autoComplete="current-password"/></label>
 <label>New password · 12 or more characters<input required name="password" minLength={12} maxLength={128} type="password" autoComplete="new-password"/></label>
 <label>Repeat new password<input required name="repeat" type="password" autoComplete="new-password"/></label>
 {msg&&<p role="alert">{msg}</p>}<button className="primary">Update password</button></form></section>
 <section><h2>AI and privacy</h2><p>{config.ai?'AI tools are enabled. When you use them, Gemini receives your request and relevant workspace data. Assistant queries may include contact details, notes and project history.':'The chat bubble can search your contacts. Gemini needs a server key and model for AI features.'}</p></section>
 </div>
}
