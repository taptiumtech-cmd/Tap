// Run only on an isolated test database. This creates two disposable accounts.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
const base=process.env.TEST_URL||'http://localhost:3167';
const one={},two={},guest={};
async function request(user,path,body,status=200,extra={}){
 const res=await fetch(base+'/api/'+path,{method:path==='workspace'?'PUT':body?'POST':'GET',
 headers:{'content-type':'application/json','x-tapconnet':'1','x-workspace':user.id||'',cookie:user.cookie||'',origin:base,...extra},body:body?JSON.stringify(body):undefined});
 const data=await res.json();
 assert.equal(res.status,status,path+' '+res.status+' '+(data.error||''));
 if(path==='login'||path==='register'){
  const cookie=res.headers.get('set-cookie');
  if(cookie){assert.match(cookie,/HttpOnly/);assert.match(cookie,/SameSite=Lax/);user.cookie=cookie.split(';')[0]}
 }
 return data
}
const password=randomUUID();
await request(guest,'workspace',{},401);
await request(guest,'gemini/chat',{prompt:'test'},401);
await request(guest,'register',{},403,{origin:'https://unrelated.invalid'});
for(const user of [one,two]){
 user.email=randomUUID()+'@example.invalid';
 await request(user,'register',{email:user.email,name:'Test',password,invite:process.env.INVITE_CODE});
 const s=await request(user,'session');
 user.id=s.id;
 assert.deepEqual(s.workspace,{});
 assert.ok(!s.digest&&!s.salt);
}
const item={revision:0,workspace:{kith_people_v1:[{id:'test',fullName:'Private contact'}]}};
await request(one,'workspace',item);
await request(one,'workspace',item,409);
await request(two,'workspace',item,409,{'x-workspace':one.id});
assert.deepEqual((await request(two,'session')).workspace,{});
assert.deepEqual((await request(one,'session')).workspace,item.workspace);
await request(two,'workspace',{...item,workspace:{unknown:[]}},400);
await request(one,'logout',{});
await request(one,'session',null,401);
await request(one,'login',{email:one.email,password:randomUUID()},401);
await request(one,'login',{email:one.email,password});
assert.deepEqual((await request(one,'session')).workspace,item.workspace);
const other={};await request(other,'login',{email:one.email,password});
const next=randomUUID();
await request(one,'password',{current:password,password:next});
await request(other,'session',null,401);
await request(one,'login',{email:one.email,password},401);
await request(one,'login',{email:one.email,password:next});
await request(one,'logout',{});
await request(two,'logout',{});
console.log('Passed isolation, session expiry by revocation, sign-in, persistence, origin, validation, conflict and password tests.');
