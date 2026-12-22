import React from 'react';
import {View as RNView,Text as RNText,TouchableOpacity as RNTouchableOpacity,SafeAreaView as RNSafeAreaView,ScrollView as RNScrollView,TextInput as RNTextInput,Pressable as RNPressable,KeyboardAvoidingView as RNKeyboardAvoidingView,Switch as RNSwitch,ActivityIndicator as RNActivityIndicator} from 'react-native';
import {useLevelTheme,themedStyle} from './LevelTheme';
// Apply the same server-configured palette to shared StyleSheet styles AND inline styles.
// Keep native components/ref behavior; no fixed palette per screen.
function wrap(Component:any){
 return React.forwardRef<any,any>((props,ref)=>{
  const palette=useLevelTheme();
  const {style,contentContainerStyle,...rest}=props;
  return <Component {...rest} ref={ref} style={themedStyle(style,palette)} {...(contentContainerStyle?{contentContainerStyle:themedStyle(contentContainerStyle,palette)}:{})}/>;
 });
}
export const View=wrap(RNView);
export const Text=wrap(RNText);
export const TouchableOpacity=wrap(RNTouchableOpacity);
export const SafeAreaView=wrap(RNSafeAreaView);
export const ScrollView=wrap(RNScrollView);
export const TextInput=wrap(RNTextInput);
export const Pressable=wrap(RNPressable);
export const KeyboardAvoidingView=wrap(RNKeyboardAvoidingView);
export const Switch=wrap(RNSwitch);
export const ActivityIndicator=wrap(RNActivityIndicator);
