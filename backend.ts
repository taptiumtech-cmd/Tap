import express, { type Request, type Response, type NextFunction } from 'express';
import { Pool } from 'pg';
import { randomBytes, createHash, scrypt, timingSafeEqual } from 'node:crypto';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import 'dotenv/config';

const production = process.env.NODE_ENV === 'production';
if (!process.env.DATABASE_URL) throw Error('Set DATABASE_URL before starting TapConnet.');
const db = new Pool({connectionString:process.env.DATABASE_URL,max:8,connectionTimeoutMillis:6000});
db.on('error',()=>console.error('Database connection lost'));
const cookie=production?'__Host-tapconnet':'tapconnet';
const flags={httpOnly:true,secure:production,sameSite:'lax' as const,path:'/'};
const token=()=>randomBytes(32).toString('hex');
const hash=(raw:string)=>createHash('sha256').update(raw).digest('hex');
const derive=(pwd:string,salt:string)=>new Promise<Buffer>((resolve,reject)=>{
  scrypt(pwd,salt,64,{N:32768,r:8,p:3,maxmem:64*1024*1024},(err,key)=>err?reject(err):resolve(key));
});
const wrap=(fn:(req:Request,res:Response,next:NextFunction)=>Promise<any>)=>
  (req:Request,res:Response,next:NextFunction)=>{fn(req,res,next).catch(next)};
