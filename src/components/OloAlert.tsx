import React, {useEffect, useRef, useState} from 'react';
import {BackHandler, Modal, Pressable, StyleSheet, Text, View} from 'react-native';

type Action = {text?: string; onPress?: (value?: string) => void; style?: 'default' | 'cancel' | 'destructive'; isPreferred?: boolean};
type Notice = {title: string; message: string; actions: Action[]};
let listener: ((notice: Notice) => void) | null = null;
const pending: Notice[] = [];

// API compatible with the Alert.alert calls already used throughout OLO.
export const Alert = {
  alert(title: string, message?: string, buttons?: Action[]) {
    const notice: Notice = {title, message: message || '', actions: buttons?.length ? buttons : [{text: 'Entendido'}]};
    if (notice.title === 'Sesión cerrada' && pending.some(item => item.title === 'Sesión cerrada')) return;
    if (listener) listener(notice);
    else pending.push(notice);
  },
};

export function OloAlertHost() {
  const [active, setActive] = useState<Notice | null>(null);
  const [queue, setQueue] = useState<Notice[]>([]);
  const revocationPending = useRef(false);
  useEffect(() => {
    listener = notice => {
      if (notice.title === 'Sesión cerrada') {
        if (revocationPending.current) return;
        revocationPending.current = true;
      }
      setQueue(old => [...old, notice]);
    };
    if (pending.length) {const waiting = pending.splice(0); if(waiting.some(n => n.title === 'Sesión cerrada'))revocationPending.current=true; setQueue(old => [...old, ...waiting]);}
    return () => {listener = null;};
  }, []);
  useEffect(() => {
    if (!active && queue.length) {
      setActive(queue[0]);
      setQueue(old => old.slice(1));
    }
  }, [active, queue]);
  const close = (action?: Action) => {
    if (active?.title === 'Sesión cerrada') revocationPending.current = false;
    setActive(null);
    action?.onPress?.();
  };
  const isError = !!active && /error|no se pudo|no pudimos|rechazad|fall[oó]|incorrect|no disponible/i.test(active.title);
  return <Modal visible={!!active} transparent animationType="fade" onRequestClose={() => close(active?.actions.find(a => a.style === 'cancel'))} statusBarTranslucent>
    <View style={styles.overlay}>
      <View style={styles.card} accessibilityViewIsModal>
        <View style={[styles.symbol, isError && styles.symbolError]}><Text style={[styles.symbolText, isError && styles.symbolTextError]}>{isError ? '!' : '✓'}</Text></View>
        <Text style={styles.title}>{active?.title}</Text>
        {!!active?.message && <Text style={styles.message}>{active.message}</Text>}
        <View style={styles.actions}>
          {active?.actions.map((action, index) => {
            const secondary = action.style === 'cancel';
            const destructive = action.style === 'destructive';
            return <Pressable key={`${index}-${action.text}`} accessibilityRole="button" onPress={() => close(action)} style={({pressed}) => [styles.button, secondary && styles.secondary, destructive && styles.destructive, pressed && {opacity: 0.75}]}>
              <Text style={[styles.buttonText, secondary && styles.secondaryText, destructive && styles.destructiveText]}>{action.text || 'Aceptar'}</Text>
            </Pressable>;
          })}
        </View>
      </View>
    </View>
  </Modal>;
}

const styles = StyleSheet.create({
  overlay: {flex: 1, justifyContent: 'center', alignItems: 'center', padding: 26, backgroundColor: 'rgba(0,19,38,0.78)'},
  card: {width: '100%', maxWidth: 390, borderRadius: 26, backgroundColor: '#063D60', borderWidth: 1, borderColor: '#147E9C', paddingHorizontal: 24, paddingTop: 28, paddingBottom: 22, alignItems: 'center', elevation: 16, shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 22, shadowOffset: {width: 0, height: 12}},
  symbol: {width: 60, height: 60, borderRadius: 20, backgroundColor: '#075A73', borderWidth: 1, borderColor: '#00C2D9', alignItems: 'center', justifyContent: 'center', marginBottom: 19},
  symbolError: {backgroundColor: '#613A48', borderColor: '#FF9B9B'},
  symbolText: {fontSize: 30, fontWeight: '900', color: '#00D5E8'},
  symbolTextError: {color: '#FFB4B4'},
  title: {fontSize: 22, fontWeight: '800', color: '#FFFFFF', textAlign: 'center', marginBottom: 10},
  message: {fontSize: 16, lineHeight: 23, color: '#C4E1ED', textAlign: 'center', marginBottom: 24},
  actions: {width: '100%', gap: 10, marginTop: 8},
  button: {minHeight: 50, borderRadius: 15, backgroundColor: '#00BFD5', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14},
  buttonText: {fontSize: 16, fontWeight: '800', color: '#003653'},
  secondary: {backgroundColor: '#105170', borderWidth: 1, borderColor: '#2C7993'},
  secondaryText: {color: '#E1F3F9'},
  destructive: {backgroundColor: '#8E3D51'},
  destructiveText: {color: '#FFFFFF'},
});
