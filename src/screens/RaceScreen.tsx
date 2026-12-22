import {CloseIcon} from '../components/CloseIcon';
import React,{useEffect,useRef} from 'react';
import {StatusBar} from 'react-native';
import {SafeAreaView,Text,TouchableOpacity,View} from '../theme/ThemedPrimitives';;
import {s} from '../theme/styles';
import {colors} from '../theme/colors';
import {DemoRoute,Point} from '../types/race';
import {MapView,MapHandle} from '../components/MapView';
import {formatDuration} from '../utils/time';

type Props={route:DemoRoute;seconds:number;speed:number;distance:number;gps:boolean;location:Point|null;onStop:()=>void};
export function RaceScreen({route,seconds,speed,distance,gps,location,onStop}:Props){
 const mapRef=useRef<MapHandle|null>(null);
 const lastTrail=useRef<Point|null>(null);
 // La geometría oficial ya fue recuperada desde /api/v1/routes/:id/geometry al seleccionar la ruta.
 useEffect(()=>{
  if(route.coordinates && route.coordinates.length>=2){
   mapRef.current?.send({type:'route',route:{coordinates:route.coordinates}});
  }
 },[route.id,route.coordinates]);
 useEffect(()=>{
  if(!location)return;
  mapRef.current?.send({type:'nativeGps',p:location,center:false});
  if(!lastTrail.current || lastTrail.current.latitude!==location.latitude || lastTrail.current.longitude!==location.longitude){
   mapRef.current?.send({type:'trail',p:location});
   lastTrail.current=location;
  }
 },[location]);
 const pace=speed>0?(60/Math.max(speed,.1)).toFixed(2).replace('.',':'):'--:--';
 return <View style={s.challengeOverlay}>
  <StatusBar barStyle="light-content" backgroundColor="#003565" translucent={false}/>
  <SafeAreaView style={{flex:1,paddingTop:StatusBar.currentHeight||24}}>
   <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:22,paddingVertical:8}}>
    <TouchableOpacity accessibilityLabel="Finalizar carrera" style={s.roundClose} onPress={onStop}><CloseIcon /></TouchableOpacity>
    <Text style={s.raceName} numberOfLines={1}>{route.name}</Text>
    <View style={{width:48}}/>
   </View>
   <View style={{flex:1,minHeight:180,marginHorizontal:16,borderRadius:20,overflow:'hidden',borderWidth:1,borderColor:'rgba(255,255,255,.15)'}}>
    <MapView ref={mapRef} onPick={()=>{}}/>
    <View pointerEvents="none" style={{position:'absolute',left:12,top:12,backgroundColor:'rgba(0,53,101,.91)',paddingHorizontal:12,paddingVertical:8,borderRadius:16}}>
     <Text style={{color:colors.white,fontSize:11,fontWeight:'800'}}>RECORRIDO OFICIAL · {route.distanceKm.toFixed(2)} KM</Text>
    </View>
    <View pointerEvents="none" style={{position:'absolute',left:12,bottom:12,backgroundColor:'rgba(0,53,101,.91)',paddingHorizontal:12,paddingVertical:7,borderRadius:14}}>
     <Text style={{color:colors.white,fontSize:11}}>● Inicio   ● Final   ● Tu posición</Text>
    </View>
   </View>
   <View style={{paddingHorizontal:28,paddingTop:18,paddingBottom:18}}>
    <View style={[s.aheadPill,{marginBottom:14}]}><Text style={s.aheadT}>♛ -1 SEG POR DELANTE</Text></View>
    <Text style={s.cap}>TIEMPO</Text>
    <Text style={[s.raceTime,{fontSize:68,lineHeight:76}]}>{formatDuration(seconds)}</Text>
    <View style={[s.raceMetrics,{marginTop:12}]}>
     <View><Text style={s.cap}>RITMO ACTUAL</Text><Text style={[s.metricBig,{fontSize:26}]}>{pace}</Text></View>
     <View><Text style={s.cap}>DISTANCIA</Text><Text style={[s.metricBig,{fontSize:26}]}>{(distance/1000).toFixed(2)}<Text style={[s.metricDim,{fontSize:14}]}> / {route.distanceKm.toFixed(2)} KM</Text></Text></View>
    </View>
    <Text style={[s.taking,{fontSize:12,marginTop:16,marginBottom:0}]}>{gps?'GPS · SEGUIMIENTO ACTIVO':'GPS · ESPERANDO SEÑAL...'}</Text>
   </View>
  </SafeAreaView>
 </View>;
}