const fail=(res:Response,error:string,status=400)=>res.status(status).json({error});
const valid=(s:unknown)=>typeof s==='string'&&s.length>=12&&s.length<=128;
const limit=(max:number,windowMs=60000)=>rateLimit({windowMs,limit:max,standardHeaders:'draft-7',legacyHeaders:false,message:{error:'Too many attempts. Please try again later.'}});
export async function init(){
  await db.query(`
    CREATE TABLE IF NOT EXISTS accounts (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), email text UNIQUE NOT NULL,
      name text NOT NULL, salt text NOT NULL, digest bytea NOT NULL,
      workspace jsonb NOT NULL DEFAULT '{}', revision integer NOT NULL DEFAULT 0,
      created_at timestamptz NOT NULL DEFAULT now());
    CREATE TABLE IF NOT EXISTS sessions (
      id text PRIMARY KEY, account uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      expires timestamptz NOT NULL);
    CREATE INDEX IF NOT EXISTS sessions_owner ON sessions(account);
    DELETE FROM sessions WHERE expires<=now();
  `);
  setInterval(()=>db.query('DELETE FROM sessions WHERE expires<=now()').catch(()=>{}),3600000).unref();
}
export function mount(app:express.Express){
  app.disable('x-powered-by');
  if(process.env.RENDER)app.set('trust proxy',1);
  app.use(helmet({contentSecurityPolicy:production?{directives:{
    defaultSrc:["'self'"],imgSrc:["'self'","data:","blob:"],connectSrc:["'self'"],frameAncestors:["'none'"],objectSrc:["'none'"],scriptSrc:["'self'"],formAction:["'self'"]
  }}:false,strictTransportSecurity:production?undefined:false}));
  app.get('/healthz',wrap(async(_,res)=>{await db.query('SELECT 1');res.json({ok:true})}));
  app.use('/api',(req,res,next)=>{
    res.set('Cache-Control','no-store');
    if(req.method!=='GET'){
      const origin=req.get('origin');
      if(!req.is('application/json') || req.get('x-tapconnet')!=='1' ||
        (origin && origin!==(process.env.APP_ORIGIN || (production?'https://':'http://')+req.get('host'))))
        return void fail(res,'Request rejected.',403);
    }
    next();
  },limit(240));
  const authLimit=limit(20,15*60000);
  app.get('/api/config',(_,res)=>{res.json({invite:!!process.env.INVITE_CODE,ai:!!(process.env.GEMINI_API_KEY&&process.env.GEMINI_MODEL)})});
  app.post(['/api/register','/api/login'],authLimit,express.json({limit:'4kb'}),wrap(async(req,res)=>{
    const {password,email,name,invite}=req.body||{};
    const address=typeof email==='string'?email.trim().toLowerCase():'';
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)||address.length>254||!valid(password))return fail(res,'Enter a valid email and a password of 12–128 characters.');
    let id;
    if(req.path==='/api/register'){
      if(process.env.INVITE_CODE && invite!==process.env.INVITE_CODE)return fail(res,'Check your invitation code.',403);
      if(typeof name!=='string'||!name.trim()||name.length>80)return fail(res,'Enter your name.');
      const salt=token();
      const result=await db.query('INSERT INTO accounts(email,name,salt,digest) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING RETURNING id',[address,name.trim(),salt,await derive(password,salt)]);
      if(!result.rowCount)return fail(res,'Could not create account. Try signing in.',409);
      id=result.rows[0].id;
    }else{
      const user=(await db.query('SELECT id,salt,digest FROM accounts WHERE email=$1',[address])).rows[0];
      const key=await derive(password,user?.salt||token());
      if(!user||!timingSafeEqual(key,user.digest))return fail(res,'Check your email and password.',401);
      id=user.id;
    }
    const raw=token();
    await db.query("INSERT INTO sessions VALUES($1,$2,now()+interval '7 days')",[hash(raw),id]);
    res.cookie(cookie,raw,{...flags,maxAge:604800000}).json({ok:true});
  }));
  app.use('/api',wrap(async(req,res,next)=>{
    const raw=req.headers.cookie?.split(/;\s*/).find(c=>c.startsWith(cookie+'='))?.slice(cookie.length+1);
    if(!raw)return fail(res,'Sign in required.',401);
    const sid=hash(raw);
    const user=(await db.query('SELECT account FROM sessions WHERE id=$1 AND expires>now()',[sid])).rows[0];
    if(!user)return fail(res,'Session expired. Sign in again.',401);
    if(req.path!=='/session' && req.get('x-workspace')!==user.account)return fail(res,'Account changed. Reload to continue.',409);
    res.locals.uid=user.account;res.locals.sid=sid;next();
  }));
  app.get('/api/revision',wrap(async(_,res)=>{
    res.json((await db.query('SELECT revision FROM accounts WHERE id=$1',[res.locals.uid])).rows[0]);
  }));
  app.get('/api/session',wrap(async(_,res)=>{
    const result=await db.query('SELECT id,name,email,revision,workspace FROM accounts WHERE id=$1',[res.locals.uid]);
    res.json(result.rows[0]);
  }));
  app.post('/api/logout',wrap(async(_,res)=>{
    await db.query('DELETE FROM sessions WHERE id=$1',[res.locals.sid]);
    res.clearCookie(cookie,flags).json({ok:true});
  }));
  app.post('/api/password',authLimit,express.json({limit:'4kb'}),wrap(async(req,res)=>{
    const {current,password}=req.body;
    if(!valid(password)||!valid(current)||password===current)return fail(res,'Choose a different password with 12–128 characters.');
    const uid=res.locals.uid;
    const old=(await db.query('SELECT salt,digest FROM accounts WHERE id=$1',[uid])).rows[0];
    if(!timingSafeEqual(await derive(current,old.salt),old.digest))return fail(res,'Incorrect current password.',403);
    const salt=token();
    const result=await db.query('WITH changed AS (UPDATE accounts SET salt=$1,digest=$2 WHERE id=$3 AND salt=$4 RETURNING id) DELETE FROM sessions WHERE account IN (SELECT id FROM changed)',[salt,await derive(password,salt),uid,old.salt]);
    if(!result.rowCount)return fail(res,'Sign in again.',401);
    res.clearCookie(cookie,flags).json({ok:true});
  }));
  app.put('/api/workspace',express.json({limit:'12mb'}),wrap(async(req,res)=>{
    const {workspace,revision}=req.body;
    if(!Number.isSafeInteger(revision)||!workspace||typeof workspace!=='object'||Array.isArray(workspace))return fail(res,'Invalid workspace.');
    for(const [k,v] of Object.entries(workspace)){
      if(!/^kith_(user_profile|people|projects|organizations|org_memberships|interactions|opportunities|introductions|events|follow_ups|journal|project_meetings|reminder_preferences|scheduled_reminders)_v1$/.test(k))return fail(res,'Unexpected collection.');
      if(k==='kith_user_profile_v1'||k==='kith_reminder_preferences_v1'){
        if(!v||Array.isArray(v)||typeof v!=='object')return fail(res,'Invalid profile or preferences.');
      }else if(!Array.isArray(v)||v.some(item=>!item||typeof item!=='object'))return fail(res,'Invalid records.');
    }
    const saved=await db.query('UPDATE accounts SET workspace=$1,revision=revision+1 WHERE id=$2 AND revision=$3 RETURNING revision',[workspace,res.locals.uid,revision]);
    if(!saved.rowCount)return fail(res,'Another tab saved changes. Export your edits before reloading.',409);
    res.json(saved.rows[0]);
  }));
  app.use('/api/gemini',limit(12),(_req,res,next)=>{
    if(!process.env.GEMINI_API_KEY||!process.env.GEMINI_MODEL)return void fail(res,'AI is not configured on this server.',503);
    next();
  },express.json({limit:'8mb'}));
}
