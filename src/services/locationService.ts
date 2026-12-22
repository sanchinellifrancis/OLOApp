import {Alert,PermissionsAndroid,Platform,NativeModules} from 'react-native';
import Geolocation from 'react-native-geolocation-service';
export async function requestLocationPermission(){if(Platform.OS!=='android')return true;const r=await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,{title:'Ubicación',message:'La aplicación necesita tu ubicación precisa para registrar el recorrido.',buttonPositive:'Permitir'});return r===PermissionsAndroid.RESULTS.GRANTED;}
export function getCurrentLocation(onSuccess:(p:any)=>void,onError:(e:any)=>void){
 // Android emulators can have a valid cached fix even when a fresh GPS request times out.
 // Never fabricate a location: both attempts must return coordinates from Android.
 Geolocation.getCurrentPosition(onSuccess,firstError=>{
  if(__DEV__)console.warn('[OLO GPS] Alta precisión no disponible; intentando ubicación del sistema',{code:firstError?.code,message:firstError?.message});
  Geolocation.getCurrentPosition(onSuccess,secondError=>onError(secondError),{
   enableHighAccuracy:false,timeout:12000,maximumAge:600000,
   forceRequestLocation:true,showLocationDialog:true,forceLocationManager:true
  });
 },{
  enableHighAccuracy:true,timeout:15000,maximumAge:60000,
  forceRequestLocation:true,showLocationDialog:true,forceLocationManager:true
 });
}
export function watchLocation(onSuccess:(p:any)=>void,onError:(e:any)=>void){return Geolocation.watchPosition(onSuccess,onError,{enableHighAccuracy:true,distanceFilter:3,interval:2500,fastestInterval:1500,forceRequestLocation:true,showLocationDialog:true,forceLocationManager:true});}
export function clearLocationWatch(id:number|null){if(id!==null)Geolocation.clearWatch(id);}

// Shared fresh fix for discovery, map and route start. Never use the general positioning fallback.
export async function gpsEnabled():Promise<boolean>{
 if(Platform.OS!=='android')return false;
 try{return (await NativeModules.OloRunQueue.isGpsEnabled())===true;}catch{return false;}
}
type Fix={point?:{latitude:number;longitude:number};message:string};
let latest:any=null;
let pending:Promise<Fix>|null=null;
function valid(p:any){return p&&Number.isFinite(p.coords.latitude)&&Number.isFinite(p.coords.longitude)&&Number.isFinite(p.coords.accuracy)&&p.coords.accuracy>=0&&p.coords.accuracy<=50&&Number.isFinite(p.timestamp)&&Math.abs(Date.now()-p.timestamp)<=15000;}
function result(p:any):Fix{return {point:{latitude:p.coords.latitude,longitude:p.coords.longitude},message:''};}
export async function getRouteStartLocation():Promise<Fix>{
 if(!await gpsEnabled()){latest=null;return {message:'Activá el GPS para desafiar esta ruta.'};}
 if(Platform.OS==='android'&&!await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION)){latest=null;if(!await requestLocationPermission())return {message:'Permití el acceso a la ubicación precisa.'};}
 if(valid(latest))return result(latest);
 if(!pending){pending=new Promise<Fix>(resolve=>Geolocation.getCurrentPosition(async p=>{
 if(!await gpsEnabled()){latest=null;resolve({message:'Activá el GPS para desafiar esta ruta.'});return;}
 if(!valid(p)){latest=null;resolve({message:'Esperando una ubicación GPS actual y precisa.'});return;}
 latest=p;resolve(result(p));
 },()=>resolve({message:'No pudimos obtener una ubicación GPS actual.'}),{enableHighAccuracy:true,timeout:15000,maximumAge:0,forceLocationManager:true,showLocationDialog:false})).finally(()=>{pending=null;});}
 const fix=await pending;
 if(!await gpsEnabled()){latest=null;return {message:'Activá el GPS para desafiar esta ruta.'};}
 return fix;
}
export const getDiscoveryLocation=getRouteStartLocation;
