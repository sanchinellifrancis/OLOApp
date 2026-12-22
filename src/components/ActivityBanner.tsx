import React from 'react';
import {Text,View} from '../theme/ThemedPrimitives';;import {s} from '../theme/styles';export function ActivityBanner({text}:{text:string}){return <View style={s.news}><Text numberOfLines={1} style={s.newsT}>{text}</Text></View>}
