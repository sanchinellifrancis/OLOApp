import {useEffect,useState} from 'react';
import {AppState} from 'react-native';
import {getRouteStartLocation} from '../services/locationService';
import {Point} from '../types/race';
import {haversine} from '../utils/geo';
export type Fix={point?:Point;message:string};
export function routeNotice(fix:Fix,start?:Point){
 if(!fix.point)return fix.message;
 if(!start)return 'Comprobando punto de salida…';
 const distance=haversine(fix.point,start);
 if(!Number.isFinite(distance))return 'No pudimos comprobar el punto de inicio de la ruta.';
 return distance>45?`Estás a ${Math.round(distance)} metros del inicio. Acercate a 45 metros o menos.`:'';
}
export async function checkRouteStart(start:Point){return routeNotice(await getRouteStartLocation(),start);}
export function useSharedFix(active:boolean){
 const [fix,setFix]=useState<Fix>({message:'Comprobando ubicación GPS…'});
 useEffect(()=>{
 if(!active)return;
 let alive=true,busy=false,generation=0;
 const tick=async()=>{if(busy||AppState.currentState!=='active')return;busy=true;const seq=generation;try{const next=await getRouteStartLocation();if(alive&&seq===generation)setFix(next);}finally{busy=false;}};
 void tick();const timer=setInterval(()=>void tick(),1500);
 const sub=AppState.addEventListener('change',s=>{generation++;setFix({message:'Comprobando ubicación GPS…'});if(s==='active')void tick();});
 return()=>{alive=false;clearInterval(timer);sub.remove();};
 },[active]);
 return fix;
}
