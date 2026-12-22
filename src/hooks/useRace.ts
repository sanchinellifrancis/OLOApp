import {useCallback,useEffect,useRef,useState} from 'react';
import {watchLocation,clearLocationWatch,requestLocationPermission,gpsEnabled} from '../services/locationService';
import {haversine} from '../utils/geo';
import {Point} from '../types/race';
export type RaceResult={elapsed:number;distance:number;vehicleSeconds:number;location:Point|null;arrived:boolean;invalidVehicle:boolean;routeCompleted:boolean;invalidGps:boolean};
export function useRace(destination:Point|null,onTrail?:(p:Point)=>void,onAutoFinish?:(r:RaceResult)=>void){
 const [running,setRunning]=useState(false),[seconds,setSeconds]=useState(0),[speed,setSpeed]=useState(0),[distance,setDistance]=useState(0),[vehicleSeconds,setVehicleSeconds]=useState(0),[location,setLocation]=useState<Point|null>(null);
 const pathRef=useRef<Point[]>([]),checkpointRef=useRef(0),badGps=useRef(false);
 const startTime=useRef(0),last=useRef<{p:Point;time:number}|null>(null),total=useRef(0),vehicle=useRef(0),hits=useRef(0),watch=useRef<number|null>(null),starting=useRef(false),auto=useRef(false),destinationRef=useRef<Point|null>(destination);
 destinationRef.current=destination;
 const onTrailRef=useRef(onTrail),onAutoFinishRef=useRef(onAutoFinish);onTrailRef.current=onTrail;onAutoFinishRef.current=onAutoFinish;
 const stop=useCallback(()=>{clearLocationWatch(watch.current);watch.current=null;setRunning(false);},[]);
 const setOfficialPath=useCallback((path:Point[])=>{pathRef.current=path;checkpointRef.current=0;},[]);
 const process=useCallback((pos:any)=>{const p={latitude:pos.coords.latitude,longitude:pos.coords.longitude},now=Date.now(),sp=Math.max(0,(pos.coords.speed??0)*3.6);if(!Number.isFinite(p.latitude)||!Number.isFinite(p.longitude))return;
 const accuracy=Number(pos.coords.accuracy??999);
 if(accuracy>50)return; // Ignore low-quality fixes instead of penalizing runners.
 setLocation(p);setSpeed(sp);
 const path=pathRef.current;
 if(path.length>=2){const checkpoints=[0,.25,.5,.75,1].map(f=>path[Math.round((path.length-1)*f)]);
  if(checkpointRef.current<checkpoints.length && haversine(p,checkpoints[checkpointRef.current])<=45)checkpointRef.current++;
 }
 if(last.current){const dd=haversine(last.current.p,p);if(dd<120){total.current+=dd;setDistance(total.current)}const dt=Math.min(10,Math.max(0,(now-last.current.time)/1000));if(sp>18){vehicle.current+=dt;setVehicleSeconds(vehicle.current)}}last.current={p,time:now};onTrailRef.current?.({...p,accuracy_m:accuracy,speed_mps:Number.isFinite(pos.coords.speed)?Math.max(0,pos.coords.speed):null} as Point);const dest=destinationRef.current;const elapsed=Math.floor((now-startTime.current)/1000);if(dest&&elapsed>=10){hits.current=haversine(p,dest)<=30?hits.current+1:0;if(hits.current>=2&&checkpointRef.current>=5&&!auto.current){auto.current=true;const result={elapsed,distance:total.current,vehicleSeconds:vehicle.current,location:p,arrived:true,invalidVehicle:vehicle.current>=30,routeCompleted:checkpointRef.current>=5,invalidGps:badGps.current};stop();onAutoFinishRef.current?.(result);}}},[stop]);
 const start=useCallback(async(destinationOverride?:Point)=>{if(starting.current||running)return false;starting.current=true;if(!await gpsEnabled()||!await requestLocationPermission()||!await gpsEnabled()){starting.current=false;return false;}if(destinationOverride)destinationRef.current=destinationOverride;stop();setRunning(true);setSeconds(0);setDistance(0);setVehicleSeconds(0);setSpeed(0);total.current=0;vehicle.current=0;badGps.current=false;checkpointRef.current=0;last.current=null;hits.current=0;auto.current=false;startTime.current=Date.now();watch.current=watchLocation(process,()=>{});starting.current=false;return true;},[process,running,stop]);
 const finish=useCallback(()=>{const elapsed=Math.floor((Date.now()-startTime.current)/1000),dest=destinationRef.current,p=location;const arrived=!!(p&&dest&&haversine(p,dest)<=50),result={elapsed,distance:total.current,vehicleSeconds:vehicle.current,location:p,arrived,invalidVehicle:vehicle.current>=30,routeCompleted:checkpointRef.current>=5,invalidGps:badGps.current};stop();setSeconds(elapsed);return result;},[location,stop]);
 useEffect(()=>{if(!running)return;const id=setInterval(()=>setSeconds(Math.floor((Date.now()-startTime.current)/1000)),1000);return()=>clearInterval(id)},[running]);
 useEffect(()=>()=>stop(),[stop]);
 return {running,seconds,speed,distance,vehicleSeconds,location,start,stop,finish,setOfficialPath};
}
