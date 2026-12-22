import React from 'react';

import {View} from '../theme/ThemedPrimitives';;

/** Centered close glyph drawn with strokes, avoiding Android font baseline offsets. */
export function CloseIcon({size = 22, color = '#FFFFFF'}: {size?: number; color?: string}) {
  const stroke = Math.max(2, Math.round(size / 11));
  return (
    <View pointerEvents="none" style={{width: size, height: size, alignItems: 'center', justifyContent: 'center'}}>
      <View style={{position: 'absolute', width: size, height: stroke, borderRadius: stroke / 2, backgroundColor: color, transform: [{rotate: '45deg'}]}} />
      <View style={{position: 'absolute', width: size, height: stroke, borderRadius: stroke / 2, backgroundColor: color, transform: [{rotate: '-45deg'}]}} />
    </View>
  );
}
