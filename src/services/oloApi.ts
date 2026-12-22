import {userFacingError} from '../utils/userErrors';
// API HTTPS compartida para Android físico y emulador.
export const API_BASE_URL = 'https://olo-api-livid.vercel.app';
export type OloCompany = {id:string;name:string;slug:string;status:string};
export type OloCompanyMembership = {company_id:string;status:string;companies:OloCompany|null};
let activeCompanyId: string | null = null;
export const getActiveCompanyId = () => activeCompanyId;
export function setActiveCompanyId(id:string|null){activeCompanyId=id;}
export const listMyCompanies = () => request<{data:OloCompanyMembership[]}>('/api/v1/me/companies');
export class ActiveSessionError extends Error {constructor(){super('ACTIVE_SESSION_EXISTS');this.name='ActiveSessionError';}}
let sessionReplacedHandler:(()=>void)|null=null;
// A single revocation event per authenticated session, even with concurrent requests.
let sessionGeneration=0;
let revocationNotified=false;
function notifyRevoked(generation:number){
 if(generation!==sessionGeneration||revocationNotified||!accessToken)return;
 revocationNotified=true;
 clearSession();
 sessionReplacedHandler?.();
}
export function onSessionReplaced(handler:(()=>void)|null){sessionReplacedHandler=handler;}
let currentUserId: string | null = null;
export const getCurrentUserId=()=>currentUserId;
let accessToken: string | null = null;
let refreshToken: string | null = null;
export function clearSession(){currentUserId=null;sessionGeneration++;accessToken=null;refreshToken=null;activeCompanyId=null;}
export function hasSession(){return !!accessToken;}
export async function logout():Promise<void>{
 if(!accessToken){clearSession();return;}
 // Do not use the generic request() helper: logout must never refresh an expired
 // token or silently clear local state when the server rejects revocation.
 const response=await fetch(`${API_BASE_URL}/api/v1/auth/logout`,{
  method:'POST',headers:{Authorization:`Bearer ${accessToken}`}
 });
 if(response.status!==204){
  const body=await response.json().catch(()=>({}));
  throw new Error(typeof body?.error==='string'?body.error:'No se pudo cerrar la sesión en el servidor. Intentá de nuevo.');
 }
 clearSession();
}
export async function request<T=any>(path:string,init:RequestInit={},retry=true):Promise<T>{
 const headers:Record<string,string>={...(init.body?{'Content-Type':'application/json'}:{}),...(init.headers as Record<string,string>||{})};
 if(accessToken)headers.Authorization=`Bearer ${accessToken}`;
 if(activeCompanyId)headers['X-OLO-Company-ID']=activeCompanyId;
 const generation=sessionGeneration;
 const url=`${API_BASE_URL}${path}`;
 if(__DEV__)console.log(`[OLO API] ${init.method||'GET'} ${url}`);
 const response=await fetch(url,{...init,headers}).catch((error:unknown)=>{
  if(__DEV__)console.error(`[OLO API] NETWORK ERROR ${url}`,error);
  throw new Error(userFacingError(error));
 });
 if(response.status===401&&retry&&refreshToken&&!path.includes('/auth/refresh')&&!path.includes('/auth/login')&&!path.includes('/auth/signup')){
  const r=await fetch(`${API_BASE_URL}/api/v1/auth/refresh`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({refresh_token:refreshToken})});
  if(generation!==sessionGeneration)throw new Error('La sesión ya no está activa.');
  if(r.ok){const json=await r.json();accessToken=json.data?.session?.access_token;refreshToken=json.data?.session?.refresh_token;return request<T>(path,init,false)}
  notifyRevoked(generation);
 }
 const json=response.status===204?{}:await response.json().catch(()=>({}));
 if(!response.ok){
  if(response.status===409&&json?.code==='ACTIVE_SESSION_EXISTS')throw new ActiveSessionError();
  if(response.status===401&&json?.code==='SESSION_REPLACED')notifyRevoked(generation);
  if(__DEV__)console.warn(`[OLO API] ${init.method||'GET'} ${url} -> HTTP ${response.status}`,json?.error||json?.message||'');
  throw new Error(typeof json?.error==='string'&&json.error.trim()?json.error:userFacingError(null));
 }
 return json as T;
}
// Un fallo de red no revoca la sesión: solo el backend puede hacerlo.
export async function heartbeat():Promise<boolean>{
 if(!accessToken)return false;
 await request<{data:{active:boolean}}>('/api/v1/auth/heartbeat');
 return true;
}
export async function login(email:string,password:string,replaceOtherSessions=false){
 const r=await request<{data:{session:{access_token:string;refresh_token:string}}}>('/api/v1/auth/login',{method:'POST',body:JSON.stringify({email,password,replace_other_sessions:replaceOtherSessions})});
 sessionGeneration++;revocationNotified=false;
 accessToken=r.data.session.access_token;refreshToken=r.data.session.refresh_token;
 const session=await request<{data:{user_id:string;profile:{display_name:string};role:string}}>('/api/v1/auth/session');
 currentUserId=session.data.user_id;return session;
}
export type RunnerLevel={id:string;name:string;description:string|null;position:number;primary_color:string;secondary_color:string;background_color:string;text_color:string};
export async function registrationLevels(company_code?:string){
 const path=`/api/v1/registration/levels${company_code?'?company_code='+encodeURIComponent(company_code):''}`;
 const response=await fetch(`${API_BASE_URL}${path}`);
 const json=await response.json().catch(()=>({}));
 if(!response.ok){
  if(company_code&&typeof json?.error==='string'&&json.error.toLowerCase().includes('código de empresa inválido'))throw new Error('Código de empresa inválido');
  throw new Error('No pudimos consultar los niveles');
 }
 return json as {data:{company_id:string|null;scope:'global'|'company';levels:RunnerLevel[]}};
}
export type RunnerRegistration={first_name:string;last_name:string;gender:'male'|'female'|'other'|'unspecified';phone:string|null;average_pace_seconds:number|null;races_per_year:number;belongs_to_club:boolean;declared_club_name:string|null;travels_for_races:boolean;language:'es'|'en';plan:'free'};
export async function signup(email:string,password:string,username:string,display_name:string,company_code:string|undefined,details:RunnerRegistration){return request('/api/v1/auth/signup',{method:'POST',body:JSON.stringify({email,password,username,display_name,company_code:company_code||undefined,...details})});}
export type DiscoveredRoute={route_id:string;route_name:string;distance_m:number;route_status:string;usage_count:number;distance_from_user_m:number|null;zone_id:string|null};
export type OloZone={id:string;city_id:string;name:string};
export async function listZones(){return request<{data:OloZone[]}>('/api/v1/zones?limit=100');}
export type OloClub={id:string;name:string;city_id:string|null;logo_url:string|null;routes:DiscoveredRoute[]};
export async function listClubRoutes(){return request<{data:OloClub[]}>('/api/v1/routes/clubs');}
export async function discover(mode:'nearby'|'trending'|'friends'|'clubs',gps?:{latitude:number;longitude:number}){
 const params=new URLSearchParams({mode,limit:'100',...(mode==='nearby'?{radius_m:'50000'}:{})});
 if(mode==='nearby'){
  if(!gps)throw new Error('Se requiere ubicación GPS para buscar rutas cercanas');
  params.set('lat',String(gps.latitude));params.set('lng',String(gps.longitude));
 }
 return request<{data:DiscoveredRoute[]}>(`/api/v1/routes/discover?${params.toString()}`);
}
export async function geometry(id:string){return request<{data:{coordinates:[number,number][];distance_m:number}}>(`/api/v1/routes/${id}/geometry`);}
export async function createRecreationalRoute(name:string,coordinates:[number,number][],zone_id?:string|null){
 return request<{data:{id:string;name:string;level_id:string;route_origin:'runner';eligible_for_progress:false}}>(
 '/api/v1/me/routes',{method:'POST',body:JSON.stringify({name,coordinates,zone_id:zone_id||null})});
}
export async function createRun(route_id:string){return request<{data:{id:string}}>(`/api/v1/runs`,{method:'POST',body:JSON.stringify({route_id,source:'gps'})});}
export type GpsSample={sequence_no:number;recorded_at:string;latitude:number;longitude:number;accuracy_m?:number|null;speed_mps?:number|null;altitude_m?:number|null};
export async function addRunPoints(id:string,points:GpsSample[]){for(let i=0;i<points.length;i+=100)await request(`/api/v1/runs/${id}/points`,{method:'POST',body:JSON.stringify({points:points.slice(i,i+100)})});}
export async function finishRun(id:string,distance_m:number,elapsed_ms:number,finished_at?:string){return request(`/api/v1/runs/${id}/finish`,{method:'POST',body:JSON.stringify({distance_m:Math.round(distance_m),elapsed_ms:Math.max(1,Math.round(elapsed_ms)),...(finished_at?{finished_at}:{})})});}
export async function abandonRun(id:string){return request(`/api/v1/runs/${id}/abandon`,{method:'POST',body:'{}'});}

