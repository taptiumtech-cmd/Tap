type Session = {name:string,email:string,id:string,workspace:Record<string,any>,revision:number};
export let account:Session;
export let config={invite:false,ai:false};
let pending=false, writing:Promise<void>|undefined, timer:number;
let issue='', state='';
const listeners = new Set<()=>void>();
export const subscribe=(cb:()=>void)=>{listeners.add(cb);return ()=>{listeners.delete(cb)}};
export const status=()=>state;
function signal(message:string){state=message;listeners.forEach(cb=>cb())}
export const headers=()=>({'Content-Type':'application/json','X-TapConnet':'1','X-Workspace':account?.id||''});
export async function call(path:string,data?:unknown,method=data?'POST':'GET'){
 const res=await fetch('/api/'+path,{method,headers:headers(),body:data?JSON.stringify(data):undefined,signal:AbortSignal.timeout(25000)});
 const json=await res.json();
 if(!res.ok)throw Object.assign(new Error(json.error||'Request failed.'),{status:res.status});
 return json;
}
export async function connect(){
 config=await call('config');
 try{account=await call('session')}catch(e:any){if(e.status===401)return false;throw e}
 const w=account.workspace;
 for(const name of ['people','projects','organizations','org_memberships','interactions','opportunities','introductions','events','follow_ups','journal','project_meetings']){
   w['kith_'+name+'_v1']??=[];
 }
 w.kith_user_profile_v1??={
   id:'me',fullName:account.name,email:account.email,photo: '/avatar.svg',location:'',currentCity:'',phone:'',profession:'',currentRole:'',
   companies:[],ventures:[],education:[],industries:[],areasOfExpertise:[],skills:[],
   whatICanDo:{skills:[],knowledge:[],resources:[],equipment:[],connections:[],thingsICanTeach:[],thingsICanProvide:[],problemsICanSolve:[]},
   whatImLookingFor:{people:[],skills:[],collaborators:[],clients:[],investors:[],mentors:[],partners:[],projects:[],knowledge:[],opportunities:[]}
 };
 return true;
}
export const cloud={
 getItem(key:string){return JSON.stringify(account.workspace[key])},
 setItem(key:string,value:string){
   if(JSON.stringify(account.workspace[key])===value)return;
   account.workspace[key]=JSON.parse(value);
   pending=true;
   if(!issue){signal('Saving…');clearTimeout(timer);timer=window.setTimeout(()=>flush().catch(()=>{}),160)}
 }
};
export async function flush(){
 if(writing) await writing;
 if(!pending)return;
 if(writing)return writing;
 writing=(async()=>{
   do{
     pending=false;issue='';signal('Saving…');
     try{
       const saved=await call('workspace',{workspace:account.workspace,revision:account.revision},'PUT');
       account.revision=saved.revision;
     }catch(err:any){
       pending=true;issue=err.message||'Connection lost.';signal(issue);throw err;
     }
   }while(pending);
   signal('');
 })().finally(()=>{writing=undefined});
 return writing;
}
window.addEventListener('beforeunload',e=>{if(pending||writing){e.preventDefault();e.returnValue=true}});
window.addEventListener('focus',async()=>{
 if(!account||pending||writing)return;
 try{
   const fresh=await call('revision');
   if(!pending&&!writing && fresh.revision!==account.revision)signal('A newer version is available. Reload to view it.');
 }catch(err:any){if([401,409].includes(err.status)&&!pending&&!writing)location.reload()}
});
window.addEventListener('online',()=>{if(pending)flush().catch(()=>{})});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
export async function logout(){
 await flush();await call('logout',{});channel?.postMessage('logout');location.reload();
}
export const channel=typeof BroadcastChannel==='function'?new BroadcastChannel('tapconnet-auth'):null;
if(channel)channel.onmessage=()=>{if(!pending&&!writing)location.reload();else signal('Session changed. Export unsaved changes and reload.')};
