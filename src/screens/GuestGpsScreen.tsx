import {LOCATION_ERROR} from '../utils/userErrors';
import React,{useEffect,useState} from 'react';

import {ActivityIndicator,SafeAreaView,Text,TouchableOpacity,View} from '../theme/ThemedPrimitives';;
import {getCurrentLocation,requestLocationPermission} from '../services/locationService';

// Guest access requests device location only. It never creates a user session.
// Protected routes, battles and saving progress require signing in.
export function GuestGpsScreen({onBack,onLogin}:{onBack:()=>void;onLogin:()=>void}){
 const [busy,setBusy]=useState(false);
 const [position,setPosition]=useState<{latitude:number;longitude:number}|null>(null);
 const [message,setMessage]=useState('');
 const locate=async()=>{
  setBusy(true);setMessage('');
  try{
   if(!await requestLocationPermission()){setMessage('Permiso de ubicación denegado. Podés habilitarlo desde Ajustes.');return;}
   await new Promise<void>(resolve=>getCurrentLocation(p=>{setPosition({latitude:p.coords.latitude,longitude:p.coords.longitude});resolve();},e=>{setMessage(LOCATION_ERROR);resolve();}));
  }catch(e){setMessage(LOCATION_ERROR);}finally{setBusy(false);}
 };
 useEffect(()=>{void locate();},[]);
 return <SafeAreaView style={{flex:1,backgroundColor:'#052c51'}}><View style={{flex:1,padding:28,justifyContent:'center'}}>
  <TouchableOpacity onPress={onBack} style={{position:'absolute',top:24,left:28,padding:12}}><Text style={{color:'#a9d1e5',fontSize:17}}>‹ Volver</Text></TouchableOpacity>
  <Text style={{color:'#00bdd3',fontSize:22,fontWeight:'900'}}>OLO RUNNERS</Text>
  <Text style={{color:'#fff',fontSize:30,fontWeight:'800',marginVertical:22}}>Explorar con GPS</Text>
  <Text style={{color:'#c4dce9',fontSize:16,lineHeight:24,marginBottom:22}}>Podés comprobar tu ubicación sin crear una cuenta. Para consultar tus rutas, participar en batallas o guardar recorridos necesitás iniciar sesión.</Text>
  {position&&<Text style={{color:'#fff',fontSize:16,marginBottom:18}}>GPS conectado\nLatitud: {position.latitude.toFixed(5)}\nLongitud: {position.longitude.toFixed(5)}</Text>}
  {!!message&&<Text style={{color:'#ffcf8a',marginBottom:18}}>{message}</Text>}
  <TouchableOpacity onPress={()=>void locate()} disabled={busy} style={{backgroundColor:'#00bdd3',padding:18,borderRadius:15,alignItems:'center',marginBottom:16}}>{busy?<ActivityIndicator color='#003254'/>:<Text style={{color:'#003254',fontWeight:'900'}}>ACTIVAR GPS</Text>}</TouchableOpacity>
  <TouchableOpacity onPress={onLogin} style={{borderColor:'#497391',borderWidth:1,padding:18,borderRadius:15,alignItems:'center'}}><Text style={{color:'#fff',fontWeight:'800'}}>INICIAR SESIÓN / CREAR CUENTA</Text></TouchableOpacity>
 </View></SafeAreaView>;
}