export type Battle={id:string;name?:string;title?:string;status:string;route_id?:string;starts_at?:string;ends_at?:string;club_id?:string};
export type Challenge={id:string;route_id:string;status:string;starts_at:string;ends_at:string;prize_id?:string|null};
export type Crown={route_id:string;holder_id?:string;acquired_at?:string;route_name?:string;distance_m?:number};
export const listBattles=()=>request<{data:Battle[]}>('/api/v1/battles?limit=50');
export const myChallenges=()=>request<{data:Challenge[]}>('/api/v1/me/challenges?limit=50');
export const joinBattle=(id:string)=>request(`/api/v1/battles/${id}/join`,{method:'POST',body:'{}'});
export const respondChallenge=(id:string,accept:boolean)=>request(`/api/v1/challenges/${id}/respond`,{method:'POST',body:JSON.stringify({status:accept?'accepted':'declined'})});
export const myCrowns=()=>request<{data:Crown[]}>('/api/v1/me/crowns');
export const myAchievements=()=>request<{data:any[]}>('/api/v1/me/achievements');
export const routeLeaderboard=(id:string)=>request<{data:{user_id:string;best_elapsed_ms:number;valid_attempts:number}[]}>(`/api/v1/routes/${id}/leaderboard?limit=10`);
export const routeCrown=(id:string)=>request<{data:{holder_id?:string;best_elapsed_ms?:number}|null}>(`/api/v1/routes/${id}/crown`);

