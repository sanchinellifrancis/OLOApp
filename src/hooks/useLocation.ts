import {LOCATION_ERROR} from '../utils/userErrors';
import {useCallback,useRef,useState} from 'react';
import {getCurrentLocation,requestLocationPermission,watchLocation,clearLocationWatch} from '../services/locationService';
import {Point} from '../types/race';
export function useLocation(onPosition?:(p:any)=>void){
 const [location,setLocation]=useState<Point|null>(null); const [error,setError]=useState<string|null>(null); const watchRef=useRef<number|null>(null);
 const onPositionRef=useRef(onPosition);
 onPositionRef.current=onPosition;
 const publish=useCallback((pos:any)=>{const p={latitude:pos.coords.latitude,longitude:pos.coords.longitude};setLocation(p);setError(null);onPositionRef.current?.(pos);},[]);
 const locate=useCallback(async()=>{if(!await requestLocationPermission()){if(__DEV__)console.warn('[OLO GPS] Permiso de ubicación denegado');setError(LOCATION_ERROR);return null;}return new Promise<Point|null>(resolve=>getCurrentLocation(p=>{publish(p);resolve({latitude:p.coords.latitude,longitude:p.coords.longitude});},e=>{if(__DEV__)console.warn('[OLO GPS] getCurrentPosition falló', {code:e?.code,message:e?.message});setError(LOCATION_ERROR);resolve(null)}));},[publish]);
 const start=useCallback(async()=>{if(!await requestLocationPermission())return false; if(watchRef.current!==null)clearLocationWatch(watchRef.current); watchRef.current=watchLocation(p=>publish(p),e=>{if(__DEV__)console.warn('[OLO GPS] watchPosition falló',{code:e?.code,message:e?.message});setError(LOCATION_ERROR)}); return true;},[publish]);
 const stop=useCallback(()=>{clearLocationWatch(watchRef.current);watchRef.current=null;},[]);
 return {location,error,locate,start,stop};
}
