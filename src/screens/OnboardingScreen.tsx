import React, {useEffect, useState} from 'react';
import {BackHandler, Image, SafeAreaView, StatusBar, Text, TouchableOpacity, View} from 'react-native';
import {s} from '../theme/styles';
import {colors} from '../theme/colors';

const maps = [require('../assets/onboarding-map-1.jpg'), require('../assets/onboarding-map-2.jpg')];
export function OnboardingScreen({onContinue}: {onContinue: () => void}) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (step > 0) setStep(0);
      return true;
    });
    return () => subscription.remove();
  }, [step]);
  return (
    <View style={s.root}>
      <StatusBar barStyle="light-content" backgroundColor={colors.bg} />
      <Image source={maps[step === 0 ? 0 : 1]} resizeMode="stretch" style={{position:'absolute',left:0,right:0,top:0,width:'100%',height:'76%'}} />
      <View pointerEvents="none" style={{position:'absolute',left:0,right:0,top:'67%',bottom:0,backgroundColor:'rgba(12,13,11,.85)'}} />
      <SafeAreaView style={s.introWrap}>
        {step === 0 && <>
          <Text style={s.hero}>LA CIUDAD ES{`\n`}TUYA PARA TOMARLA.</Text>
          <Text style={s.desc}>Corre rutas. Vence tiempos. Domina el territorio.</Text>
          <TouchableOpacity style={s.primary} onPress={() => setStep(1)}><Text style={s.primaryText}>EMPIEZA A CONQUISTAR</Text></TouchableOpacity>
        </>}
        {step === 1 && <>
          <View style={s.crownBox}><Text style={s.crown}>♛</Text></View>
          <Text style={s.hero}>CÓRRELA.{`\n`}RECLÁMALA.{`\n`}DEFIÉNDELA.</Text>
          <Text style={s.desc}>Cada ruta tiene una corona. Alguien la posee. Hasta que tú la tomes.</Text>
          <TouchableOpacity style={s.primary} onPress={onContinue}><Text style={s.primaryText}>CONTINUAR</Text></TouchableOpacity>
        </>}

      </SafeAreaView>
    </View>
  );
}