export type FriendProfile={id:string;username:string;display_name:string;avatar_url:string|null};
export type Friendship={requester_id:string;addressee_id:string;status:'pending'|'accepted';direction:'sent'|'received';created_at:string;profile:FriendProfile|null};
export const searchRunners=(username:string)=>request<{data:FriendProfile[]}>(`/api/v1/friends/search?q=${encodeURIComponent(username)}`);
export const listFriendships=()=>request<{data:Friendship[]}>('/api/v1/friends/list');
export const sendFriendRequest=(username:string)=>request('/api/v1/friends/request',{method:'POST',body:JSON.stringify({username})});
export const respondFriendRequest=(senderId:string,accept:boolean)=>request(`/api/v1/friends/${senderId}/respond`,{method:'POST',body:JSON.stringify({accept})});

export type RegistrationPlanFeature={id:string;text:string;text_en:string|null;position:number};
export type RegistrationPlan={code:string;name:string;name_en:string|null;price_label:string;price_label_en:string|null;is_available:boolean;features:RegistrationPlanFeature[]};
export async function registrationPlans(){return request<{data:RegistrationPlan[]}>('/api/v1/registration/plans');}

export type MyPlanCapabilities={plan:string;permissions:Record<string,boolean>};
export const myPlanCapabilities=()=>request<{data:MyPlanCapabilities}>('/api/v1/me/plan-capabilities');
