import React from 'react';
import {Text,TouchableOpacity,View} from '../theme/ThemedPrimitives';
import {s} from '../theme/styles';

type NavScreen = 'dashboard' | 'battles' | 'kingdom' | 'profile';
export function BottomNavigation({active,onNavigate,onPlay,running,onCenter}:{active:NavScreen;onNavigate:(screen:NavScreen)=>void;onPlay:()=>void;running:boolean;onCenter:()=>void}) {
 const nav=(icon:string,label:string,screen:NavScreen,onPress?:()=>void)=><TouchableOpacity accessibilityRole="button" accessibilityLabel={label} key={screen} onPress={onPress??(()=>onNavigate(screen))} style={[s.navItem,active===screen&&s.navOn]}><Text style={[s.navIcon,active===screen&&{color:'#19e5b2'}]}>{icon}</Text><Text style={[s.navText,active===screen&&s.navTextOn]}>{label}</Text></TouchableOpacity>;
 return <View style={s.nav}>{nav('▧','MAPA','dashboard',onCenter)}{nav('⚔','BATALLAS','battles')}<TouchableOpacity accessibilityRole="button" accessibilityLabel={running?'Detener recorrido':'Iniciar recorrido'} style={s.play} onPress={onPlay}>{running?<View style={s.stopShape}/>:<View style={s.playTriangle}/>}</TouchableOpacity>{nav('♛','REINO','kingdom')}{nav('♙','PERFIL','profile')}</View>;
}
