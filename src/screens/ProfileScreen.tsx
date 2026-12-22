import {Alert} from '../components/OloAlert';
import {userFacingError} from '../utils/userErrors';
import React,{useEffect,useState} from 'react';
import QRCode from 'react-native-qrcode-svg';
import {Image} from 'react-native';
import {ActivityIndicator,SafeAreaView,ScrollView,Text,TouchableOpacity,View,Switch} from '../theme/ThemedPrimitives';;
import {request,myAchievements,myPlanCapabilities,MyPlanCapabilities} from '../services/oloApi';
import {BottomNavigation} from '../components/BottomNavigation';
import {useLevelTheme} from '../theme/LevelTheme';

const navy='#0d0b09', card='#181715', cyan='#1de6b5', muted='#aaa49c';
const titleStyle={color:muted,fontSize:10,fontWeight:'900' as const,letterSpacing:2.1,marginBottom:11};
const panel={backgroundColor:card,borderRadius:32,borderWidth:1,borderColor:'rgba(186,179,170,.20)'} as const;
const initials=(name:string)=>name.trim().split(/\s+/).filter(Boolean).slice(0,2).map(x=>x[0]).join('').toUpperCase()||'OL';
const seconds=(ms:any)=>{const n=Number(ms);if(!Number.isFinite(n)||n<=0)return '—';const s=Math.floor(n/1000);return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`};
export function ProfileScreen({onBack,onLogout,onFriends,onNavigate}:{onBack:()=>void;onLogout:()=>void;onFriends:()=>void;onNavigate:(screen:'dashboard'|'battles'|'kingdom'|'profile')=>void}){
 const levelPalette=useLevelTheme();
 const [data,setData]=useState<any>(null),[badges,setBadges]=useState<any[]>([]),[error,setError]=useState('');
 const [level,setLevel]=useState<any>(null),[rewards,setRewards]=useState<any[]>([]),[redeeming,setRedeeming]=useState<string|null>(null);
 const [selectedBadge,setSelectedBadge]=useState<any|null>(null);
 const [qr,setQr]=useState<{token:string;expires_at:string;rewardId:string}|null>(null);
 const [planAccess,setPlanAccess]=useState<MyPlanCapabilities|null>(null);
 const [notifications,setNotifications]=useState(true);
 const [unitKm,setUnitKm]=useState(true);
 const refreshRewards=()=>request<{data:any[]}>('/api/v1/me/rewards').then(r=>setRewards(r.data||[]));
 const redeem=async(id:string)=>{if(planAccess?.permissions['rewards.redeem']!==true){Alert.alert('Función no disponible','Tu plan actual no incluye el canje de recompensas.');return;}if(redeeming)return;setRedeeming(id);try{
  const result=await request<{data:{token:string;expires_at:string}}>(`/api/v1/me/rewards/${id}/qr`,{method:'POST',body:'{}'});
  setQr({...result.data,rewardId:id});
 }catch(e){Alert.alert('OLO',userFacingError(e))}finally{setRedeeming(null)}};
 useEffect(()=>{
  let active=true;
  myPlanCapabilities().then(r=>{if(active)setPlanAccess(r.data)}).catch(e=>{if(__DEV__)console.warn('[OLO Perfil] Permisos del plan:',e)});
  request<{data:any}>('/api/v1/me/level').then(r=>{if(active)setLevel(r.data)}).catch(e=>{if(__DEV__)console.warn('[OLO Perfil] Error en /me/level:',e)});
  void refreshRewards().catch(e=>{if(__DEV__)console.warn('[OLO Perfil] Error en /me/rewards:',e)});
  request<{data:any}>('/api/v1/me/profile-summary').then(r=>{if(active)setData(r.data)}).catch(e=>{if(active)setError(userFacingError(e));if(__DEV__)console.warn('[OLO Perfil] Error en /me/profile-summary:',e)});
  myAchievements().then(r=>{if(active)setBadges(r.data||[])}).catch(e=>{if(__DEV__)console.warn('[OLO Perfil] Error en /me/achievements:',e)});
  return ()=>{active=false};
 },[]);
 const badgeRewards=selectedBadge?rewards.filter(r=>r.achievement_id===selectedBadge.achievement_id&&(r.sponsor_id||r.redeemed_at)):[];
 const name=data?.profile?.display_name||data?.profile?.username||'Corredor';
 const runs=Array.isArray(data?.runs)?data.runs:[];
 const crowns=Array.isArray(data?.crowns)?data.crowns:[];
 const clubs=Array.isArray(data?.clubs)?data.clubs:[];
 const stats=[{value:data?String(crowns.length):'—',label:'CORONAS',color:'#f6ca56'},{value:data?String(runs.length):'—',label:'CONQUISTAS',color:'#fff'},{value:data?String(data.points??0):'—',label:'PUNTOS',color:cyan},{value:'—',label:'DÍAS DE RACHA',color:'#fff'}];
 const setting=(name:string,subtitle:string,right:string,onPress?:()=>void)=> <TouchableOpacity key={name} disabled={!onPress} onPress={onPress} style={{paddingVertical:14,paddingHorizontal:16,borderBottomWidth:.5,borderBottomColor:'rgba(255,255,255,.12)',flexDirection:'row',alignItems:'center'}}><View style={{flex:1}}><Text style={{color:'#fff',fontSize:14,fontWeight:'600'}}>{name}</Text><Text style={{color:muted,fontSize:10,marginTop:3}}>{subtitle}</Text></View><Text style={{color:cyan,fontWeight:'800',fontSize:11}}>{right}</Text></TouchableOpacity>;
 return <SafeAreaView style={{flex:1,backgroundColor:navy}}><ScrollView contentContainerStyle={{paddingHorizontal:16,paddingTop:20,paddingBottom:125}} showsVerticalScrollIndicator={false}>
 {selectedBadge ? <>
  <TouchableOpacity onPress={()=>{setSelectedBadge(null);setQr(null)}} style={{marginBottom:24,paddingVertical:10}}><Text style={{color:'#00bdd3',fontSize:16}}>‹ Volver a mi perfil</Text></TouchableOpacity>
  <View style={{alignItems:'center',padding:18,backgroundColor:'#10466a',borderRadius:20}}>
   {selectedBadge.image_url?<Image source={{uri:selectedBadge.image_url}} resizeMode="contain" style={{width:120,height:120}}/>:<Text style={{fontSize:70}}>🏅</Text>}
   <Text style={{fontSize:25,color:'#fff',fontWeight:'900',marginTop:14,textAlign:'center'}}>{selectedBadge.title||'Insignia'}</Text>
   <Text style={{color:'#00d2dc',marginTop:8}}>Insignia conseguida</Text>
  </View>
  <Text style={{color:'#fff',fontSize:19,fontWeight:'800',marginTop:28}}>Descripción</Text>
  <Text style={{color:'#b9d4e4',fontSize:16,marginTop:8}}>{selectedBadge.description||'Esta insignia reconoce tus logros en OLO.'}</Text>
  {badgeRewards.length>0&&<Text style={{color:'#fff',fontSize:19,fontWeight:'800',marginTop:28}}>Premio asociado</Text>}
  {badgeRewards.map((r:any)=><View key={r.id} style={{padding:16,marginTop:12,backgroundColor:'#10466a',borderRadius:16}}>
   <Text style={{color:'#fff',fontSize:18,fontWeight:'800'}}>{r.title}</Text>
   {!!r.description&&<Text style={{color:'#b9d4e4',marginTop:8}}>{r.description}</Text>}
   <Text style={{color:'#b9d4e4',marginTop:8}}>{({discount:"Descuento",cashback:"Reembolso",product:"Producto",service:"Servicio",other:"Otro"} as Record<string,string>)[r.reward_type]||"Premio"} · {r.reward_value||''}</Text>
   {!!r.conditions&&<Text style={{color:'#b9d4e4',marginTop:6}}>{r.conditions}</Text>}
   <TouchableOpacity disabled={planAccess?.permissions['rewards.redeem']!==true||!r.eligible||!!r.redeemed_at||!!redeeming||!r.sponsor_id} onPress={()=>void redeem(r.id)} style={{padding:14,marginTop:14,borderRadius:12,backgroundColor:r.eligible&&!r.redeemed_at&&r.sponsor_id?'#00bdd3':'#536879'}}><Text style={{fontWeight:'800',color:'#052c51',textAlign:'center'}}>{planAccess?.permissions['rewards.redeem']!==true?'No incluido en tu plan':r.redeemed_at?'Ya canjeado':!r.eligible?'No disponible':redeeming===r.id?'Generando…':'Generar QR para canjear'}</Text></TouchableOpacity>
  </View>)}
  {!!qr&&badgeRewards.some(r=>r.id===qr.rewardId)&&<View style={{padding:20,marginTop:18,alignItems:'center',borderRadius:16,backgroundColor:'#fff'}}><Text style={{color:'#052c51',fontWeight:'900',fontSize:18,marginBottom:12}}>Mostrá este QR al comercio</Text><QRCode value={qr.token} size={220}/><Text style={{color:'#052c51',marginTop:12}}>Vence: {new Date(qr.expires_at).toLocaleTimeString()}</Text><Text style={{color:'#052c51',textAlign:'center'}}>El premio solo se marca como canjeado cuando el comercio confirma la entrega.</Text><TouchableOpacity onPress={()=>{setQr(null);void refreshRewards()}} style={{marginTop:12,padding:12,backgroundColor:'#00bdd3',borderRadius:9}}><Text style={{color:'#052c51',fontWeight:'800'}}>Cerrar y actualizar</Text></TouchableOpacity></View>}
 </> : <>
  <View style={[panel,{padding:20,marginBottom:18}]}>
   <View style={{flexDirection:'row',alignItems:'center',gap:12}}>
    {data?.profile?.avatar_url?<Image source={{uri:data.profile.avatar_url}} style={{width:66,height:66,borderRadius:33}}/>:<View style={{width:66,height:66,borderRadius:33,backgroundColor:'#28577b',alignItems:'center',justifyContent:'center'}}><Text style={{color:'#fff',fontWeight:'800'}}>{initials(name)}</Text></View>}
    <View style={{flex:1}}><Text style={{color:'#fff',fontWeight:'900',fontSize:25}}>{name.toUpperCase()}</Text><Text style={{color:muted,fontSize:12,marginTop:3}}>@{data?.profile?.username||'—'}{clubs[0]?.clubs?.name?' · '+clubs[0].clubs.name:''}</Text></View>
   </View>
   {level?.level?<Text style={{color:planAccess?.permissions['runner.level_colors']===true?levelPalette.primary:cyan,marginTop:10,fontSize:12,fontWeight:'700'}}>NIVEL · {level.level.name}</Text>:null}
   <View style={{flexDirection:'row',marginTop:18,borderTopWidth:1,borderTopColor:'rgba(255,255,255,.10)',paddingTop:14}}>{stats.map((st,i)=><View key={st.label} style={{flex:1,alignItems:'center',borderRightWidth:i===3?0:1,borderRightColor:'rgba(255,255,255,.10)'}}><Text style={{color:st.color,fontSize:23,fontWeight:'900'}}>{st.value}</Text><Text style={{color:muted,fontSize:9,letterSpacing:1,marginTop:5,textAlign:'center'}}>{st.label}</Text></View>)}</View>
  </View>
  {planAccess&&<View style={[panel,{padding:14,marginBottom:16}]}><Text style={{color:'#fff',fontWeight:'800',fontSize:15}}>PLAN {planAccess.plan.toUpperCase()}</Text><Text style={{color:muted,marginTop:6,fontSize:12}}>Tus funciones habilitadas se consultan en OLO.</Text>{Object.entries(planAccess.permissions).map(([key,enabled])=><Text key={key} style={{color:enabled?'#28e5b2':'#a4a4a4',fontSize:11,marginTop:4}}>{enabled?'✓':'—'} {key}</Text>)}</View>}
  {error?<Text style={{color:'#ffb5a2',fontSize:12,marginBottom:12}}>{error}</Text>:null}
  {!data&&!error?<ActivityIndicator color={cyan} style={{marginBottom:12}}/>:null}
  <View style={[panel,{padding:16,marginBottom:20}]}><Text style={{color:muted,fontSize:11,fontWeight:'900',letterSpacing:2.3}}>CLASIFICACIÓN DE LA CIUDAD</Text><Text style={{color:'#fff',fontSize:15,fontWeight:'800',marginTop:6}}>Clasificación pendiente de datos</Text></View>
  <Text style={titleStyle}>LIBRO DE RÉCORDS</Text>
  {runs.length===0?<View style={[panel,{padding:17,marginBottom:22}]}><Text style={{color:muted}}>Todavía no tenés recorridos validados.</Text></View>:<View style={{marginBottom:22}}>{runs.map((r:any,i:number)=><View key={r.id||i} style={[panel,{paddingHorizontal:17,paddingVertical:14,marginBottom:8,flexDirection:'row',alignItems:'center'}]}><View style={{flex:1}}><Text style={{color:'#fff',fontWeight:'800',fontSize:16}}>Recorrido validado</Text><Text style={{color:muted,fontSize:11,marginTop:5}}>{r.distance_m!=null?(Number(r.distance_m)/1000).toFixed(2)+' km':'—'} · {r.started_at?new Date(r.started_at).toLocaleDateString():'—'}</Text></View><Text style={{color:'#fff',fontWeight:'900',fontSize:17}}>{seconds(r.elapsed_ms)}</Text></View>)}</View>}
  <Text style={titleStyle}>LOGROS E INSIGNIAS</Text>
  {badges.length===0?<View style={[panel,{padding:17,marginBottom:18}]}><Text style={{color:muted}}>Todavía no tenés insignias conseguidas.</Text></View>:<View style={{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',marginBottom:16}}>{badges.map((b:any)=><TouchableOpacity key={b.achievement_id} onPress={()=>{setSelectedBadge(b);setQr(null);void refreshRewards().catch(()=>{})}} style={[panel,{width:'48%',minHeight:126,alignItems:'center',justifyContent:'center',padding:12,marginBottom:10}]}>{b.image_url?<Image source={{uri:b.image_url}} style={{width:43,height:43,marginBottom:10}} resizeMode="contain"/>:<Text style={{fontSize:30,marginBottom:8}}>🏅</Text>}<Text style={{color:'#fff',fontWeight:'800',fontSize:12,textAlign:'center'}}>{b.title||'Insignia'}</Text><Text style={{color:cyan,fontSize:10,marginTop:6}}>Conseguida · Ver detalle</Text></TouchableOpacity>)}</View>}
  <TouchableOpacity onPress={onFriends} style={[panel,{padding:16,marginBottom:22,flexDirection:'row',alignItems:'center',justifyContent:'space-between'}]}><View><Text style={{color:'#fff',fontWeight:'800'}}>MIS AMIGOS</Text><Text style={{color:muted,fontSize:11,marginTop:5}}>Buscar corredores y gestionar amistades</Text></View><Text style={{color:cyan,fontSize:22}}>›</Text></TouchableOpacity>
  <Text style={titleStyle}>AJUSTES</Text>
  <View style={[panel,{overflow:'hidden',marginBottom:18}]}>
   {setting('Sesión','Cuenta OLO activa','CONECTADA')}
   <View style={{paddingVertical:10,paddingHorizontal:16,flexDirection:'row',alignItems:'center',borderBottomWidth:.5,borderBottomColor:'rgba(255,255,255,.12)'}}><View style={{flex:1}}><Text style={{color:'#fff',fontSize:14}}>Notificaciones</Text><Text style={{color:muted,fontSize:10,marginTop:3}}>Preferencia local de visualización</Text></View><Switch value={notifications} onValueChange={setNotifications} trackColor={{false:'#536e87',true:'#008da4'}} thumbColor={cyan}/></View>
   {setting('Unidades','Visualización de distancia',unitKm?'KILÓMETROS':'MILLAS',()=>setUnitKm(x=>!x))}
   {setting('Idioma / Language','Idioma de la aplicación','ES')}
   {setting('Cerrar sesión','Salir de tu cuenta','SALIR',onLogout)}
  </View>
  <TouchableOpacity onPress={onBack} style={[panel,{padding:17,alignItems:'center'}]}><Text style={{color:'#fff',fontWeight:'800',fontSize:12,letterSpacing:1.2}}>VOLVER AL MAPA</Text></TouchableOpacity>
 </>}
 </ScrollView>{!selectedBadge?<BottomNavigation active="profile" onNavigate={onNavigate} onPlay={()=>Alert.alert('Recorridos','Seleccioná una ruta desde el mapa para comenzar.')} running={false} onCenter={onBack}/>:null}</SafeAreaView>;
}
