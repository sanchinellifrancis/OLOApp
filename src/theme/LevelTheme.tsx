import React,{createContext,useContext,useMemo} from 'react';
import {StyleSheet} from 'react-native';

export type LevelPalette={primary:string;secondary:string;background:string;text:string};
export const defaultLevelPalette:LevelPalette={primary:'#39E6AD',secondary:'#252034',background:'#090B10',text:'#F7F8FA'};
const ThemeContext=createContext<LevelPalette>(defaultLevelPalette);
export const LevelThemeProvider=ThemeContext.Provider;
export const useLevelTheme=()=>useContext(ThemeContext);
const hex=/^#[\da-f]{6}$/i;
export function paletteFromLevel(level:any):LevelPalette|null{
 if(!level||!['primary_color','secondary_color','background_color','text_color'].every(k=>hex.test(level[k]||'')))return null;
 return {primary:level.primary_color,secondary:level.secondary_color,background:level.background_color,text:level.text_color};
}
const rgb=(c:string)=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
const mix=(a:string,b:string,t:number)=>'#'+rgb(a).map((v,i)=>Math.round(v*(1-t)+rgb(b)[i]*t).toString(16).padStart(2,'0')).join('');
const luminance=(c:string)=>{const [r,g,b]=rgb(c).map(x=>{const v=x/255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*r+.7152*g+.0722*b};
const readable=(bg:string)=>luminance(bg)>.45?'#101820':'#FFFFFF';
const bgHex=new Set(['#003565','#062e51','#052c51','#072c4c','#003254','#064b78','#064879','#062e51','#073a61','#102f50','#10261e']);
const cardHex=new Set(['#153f68','#0c466f','#10466a','#115077','#074567','#075078','#28577b','#06345f','#055078','#064b78']);
const accentHex=new Set(['#00bdd3','#08bdd7','#00d5e8','#00d2dc','#55bdd4','#45b7d1','#00e5b3','#12e5ae','#00bcd4','#28e5b2']);
const mutedHex=new Set(['#9ab9d0','#b9d4e4','#b7ccdc','#7fa5bf','#a7c4df','#afc6d6','#a8bfd0','#b5d2e6']);
const textHex=new Set(['#fff','#ffffff','#f7fbff','#e9f7ff','#f5fbff']);
function themedColor(value:string,property:string,p:LevelPalette):string{
 const v=value.toLowerCase();
 if(property==='color'){
  if(accentHex.has(v))return p.primary;
  if(textHex.has(v))return p.text;
  if(mutedHex.has(v))return mix(p.text,p.background,.35);
  if(bgHex.has(v))return p.secondary;
  return value;
 }
 if(property==='backgroundColor'){
  if(bgHex.has(v))return p.background;
  if(cardHex.has(v))return mix(p.background,p.secondary,.13);
  if(accentHex.has(v))return p.primary;
  if(textHex.has(v))return p.background;
  if(v.startsWith('rgba(0,53,101')||v.startsWith('rgba(12,70,111')||v.startsWith('rgba(23,79,125')||v.startsWith('rgba(18,67,109')||v.startsWith('rgba(29,86,133')||v.startsWith('rgba(31,99,150'))return mix(p.background,p.secondary,.15);
 }
 if(property==='borderColor'||property==='shadowColor'){
  if(accentHex.has(v))return p.primary;
  if(mutedHex.has(v)||cardHex.has(v))return mix(p.background,p.secondary,.35);
 }
 return value;
}
export function themedStyle(style:any,p:LevelPalette):any{
 if(!style)return style;
 if(Array.isArray(style))return style.map(s=>themedStyle(s,p));
 const flat=StyleSheet.flatten(style);
 if(!flat||typeof flat!=='object')return style;
 const result:any={...flat};
 for(const key of ['color','backgroundColor','borderColor','borderTopColor','borderBottomColor','borderLeftColor','borderRightColor','shadowColor']){
  if(typeof result[key]==='string')result[key]=themedColor(result[key],key.startsWith('border')?'borderColor':key,p);
 }
 return result;
}
export const useThemedStyle=(style:any)=>{const p=useLevelTheme();return useMemo(()=>themedStyle(style,p),[style,p]);};
export function themeReadableOnPrimary(p:LevelPalette){return readable(p.primary)}
