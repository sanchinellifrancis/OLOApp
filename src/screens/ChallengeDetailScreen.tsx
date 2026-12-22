import React from 'react';
import {PanResponder,useWindowDimensions} from 'react-native';
import {ScrollView,Text,TouchableOpacity,View} from '../theme/ThemedPrimitives';;
import {s} from '../theme/styles';
import {DemoRoute} from '../types/race';

type Props={route:DemoRoute;startNotice:string;onClose:()=>void;onChallenge:()=>void;onLeaderboard:()=>void;onChallengeFriend:()=>void};
export function ChallengeDetailScreen({route,startNotice,onClose,onChallenge,onLeaderboard,onChallengeFriend}:Props){
 const {height}=useWindowDimensions();
 const swipeDown=PanResponder.create({onMoveShouldSetPanResponder:(_,g)=>g.dy>12&&Math.abs(g.dy)>Math.abs(g.dx)*1.2,onPanResponderRelease:(_,g)=>{if(g.dy>70||g.vy>0.8)onClose();}});
 const hasCrown=!!route.crownTime && route.crownTime!=='--:--' && route.crownTime!=='Sin datos';
 const hasBest=!!route.bestTime && route.bestTime!=='--:--';
 return <View style={{flex:1,justifyContent:'flex-end'}}>
  <TouchableOpacity accessibilityLabel="Cerrar detalle de ruta" onPress={onClose} activeOpacity={1} style={{position:'absolute',top:0,bottom:0,left:0,right:0,backgroundColor:'rgba(0,12,31,.73)'}} />
  <View style={{width:'100%',height:Math.max(350,height*0.88),maxHeight:height-30,borderTopLeftRadius:38,borderTopRightRadius:38,backgroundColor:'rgba(0,53,101,.97)',borderWidth:1,borderColor:'rgba(120,187,216,.26)',overflow:'hidden',shadowColor:'#000',shadowOpacity:.35,shadowRadius:16,elevation:16}}>
   <View {...swipeDown.panHandlers} style={{height:35,alignItems:'center',justifyContent:'flex-start',paddingTop:16}} accessibilityLabel="Deslizá hacia abajo para cerrar">
    <View style={{width:68,height:5,borderRadius:3,backgroundColor:'rgba(177,203,220,.55)'}}/>
   </View>
   <ScrollView contentContainerStyle={{flexGrow:1,paddingHorizontal:26,paddingTop:12,paddingBottom:34}} showsVerticalScrollIndicator={false}>
    <View style={s.claimTop}>
     <View style={{flex:1,paddingRight:8}}><Text style={s.challengeArea}>{route.area}</Text><Text style={[s.challengeTitle,{maxWidth:undefined,fontSize:32,lineHeight:36}]}>{route.name}</Text></View>
     <View style={[s.claimed,{marginTop:4}]}><Text style={s.claimedT}>♛ {hasCrown?'RECLAMADA':'SIN CORONA'}</Text></View>
    </View>
    <Text style={s.challengeMeta}>{route.distanceKm.toFixed(2)} KM · {route.terrain||'RUTA'} · <Text style={{color:'#ff4654'}}>Datos oficiales de OLO</Text></Text>
    <View style={[s.hr,{marginVertical:20}]}/>
    <View style={s.crownRow}>
     <View style={{flex:1}}><Text style={s.cap}>CORONA ACTUAL</Text><View style={[s.crownPill,{alignSelf:'flex-start'}]}><Text style={s.crownPillT}>♛ {hasCrown?route.crownTime:'Sin registros'}</Text></View></View>
     <View style={{alignItems:'flex-end',flex:1}}><Text style={s.cap}>TU MEJOR TIEMPO</Text><Text style={[s.bestTime,{fontSize:24}]}>{hasBest?route.bestTime:'--:--'}</Text></View>
    </View>
    <View style={[s.hr,{marginVertical:20}]}/>
    <Text style={s.cap}>DIFERENCIA</Text>
    <Text style={[s.difference,{fontSize:29,lineHeight:35,marginTop:12}]}>{hasCrown&&hasBest?'Consultá tu clasificación':'Aún no hay tiempos para comparar'}</Text>
    <View style={{flexGrow:1,minHeight:28}}/>{!!startNotice&&<Text style={{color:'#fff',textAlign:'center',marginVertical:8}}>{startNotice}</Text>}<TouchableOpacity style={[s.challengeBtn,{marginTop:18,opacity:startNotice ? 0.5 : 1}]} disabled={!!startNotice} accessibilityState={{disabled:!!startNotice}} onPress={onChallenge}><Text style={s.challengeBtnT}>DESAFIAR LA RUTA</Text></TouchableOpacity>
    <View style={s.smallActions}>
     <TouchableOpacity style={s.smallAction} onPress={onLeaderboard}><Text style={s.smallActionT}>TABLA DE{'\n'}POSICIONES</Text></TouchableOpacity>
     <TouchableOpacity style={s.smallAction} onPress={onChallengeFriend}><Text style={s.smallActionT}>DESAFIAR A UN{'\n'}AMIGO</Text></TouchableOpacity>
    </View>
   </ScrollView>
  </View>
 </View>;
}
