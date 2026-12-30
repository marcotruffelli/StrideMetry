// Proxy autenticato verso la Garmin Connect Personal API (sola lettura).
// La chiave personale resta cifrata nel DB e non raggiunge mai il browser.
import {createClient} from 'npm:@supabase/supabase-js@2';
const H={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, x-client-info, apikey, content-type','Access-Control-Allow-Methods':'POST, OPTIONS'};
const BASE='https://personal.connectapi.garmin.com';
const OK=/^\/(activitylist-service|activity-service|download-service|metrics-service|hrv-service|usersummary-service|sleep-service|wellness-service|biometric-service|userprofile-service|fitnessage-service)\/[A-Za-z0-9\/_\-.]*$/;
const cache=new Map<string,{t:string,e:number}>();
const res=(b:BodyInit|null,s=200,ct='text/plain')=>new Response(b,{status:s,headers:{...H,'Content-Type':ct}});
async function token(uid:string,key:string,force=false){const c=cache.get(uid);if(c&&!force&&c.e>Date.now())return c.t;
const U=BASE+'/personalapitoken-service/personal-api/personal-api-key/token';
const V:Record<string,string>[]=[{'User-Agent':'curl/8.5.0'},{'User-Agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36','Accept-Language':'it-IT,it;q=0.9'},{}];
const log:string[]=[];
for(const [i,h] of V.entries()){const r=await fetch(U,{method:'POST',headers:{Authorization:'ApiKey '+key,Accept:'*/*',...h}});
if(r.ok){const t=(await r.text()).trim();cache.set(uid,{t,e:Date.now()+20*3600e3});return t}
log.push(`#${i+1} HTTP ${r.status} server=${r.headers.get('server')} ct=${r.headers.get('content-type')} body=${(await r.text()).slice(0,80)}`)}
throw new Error('token fallito [chiave '+key.length+' car.]: '+log.join(' | '))}
Deno.serve(async req=>{if(req.method==='OPTIONS')return res('ok');
try{const url=Deno.env.get('SUPABASE_URL')!;
const sb=createClient(url,Deno.env.get('SUPABASE_ANON_KEY')!,{global:{headers:{Authorization:req.headers.get('Authorization')||''}}});
const {data:{user}}=await sb.auth.getUser();if(!user)return res('non autenticato',401);
const {path,query,binary}=await req.json();if(typeof path!=='string'||path.includes('..')||!OK.test(path))return res('percorso non consentito',400);
const admin=createClient(url,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
const {data:key}=await admin.rpc('get_garmin_key',{uid:user.id});if(!key)return res('Garmin non collegato',412);
const qs=query?'?'+new URLSearchParams(Object.entries(query).map(([k,v])=>[k,String(v)])):'';
const go=async(f:boolean)=>fetch(BASE+path+qs,{headers:{Authorization:'Bearer '+await token(user.id,key,f),Accept:binary?'*/*':'application/json'}});
let r=await go(false);if(r.status===401)r=await go(true);
return res(r.body,r.status,binary&&r.ok?'application/octet-stream':(r.headers.get('content-type')||'application/json'))}
catch(e){return res(String((e as Error).message),500)}});