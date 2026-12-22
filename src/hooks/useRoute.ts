import {useCallback,useState} from 'react';
import {calculateWalkingRoute} from '../services/routingService';
import {Point,RouteData} from '../types/race';
export function useRoute(){const [start,setStart]=useState<Point|null>(null),[destination,setDestination]=useState<Point|null>(null),[route,setRoute]=useState<RouteData|null>(null),[loading,setLoading]=useState(false);
 const calculate=useCallback(async(a=start,b=destination)=>{if(!a||!b)return null;setLoading(true);try{const r=await calculateWalkingRoute(a,b);setRoute(r);return r;}finally{setLoading(false);}},[start,destination]);
 const reset=useCallback(()=>{setStart(null);setDestination(null);setRoute(null)},[]);
 return {start,destination,route,loading,setStart,setDestination,calculate,reset};}
