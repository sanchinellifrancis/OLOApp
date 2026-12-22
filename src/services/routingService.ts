import {Point,RouteData} from '../types/race';
export async function calculateWalkingRoute(a:Point,b:Point):Promise<RouteData>{
 const u=`https://router.project-osrm.org/route/v1/driving/${a.longitude},${a.latitude};${b.longitude},${b.latitude}?overview=full&geometries=geojson`;
 const res=await fetch(u); const j=await res.json(); const r=j.routes?.[0]; if(!r)throw new Error('No route');
 return {distance:r.distance,duration:r.duration,coordinates:r.geometry.coordinates.map((c:number[])=>({latitude:c[1],longitude:c[0]}))};
}
