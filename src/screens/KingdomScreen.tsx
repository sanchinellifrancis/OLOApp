import {userFacingError} from '../utils/userErrors';
import React,{useCallback,useEffect,useState} from 'react';
import {RefreshControl,StatusBar} from 'react-native';
import {ActivityIndicator,SafeAreaView,ScrollView,Text,View} from '../theme/ThemedPrimitives';
import {colors} from '../theme/colors';
import {BottomNavigation} from '../components/BottomNavigation';
import {Crown,myCrowns} from '../services/oloApi';
const border='rgba(186,179,170,.20)';
export function KingdomScreen({onNavigate,onPlay,running}:{onNavigate:(s:'dashboard'|'battles'|'kingdom'|'profile')=>void;onPlay:()=>void;running:boolean}){
 const [crowns,setCrowns]=useState<Crown[]>([]),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const load=useCallback(async()=>{setBusy(true);setError('');try{const r=await myCrowns();setCrowns(r.data||[])}catch(e){setError(userFacingError(e))}finally{setBusy(false)}},[]);
 useEffect(()=>{void load()},[load]);
 const km=crowns.reduce((n,c)=>n+(c.distance_m||0),0)/1000;
 const stat=(value:string,label:string,accent=false)=><View style={{flex:1,alignItems:'center'}}><Text style={{color:accent?colors.cyan:'#f4f0ea',fontSize:26,fontWeight:'800'}}>{value}</Text><Text style={{color:'#a79f96',fontSize:9,fontWeight:'800',letterSpacing:1.4,marginTop:6,textAlign:'center'}}>{label}</Text></View>;
 return <View style={{flex:1,backgroundColor:'#0d0b09'}}><StatusBar barStyle="light-content" backgroundColor="#0d0b09"/><SafeAreaView style={{flex:1}}><ScrollView refreshControl={<RefreshControl refreshing={busy} onRefresh={()=>void load()}/>} contentContainerStyle={{paddingBottom:155}}>
 <View style={{height:390,overflow:'hidden',backgroundColor:'#101613'}}>
 {Array.from({length:9},(_,i)=><View key={'v'+i} style={{position:'absolute',left:`${i*13}%`,top:0,bottom:0,width:1,backgroundColor:'rgba(166,179,167,.08)'}}/>)}
 {Array.from({length:7},(_,i)=><View key={'h'+i} style={{position:'absolute',top:i*65,left:0,right:0,height:1,backgroundColor:'rgba(166,179,167,.09)'}}/>)}
 <View style={{position:'absolute',top:-50,left:'48%',width:5,height:360,backgroundColor:'rgba(31,213,161,.42)',transform:[{rotate:'-9deg'}]}}/>
 <View style={{position:'absolute',top:140,right:48,width:4,height:210,backgroundColor:'rgba(31,213,161,.36)',transform:[{rotate:'-32deg'}]}}/>
 <Text style={{position:'absolute',top:18,left:24,color:'#aaa49c',fontSize:11,letterSpacing:3,fontWeight:'800'}}>TERRITORIO</Text><Text style={{position:'absolute',top:45,left:24,color:'#fff',fontSize:39,fontWeight:'900'}}>TU REINO</Text>
 <View style={{position:'absolute',left:15,right:15,bottom:16,paddingVertical:19,borderRadius:35,borderWidth:1,borderColor:border,backgroundColor:'rgba(13,11,9,.94)',flexDirection:'row'}}>{stat(String(crowns.length),'RUTAS DOMINADAS',true)}{stat(km.toFixed(1),'KM CONTROLADOS')}{stat(String(crowns.length),'CORONAS ACTIVAS')}{stat('—','DEFENSA MÁS LARGA')}</View>
 </View>
 <Text style={{color:'#aaa49c',fontWeight:'800',letterSpacing:3,fontSize:12,marginTop:28,marginBottom:16,marginHorizontal:24}}>CORONAS</Text>
 {busy&&<ActivityIndicator color={colors.cyan}/ >}{!!error&&<Text style={{color:'#ffb9b9',marginHorizontal:24}}>{error}</Text>}
 {!busy&&!error&&!crowns.length&&<Text style={{color:'#aaa49c',marginHorizontal:24}}>Todavía no tenés coronas. Completá rutas y competí por los mejores tiempos.</Text>}
 {crowns.map(c=><View key={c.route_id} style={{marginHorizontal:16,marginBottom:12,padding:20,minHeight:100,borderRadius:35,borderWidth:1,borderColor:border,flexDirection:'row',alignItems:'center'}}><View style={{flex:1}}><Text style={{color:'#f4f0ea',fontWeight:'800',fontSize:17}}>{(c.route_name||'Ruta OLO').toUpperCase()}</Text><Text style={{color:'#d7cec1',marginTop:10,fontSize:13}}>♛  {c.acquired_at?`Desde ${new Date(c.acquired_at).toLocaleDateString()}`:'Corona activa'}</Text></View><Text style={{color:'#aaa49c',fontSize:16,fontWeight:'700'}}>{c.distance_m?`${(c.distance_m/1000).toFixed(2)} km`:''}</Text></View>)}
 </ScrollView></SafeAreaView><BottomNavigation active="kingdom" onNavigate={onNavigate} onPlay={onPlay} running={running} onCenter={()=>onNavigate('dashboard')}/></View>;
}
