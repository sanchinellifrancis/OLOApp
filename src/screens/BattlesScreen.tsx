import {Alert} from '../components/OloAlert';
import {userFacingError} from '../utils/userErrors';
import React,{useCallback,useEffect,useState} from 'react';
import {RefreshControl,StatusBar} from 'react-native';
import {ActivityIndicator,SafeAreaView,ScrollView,Text,TouchableOpacity,View} from '../theme/ThemedPrimitives';;
import {colors} from '../theme/colors';
import {s} from '../theme/styles';
import {BottomNavigation} from '../components/BottomNavigation';
import {Battle,Challenge,listBattles,myChallenges,joinBattle,respondChallenge,myPlanCapabilities} from '../services/oloApi';
type Tab='ACTIVAS'|'AMIGOS'|'CLUBES';
export function BattlesScreen({onNavigate,onPlay,running}:{onNavigate:(s:'dashboard'|'battles'|'kingdom'|'profile')=>void;onPlay:()=>void;running:boolean}){
 const [tab,setTab]=useState<Tab>('ACTIVAS'),[battles,setBattles]=useState<Battle[]>([]),[challenges,setChallenges]=useState<Challenge[]>([]),[busy,setBusy]=useState(false),[error,setError]=useState(''),[canJoinChallenges,setCanJoinChallenges]=useState(false);
 const load=useCallback(async()=>{setBusy(true);setError('');try{const [b,c,cap]=await Promise.all([listBattles(),myChallenges(),myPlanCapabilities()]);setBattles(b.data||[]);setChallenges(c.data||[]);setCanJoinChallenges(cap.data.permissions['challenges.join']===true);}catch(e){setError(userFacingError(e));}finally{setBusy(false);}},[]);
 useEffect(()=>{void load()},[load]);
 const join=async(id:string)=>{try{await joinBattle(id);Alert.alert('Batalla','Te uniste correctamente.');await load()}catch(e){Alert.alert('No se pudo unir',userFacingError(e))}};
 const respond=async(id:string,accept:boolean)=>{if(accept&&!canJoinChallenges){Alert.alert('Función Premium','Tu plan actual no permite participar en desafíos.');return;}try{await respondChallenge(id,accept);await load()}catch(e){Alert.alert('Desafío',userFacingError(e))}};
 const visible=battles.filter(b=>tab==='ACTIVAS'?b.status==='open':tab==='CLUBES'?!!b.club_id:false);
 return <View style={s.battlesRoot}><StatusBar barStyle="light-content" backgroundColor={colors.bg}/><SafeAreaView style={s.battlesSafe}><ScrollView refreshControl={<RefreshControl refreshing={busy} onRefresh={()=>void load()}/>} contentContainerStyle={s.battlesContent}>
 <Text style={s.battlesTitle}>BATALLAS</Text><View style={s.battleTabs}>{(['ACTIVAS','AMIGOS','CLUBES'] as Tab[]).map(t=><TouchableOpacity key={t} onPress={()=>setTab(t)} style={[s.battleTab,tab===t&&s.battleTabActive]}><Text style={[s.battleTabText,tab===t&&s.battleTabTextActive]}>{t}</Text></TouchableOpacity>)}</View>
 {!!error&&<Text style={{color:'#ffb9b9',margin:16}}>{error}</Text>}{busy&&<ActivityIndicator color={colors.cyan}/>}
 {tab==='AMIGOS'?challenges.map(c=><View key={c.id} style={s.battleCard}><Text style={s.battleCardTitle}>DESAFÍO PERSONAL</Text><Text style={s.battleSubtitle}>Ruta: {c.route_id}</Text><Text style={s.battleSubtitle}>Estado: {c.status}</Text><Text style={s.battleSubtitle}>Finaliza: {new Date(c.ends_at).toLocaleString()}</Text>{c.status==='pending'&&!canJoinChallenges&&<Text style={{color:'#e8c489'}}>Participar en desafíos requiere un plan habilitado.</Text>}{c.status==='pending'&&<View style={{flexDirection:'row',gap:12}}><TouchableOpacity disabled={!canJoinChallenges} onPress={()=>void respond(c.id,true)} style={[s.battlePrimary,!canJoinChallenges&&{opacity:0.4}]}><Text style={s.battlePrimaryText}>ACEPTAR</Text></TouchableOpacity><TouchableOpacity onPress={()=>void respond(c.id,false)} style={s.battlePrimary}><Text style={s.battlePrimaryText}>RECHAZAR</Text></TouchableOpacity></View>}</View>):visible.map(b=><View key={b.id} style={s.battleCard}><Text style={{color:'#aaa49c',fontSize:11,fontWeight:'800',letterSpacing:2,marginBottom:15}}>BATALLA ACTIVA</Text><Text style={s.battleCardTitle}>{b.name||b.title||'Batalla OLO'}</Text><Text style={s.battleSubtitle}>Estado: {b.status}</Text>{b.ends_at&&<Text style={s.battleSubtitle}>Finaliza: {new Date(b.ends_at).toLocaleString()}</Text>}{b.status==='open'&&<TouchableOpacity style={s.battlePrimary} onPress={()=>void join(b.id)}><Text style={s.battlePrimaryText}>UNIRSE AL RETO</Text></TouchableOpacity>}</View>)}
 {!busy&&!error&&(tab==='AMIGOS'?challenges.length===0:visible.length===0)&&<Text style={{color:'#b5d2e6',textAlign:'center',marginTop:36}}>Todavía no hay {tab==='AMIGOS'?'desafíos personales':'batallas'} disponibles.</Text>}
 </ScrollView></SafeAreaView><BottomNavigation active="battles" onNavigate={onNavigate} onPlay={onPlay} running={running} onCenter={()=>onNavigate('dashboard')}/></View>
}
