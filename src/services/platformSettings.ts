import {API_BASE_URL} from './oloApi';
export type PlatformSettings={video_url:string|null;heartbeat_running_seconds:number;heartbeat_idle_seconds:number;sync_seconds:number};
export const defaults:PlatformSettings={video_url:null,heartbeat_running_seconds:10,heartbeat_idle_seconds:60,sync_seconds:30};
export async function fetchPlatformSettings():Promise<PlatformSettings>{const r=await fetch(API_BASE_URL+'/api/v1/platform-settings');if(!r.ok)throw new Error('Configuración no disponible');return (await r.json()).data;}
