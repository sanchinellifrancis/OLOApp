import {checkRouteStart,useSharedFix,routeNotice} from './src/hooks/useRouteStart';
import {defaults,fetchPlatformSettings} from './src/services/platformSettings';
import {enqueueRun,syncPendingRuns} from './src/services/pendingRuns';
import {Alert, OloAlertHost} from './src/components/OloAlert';
import {LevelThemeProvider,defaultLevelPalette,paletteFromLevel,LevelPalette} from './src/theme/LevelTheme';
import {userFacingError} from './src/utils/userErrors';
import React,{useCallback,useEffect,useRef,useState} from 'react';
import {BackHandler,StatusBar,Platform,AppState} from 'react-native';
import {SafeAreaProvider,SafeAreaView} from 'react-native-safe-area-context';
import {ActivityIndicator,Text,TouchableOpacity,View} from './src/theme/ThemedPrimitives';;
import {DashboardScreen} from './src/screens/DashboardScreen';
import {RouteDetailScreen} from './src/screens/RouteDetailScreen';
import {ChallengeDetailScreen} from './src/screens/ChallengeDetailScreen';
import {PreRaceScreen} from './src/screens/PreRaceScreen';
import {RaceScreen} from './src/screens/RaceScreen';
import {BattlesScreen} from './src/screens/BattlesScreen';
import {KingdomScreen} from './src/screens/KingdomScreen';
import {AuthScreen} from './src/screens/AuthScreen';
import {ProfileScreen} from './src/screens/ProfileScreen';
import {FriendsScreen} from './src/screens/FriendsScreen';
import {MapHandle} from './src/components/MapView';
import {DemoRoute,Point} from './src/types/race';
import {useRoute} from './src/hooks/useRoute';
import {useRace,RaceResult} from './src/hooks/useRace';
import {getDiscoveryLocation,gpsEnabled} from './src/services/locationService';
import {formatDuration} from './src/utils/time';
import {discover,geometry,createRun,addRunPoints,finishRun,abandonRun,clearSession,getCurrentUserId,logout,heartbeat,onSessionReplaced,GpsSample,DiscoveredRoute,listZones,OloZone,listClubRoutes,OloClub,routeLeaderboard,routeCrown,request,listMyCompanies,setActiveCompanyId,OloCompanyMembership} from './src/services/oloApi';
type Screen='dashboard'|'battles'|'kingdom'|'profile'|'friends'|'route'|'challenge'|'preRace'|'race';
const MODES:Record<string,'nearby'|'trending'|'friends'|'clubs'>={CERCA:'nearby',TENDENCIA:'trending',AMIGOS:'friends',CLUBES:'clubs'};
const fromApi=(r:DiscoveredRoute):DemoRoute=>({id:r.route_id,zoneId:r.zone_id,area:r.distance_from_user_m!=null?`${(r.distance_from_user_m/1000).toFixed(1)} km de vos`:'OLO',name:r.route_name,meta:`${(r.distance_m/1000).toFixed(2)} KM`,distanceKm:r.distance_m/1000,minutes:0,terrain:'',crownTime:'Sin datos',bestTime:'--:--',requiredPace:'--:--',usageCount:r.usage_count});
function AppContent(){
 const [settings,setSettings]=useState(defaults);useEffect(()=>{const load=()=>void fetchPlatformSettings().then(setSettings).catch(()=>{});load();const sub=AppState.addEventListener("change",s=>{if(s==="active")load()});return ()=>sub.remove();},[]);
 const [palette,setPalette]=useState<LevelPalette>(defaultLevelPalette);
 useEffect(()=>{onSessionReplaced(()=>{
  raceControl.current?.();
  clearSession();setPalette(defaultLevelPalette);setDisplayName(null);setEntry('auth');setScreen('dashboard');setMemberships([]);setCompanyId(null);setShowCompanyPicker(false);
  Alert.alert('Sesión cerrada','Tu cuenta se abrió en otro dispositivo. Por seguridad, esta sesión dejó de estar activa.');
 });return ()=>onSessionReplaced(null);},[]);
 const reloadLevelTheme=useCallback(async()=>{
  try{const access=await request<{data:{permissions:Record<string,boolean>}}>('/api/v1/me/plan-capabilities');if(access.data?.permissions?.['runner.level_colors']!==true){setPalette(defaultLevelPalette);return;}const result=await request<{data:{level:any}}>('/api/v1/me/level');const next=paletteFromLevel(result.data?.level);setPalette(next??defaultLevelPalette);}
  catch(e){if(__DEV__)console.warn('[OLO Theme] No se pudo cargar el tema del nivel',e)}
 },[]);
 const [loggingOut,setLoggingOut]=useState(false);
 const handleLogout=async()=>{
  if(loggingOut)return;
  if(race.running){Alert.alert('Recorrido en curso','Terminá tu recorrido antes de cerrar sesión.');return;}
  setLoggingOut(true);
  try{
   await logout();
   setPalette(defaultLevelPalette);setCompanyId(null);setMemberships([]);
   setShowCompanyPicker(false);setDisplayName(null);setEntry('auth');
   setScreen('dashboard');setRoutes([]);setZones([]);setClubs([]);
  }catch(e){Alert.alert('No se pudo cerrar sesión',userFacingError(e));}
  finally{setLoggingOut(false);}
 };
 const [busy,setBusy]=useState<string|null>(null);
 const [memberships,setMemberships]=useState<OloCompanyMembership[]>([]);
 const [companyId,setCompanyId]=useState<string|null>(null);
 const [companyLoading,setCompanyLoading]=useState(false);
 const [companyError,setCompanyError]=useState('');
 const [showCompanyPicker,setShowCompanyPicker]=useState(false);
 const loadCompanies=useCallback(async()=>{
  setCompanyLoading(true);setCompanyError('');
  try {const result=await listMyCompanies();const available=(result.data||[]).filter(m=>m.status==='active'&&m.companies?.status==='active');setMemberships(available);
   // La pertenencia empresarial es opcional: por defecto se mantiene el contexto global.
   // La selección de empresa se hace explícitamente desde el selector.
   setShowCompanyPicker(false);
  }catch(e){setCompanyError(userFacingError(e));}finally{setCompanyLoading(false);}
 },[]);
 const chooseCompanyGlobal=()=>{setPalette(defaultLevelPalette);refreshSequence.current++;setActiveCompanyId(null);setCompanyId(null);setShowCompanyPicker(false);setScreen('dashboard');setSelected(null);setFilter('CERCA');setZone('Todas las zonas');setRoutes([]);setClubs([]);setZones([]);setInitialLoaded(false);};
 const chooseCompany=(id:string)=>{if(race.running){Alert.alert('Recorrido en curso','Terminá el recorrido antes de cambiar de empresa.');return;}
  setPalette(defaultLevelPalette);refreshSequence.current++;setActiveCompanyId(id);setCompanyId(id);setShowCompanyPicker(false);setScreen('dashboard');setSelected(null);setFilter('CERCA');setZone('Todas las zonas');setRoutes([]);setClubs([]);setZones([]);setInitialLoaded(false);
 };

 const busyRef=useRef(false);
 const [entry,setEntry]=useState<'auth'|'app'>('auth'),[displayName,setDisplayName]=useState<string|null>(null),[screen,setScreen]=useState<Screen>('dashboard'),[selected,setSelected]=useState<DemoRoute|null>(null),[filter,setFilter]=useState('CERCA'),[zone,setZone]=useState('Todas las zonas'),[routes,setRoutes]=useState<DemoRoute[]>([]),[zones,setZones]=useState<OloZone[]>([]),[clubs,setClubs]=useState<OloClub[]>([]),[loading,setLoading]=useState(false),[loadError,setLoadError]=useState(''),[initialLoaded,setInitialLoaded]=useState(false),[locationNotice,setLocationNotice]=useState('');
 // Android's hardware Back button must not exit the app from authentication.
 useEffect(()=>{const sub=BackHandler.addEventListener('hardwareBackPress',()=>{
  if(entry==='auth')return true;
  if(screen==='dashboard'){Alert.alert('Salir de OLO Runners','¿Querés cerrar la aplicación?', [{text:'Cancelar',style:'cancel'},{text:'Salir',onPress:()=>BackHandler.exitApp()}]);return true;}
  if(screen==='race'){Alert.alert('Recorrido en curso','Finalizá el recorrido desde la pantalla antes de salir.');return true;}
  if(screen==='preRace'){setScreen('challenge');return true;}
  if(screen==='challenge'||screen==='route'){setSelected(null);setScreen('dashboard');return true;}
  setScreen('dashboard');return true;
 });return ()=>sub.remove();},[entry,screen]);
 useEffect(()=>{if(entry!=='app'||!displayName)return;void reloadLevelTheme();},[entry,displayName,companyId,reloadLevelTheme]);
 useEffect(()=>{const sub=AppState.addEventListener('change',state=>{if(state==='active'&&entry==='app'&&displayName)void reloadLevelTheme()});return ()=>sub.remove();},[entry,displayName,reloadLevelTheme]);
 const mapRef=useRef<MapHandle|null>(null),initialMapCentered=useRef(false),runId=useRef<string|null>(null),samples=useRef<GpsSample[]>([]),saving=useRef(false);
 // Se instala antes del callback de revocación; detiene GPS inmediatamente.
 const raceControl=useRef<(()=>void)|null>(null);
 const route=useRoute();
 const persist=useCallback(async(r:RaceResult)=>{
  const id=runId.current;
  const owner=getCurrentUserId();
  if(!id||!owner||saving.current)return;
  saving.current=true;
  try{
   // Escribir ANTES de enviar. La cola sobrevive cierres de Android.
   await enqueueRun({id,owner,distance:r.distance,elapsed:r.elapsed,points:[...samples.current],savedAt:new Date().toISOString()});
   runId.current=null;samples.current=[];
   const outcome=await syncPendingRuns(owner);
   Alert.alert(outcome.remaining?'Recorrido guardado':'Recorrido sincronizado',outcome.remaining?'Tu carrera quedó almacenada en este dispositivo. Podés comenzar otra; OLO intentará enviarla al recuperar conexión.':'Tu recorrido fue enviado a OLO para validación.');
  }catch(e){
   // Si falla el almacenamiento local, mantener muestras en memoria y permitir reintentar.
   Alert.alert('No se pudo guardar en el dispositivo',userFacingError(e),[{text:'Reintentar',onPress:()=>{void persist(r);}}]);
  }finally{saving.current=false;}
 },[]);
 const race=useRace(route.destination,p=>{mapRef.current?.send({type:'trail',p});if(runId.current)samples.current.push({sequence_no:samples.current.length,recorded_at:new Date().toISOString(),latitude:p.latitude,longitude:p.longitude,accuracy_m:(p as any).accuracy_m??null,speed_mps:(p as any).speed_mps??null});},r=>{void persist(r);setScreen('dashboard');});
 // La sesión anterior debe detener GPS incluso sin interacción del corredor.
 raceControl.current=()=>{race.stop();runId.current=null;samples.current=[];saving.current=false;};
 useEffect(()=>{
  if(entry!=='app'||!displayName)return;
  let alive=true;
  let pending=false;
  const check=async()=>{if(!alive||pending)return;pending=true;try{await heartbeat();}catch(e){
   // Errores de red y 5xx NO implican revocación. request() notifica
   // únicamente si la API confirma SESSION_REPLACED.
   if(__DEV__)console.warn('[OLO session] Heartbeat no disponible',e);
  }finally{pending=false;}};
  void check();
  const timer=setInterval(()=>{void check();},(race.running?settings.heartbeat_running_seconds:settings.heartbeat_idle_seconds)*1000);
  const subscription=AppState.addEventListener('change',state=>{if(state==='active')void check();});
  return()=>{alive=false;clearInterval(timer);subscription.remove();};
 },[entry,displayName,race.running,settings.heartbeat_running_seconds,settings.heartbeat_idle_seconds]);
 useEffect(()=>{
  if(entry!=='app'||!displayName)return;
  let active=true;
  const sync=()=>{const owner=getCurrentUserId();if(owner&&active)void syncPendingRuns(owner);};
  sync();
  const interval=setInterval(sync,settings.sync_seconds*1000);
  const listener=AppState.addEventListener('change',state=>{if(state==='active')sync();});
  return()=>{active=false;clearInterval(interval);listener.remove();};
 },[entry,displayName,settings.sync_seconds]);

 const refreshSequence=useRef(0);
 const refresh=useCallback(async()=>{
  if(!displayName)return;
  const sequence=++refreshSequence.current;
  setLoading(true);setLoadError('');setLocationNotice('');setRoutes([]);setClubs([]);
  try{
   const mode=MODES[filter];
   if(mode==='clubs'){
    const response=await listClubRoutes();
    if(sequence!==refreshSequence.current)return;
    const loaded=response.data||[];
    setClubs(loaded);
    setRoutes(loaded.flatMap(c=>c.routes.map(r=>({...fromApi(r),clubId:c.id,clubName:c.name}))));
    setInitialLoaded(true);
    return;
   }

   let gps:Point|undefined;
   if(mode==='nearby'||mode==='trending'){
    const result=await getDiscoveryLocation();
    if(sequence!==refreshSequence.current)return;
    if(!result.point){
     setLocationNotice(result.message);setSelected(null);
     mapRef.current?.send({type:'clearGps'});
     setInitialLoaded(true);return;
    }
    gps=result.point;
    mapRef.current?.send({type:'nativeGps',p:gps,center:true});
   }
   const response=await discover(mode==='trending'?'nearby':mode,gps);
   if(sequence!==refreshSequence.current)return;
   if((mode==='nearby'||mode==='trending')&&!(await gpsEnabled())){if(sequence!==refreshSequence.current)return;setLocationNotice('Activá el GPS para ver rutas cercanas.');setSelected(null);mapRef.current?.send({type:'clearGps'});return;}
   if(sequence!==refreshSequence.current)return;
   const found=response.data||[];
   const ordered=mode==='trending'?[...found].sort((a,b)=>(Number(b.usage_count)||0)-(Number(a.usage_count)||0)):found;
   setRoutes(ordered.map(fromApi));
   if((mode==='nearby'||mode==='trending')&&!found.length)setLocationNotice('No hay rutas disponibles cerca de vos.');
   setInitialLoaded(true);
  }catch(e){
   if(sequence!==refreshSequence.current)return;
   if(__DEV__)console.warn('[OLO] Error descubriendo rutas',e);
   setLoadError(userFacingError(e));
  }finally{if(sequence===refreshSequence.current){setLoading(false);}}
 },[displayName,companyId,filter]);
 useEffect(()=>{void refresh();return ()=>{refreshSequence.current++;};},[refresh]);
 useEffect(()=>{
  if(entry!=='app'||screen!=='dashboard'||(filter!=='CERCA'&&filter!=='TENDENCIA'))return;
  let alive=true;let previous:boolean|undefined;
  const check=async()=>{const enabled=await gpsEnabled();if(!alive)return;const changed=previous===false&&enabled;previous=enabled;if(changed){void refresh();return;}if(enabled)return;refreshSequence.current++;setRoutes([]);setSelected(null);setLoading(false);setLocationNotice('Activá el GPS para ver rutas cercanas.');mapRef.current?.send({type:'clearGps'});};
  void check();const timer=setInterval(()=>{if(AppState.currentState==='active')void check();},1500);
  const sub=AppState.addEventListener('change',state=>{if(state==='active')void refresh();else{refreshSequence.current++;setRoutes([]);setSelected(null);setLoading(false);}});
  return()=>{alive=false;clearInterval(timer);sub.remove();};
 },[entry,screen,filter,refresh]);
 // Volver al mapa desde otra pantalla vuelve a consultar el API sin borrar datos previos.
 const previousScreen=useRef<Screen>('dashboard');
 useEffect(()=>{if(entry==='app'&&displayName&&(screen==='profile'||screen==='dashboard'))void reloadLevelTheme();},[entry,displayName,screen,reloadLevelTheme]);
 useEffect(()=>{
  const previous=previousScreen.current;previousScreen.current=screen;
  if(entry==='app'&&screen==='dashboard'&&previous!=='dashboard'){void refresh();}
 },[entry,screen,refresh]);
 // El catálogo de zonas es independiente del descubrimiento por cercanía.
 useEffect(()=>{
  if(!displayName)return;
  let active=true;
  listZones().then(response=>{if(active)setZones(response.data||[]);}).catch(e=>{if(__DEV__)console.warn('[OLO] No se pudieron cargar zonas',e);});
  return ()=>{active=false;};
 },[displayName,companyId]);
 const sharedFix=useSharedFix(entry==='app'&&['dashboard','route','challenge','preRace'].includes(screen));
 const [starts,setStarts]=useState<Record<string,Point>>({});
 useEffect(()=>{let alive=true;setStarts({});for(const id of new Set(routes.map(r=>r.id).filter((id):id is string=>!!id))){geometry(id).then(g=>{const p=g.data.coordinates[0];if(alive&&p)setStarts(old=>({...old,[id]:{latitude:p[1],longitude:p[0]}}));}).catch(()=>{});}return()=>{alive=false;};},[routes]);
 const noticeFor=(r:DemoRoute)=>routeNotice(sharedFix,r.id?starts[r.id]:undefined);
 useEffect(()=>{if(screen!=='dashboard')return;mapRef.current?.send(sharedFix.point?{type:'nativeGps',p:sharedFix.point,center:!initialMapCentered.current}:{type:'clearGps'});if(sharedFix.point)initialMapCentered.current=true;},[sharedFix,screen]);
 const visibleRoutes=zone==='Todas las zonas'?routes:routes.filter(r=>r.zoneId===zone);
 const displayedMapRoute=selected?.coordinates?.length && visibleRoutes.some(r=>r.id===selected.id)?{coordinates:selected.coordinates,distance:selected.distanceKm*1000,duration:0}:null;
 const select=async(r:DemoRoute)=>{if(!r.id||busyRef.current)return;busyRef.current=true;setBusy('Comprobando GPS...');try{if(!await gpsEnabled()){Alert.alert('Ubicación','Activá el GPS para desafiar esta ruta.');return;}const g=await geometry(r.id);const coords=g.data.coordinates.map(([longitude,latitude])=>({latitude,longitude}));if(coords.length<2)throw new Error('Esta ruta no tiene suficientes puntos GPS');const message=await checkRouteStart(coords[0]);if(message){Alert.alert('Ubicación',message);return;}setBusy('Cargando ruta y recorrido...');const [board,crown]=await Promise.all([routeLeaderboard(r.id),routeCrown(r.id)]);if(!await gpsEnabled()){Alert.alert('Ubicación','Activá el GPS para desafiar esta ruta.');return;}const time=(ms?:number)=>ms&&ms>0?formatDuration(Math.floor(ms/1000)):'--:--';setSelected({...r,coordinates:coords,crownTime:time(crown.data?.best_elapsed_ms||board.data?.[0]?.best_elapsed_ms),bestTime:'--:--'});setScreen('challenge');}catch(e){Alert.alert('Ruta no disponible',userFacingError(e));}finally{busyRef.current=false;setBusy(null);}};
 const startNotice=routeNotice(sharedFix,selected?.coordinates?.[0]);
 const challengeSelected=async()=>{if(busyRef.current||!selected?.coordinates?.length)return;busyRef.current=true;try{const message=await checkRouteStart(selected.coordinates[0]);if(message){Alert.alert('Ubicación',message);return;}setScreen('preRace');}finally{busyRef.current=false;}};
 const startSelected=async()=>{if(busyRef.current)return;if(runId.current){Alert.alert('Guardando recorrido','Esperá a que la carrera anterior quede almacenada en este dispositivo.');return;}if(!selected?.id||!selected.coordinates?.length){Alert.alert('Ruta','Seleccioná una ruta publicada');return;}busyRef.current=true;setBusy('Preparando carrera...');try{const coords=selected.coordinates;const destination=coords[coords.length-1];const message=await checkRouteStart(coords[0]);if(message){Alert.alert('Ubicación',message);return;}
 race.setOfficialPath(coords);
 try{const run=await createRun(selected.id);runId.current=run.data.id;samples.current=[];route.setStart(coords[0]);route.setDestination(destination);setScreen('race');const ok=await race.start(destination);if(!ok){await abandonRun(run.data.id);runId.current=null;setScreen('challenge');Alert.alert('GPS','No se pudo iniciar el seguimiento GPS.');}}catch(e){Alert.alert('No se pudo iniciar',userFacingError(e));}}finally{busyRef.current=false;setBusy(null);}};
 const finish=async()=>{if(busyRef.current)return;busyRef.current=true;setBusy('Guardando recorrido...');try{const result=race.finish();setScreen('challenge');await persist(result);}finally{busyRef.current=false;setBusy(null);}};
 if(entry==='auth'||!displayName)return <AuthScreen onBack={()=>{}} onLogin={name=>{setDisplayName(name);setEntry('app');void loadCompanies()}}/>;
 if(showCompanyPicker){
  return <LevelThemeProvider value={palette}><View style={{flex:1,backgroundColor:'#072c4c',padding:24,justifyContent:'center'}}>
   <Text style={{color:'#fff',fontSize:27,fontWeight:'800',marginBottom:12}}>Elegí cómo usar OLO</Text>
   <Text style={{color:'#bcd7e7',marginBottom:24}}>Podés usar OLO de forma independiente o seleccionar una empresa a la que pertenecés.</Text>
   {companyLoading&&<ActivityIndicator size="large" color="#00bdd3"/>}
   {!!companyError&&<Text style={{color:'#ffb3b3',marginBottom:16}}>{companyError}</Text>}
   <TouchableOpacity onPress={()=>chooseCompanyGlobal()} style={{padding:18,backgroundColor:'#115077',borderRadius:12,marginBottom:12}}><Text style={{color:'#fff',fontSize:18,fontWeight:'700'}}>Continuar sin empresa · OLO general</Text></TouchableOpacity>
   {!companyLoading&&memberships.map(m=><TouchableOpacity key={m.company_id} onPress={()=>chooseCompany(m.company_id)} style={{padding:18,backgroundColor:'#115077',borderRadius:12,marginBottom:12}}>
    <Text style={{color:'#fff',fontSize:18,fontWeight:'700'}}>{m.companies?.name||'Empresa'}</Text>
   </TouchableOpacity>)}
   {!companyLoading&&!memberships.length&&!companyError&&<Text style={{color:'#fff',marginBottom:16}}>No tenés empresas asociadas. Podés continuar usando OLO general.</Text>}
   <TouchableOpacity onPress={()=>void loadCompanies()} style={{padding:12,alignItems:'center'}}><Text style={{color:'#00d5e8'}}>Actualizar empresas</Text></TouchableOpacity>
   <TouchableOpacity onPress={()=>setShowCompanyPicker(false)} style={{padding:12,alignItems:'center'}}><Text style={{color:'#fff'}}>Cancelar</Text></TouchableOpacity>
   <TouchableOpacity onPress={()=>{void handleLogout()}} style={{padding:12,alignItems:'center'}}><Text style={{color:'#ffb8b8'}}>Cerrar sesión</Text></TouchableOpacity>
  </View></LevelThemeProvider>;
 }
 const content = (()=>{
 if(screen==='battles')return <BattlesScreen onNavigate={setScreen} onPlay={()=>Alert.alert('Seleccioná una ruta','Elegí una ruta publicada en Mapa para iniciar un recorrido.')} running={race.running}/>;
 if(screen==='kingdom')return <KingdomScreen onNavigate={setScreen} onPlay={()=>Alert.alert('Seleccioná una ruta','Elegí una ruta publicada en Mapa para iniciar un recorrido.')} running={race.running}/>;
 if(screen==='friends')return <FriendsScreen onBack={()=>setScreen('profile')}/>;
 if(screen==='profile')return <ProfileScreen onNavigate={setScreen} onFriends={()=>setScreen('friends')} onBack={()=>setScreen('dashboard')} onLogout={()=>{void handleLogout()}}/>;
 if(screen==='route'&&selected)return <RouteDetailScreen route={selected} onBack={()=>setScreen('dashboard')} startNotice={startNotice} onChallenge={()=>void challengeSelected()}/>;

 if(screen==='preRace'&&selected)return <PreRaceScreen route={selected} onBack={()=>setScreen('challenge')} startNotice={startNotice} onStart={startSelected}/>;
 if(screen==='race'&&selected)return <RaceScreen route={selected} seconds={race.seconds} speed={race.speed} distance={race.distance} gps={!!race.location} location={race.location} onStop={()=>{void finish()}}/>;
 return <View style={{flex:1}}><DashboardScreen filter={filter} setFilter={x=>{if(x===filter)return;refreshSequence.current++;setRoutes([]);setClubs([]);setLocationNotice('');setLoadError('');setFilter(x);setZone('Todas las zonas');setSelected(null)}} zone={zone} setZone={setZone} zones={zones} clubs={clubs} allRoutes={routes} routes={visibleRoutes} displayName={displayName} noticeFor={noticeFor} onSelect={r=>{if(!noticeFor(r))void select(r)}} onPlay={()=>{if(selected?.coordinates?.length){void challengeSelected();return;}if(visibleRoutes.length===1){if(!noticeFor(visibleRoutes[0]))void select(visibleRoutes[0]);return;}Alert.alert(visibleRoutes.length?'Elegí una ruta':'No hay rutas disponibles',visibleRoutes.length?'Tocá una de las rutas de la lista para seleccionarla.':'No encontramos rutas publicadas para esta zona y tu nivel. Revisá el nivel de tu perfil o probá Tendencia.');}} running={race.running} onCenter={()=>mapRef.current?.send({type:'center'})} onPick={()=>{}} onMapReady={()=>{if((filter==='CERCA'||filter==='TENDENCIA')&&screen==='dashboard')void refresh();}} mapRef={mapRef} route={displayedMapRoute} start={route.start} destination={route.destination} onReset={()=>{}} onNavigate={setScreen}/>{!loading&&!!locationNotice&&<View style={{position:'absolute',top:340,left:24,right:24,backgroundColor:'#102f50',padding:14,borderRadius:12,zIndex:20}}><Text style={{color:'#fff'}}>{locationNotice}</Text><TouchableOpacity onPress={()=>void refresh()}><Text style={{color:'#00bdd3',marginTop:8}}>{filter==='TENDENCIA'?'Reintentar':'Reintentar GPS'}</Text></TouchableOpacity></View>}{!loading&&!!loadError&&<View style={{position:'absolute',top:340,left:24,right:24,backgroundColor:'#102f50',padding:14,borderRadius:12,zIndex:20}}><Text style={{color:'#fff',fontWeight:'700',marginBottom:6}}>No pudimos cargar las rutas</Text><Text style={{color:'#fff'}}>{loadError}</Text><TouchableOpacity onPress={()=>void refresh()}><Text style={{color:'#00bdd3',marginTop:8}}>Reintentar</Text></TouchableOpacity></View>}</View>;
 })();
 return <LevelThemeProvider value={palette}><View style={{flex:1}}>{screen==='dashboard'&&memberships.length>0&&<TouchableOpacity onPress={()=>setShowCompanyPicker(true)} style={{backgroundColor:'#074567',paddingVertical:8,paddingHorizontal:16,alignItems:'center'}}>
  <Text style={{color:'#fff',fontWeight:'700'}}>Empresa: {(companyId?memberships.find(m=>m.company_id===companyId)?.companies?.name:'OLO general')||'OLO general'}  ▾</Text>
 </TouchableOpacity>}{screen==='challenge' ? <View style={{flex:1}}>
  <DashboardScreen hideNavigation filter={filter} setFilter={x=>{if(x===filter)return;refreshSequence.current++;setRoutes([]);setClubs([]);setLocationNotice('');setLoadError('');setFilter(x);setZone('Todas las zonas');setSelected(null)}} zone={zone} setZone={setZone} zones={zones} clubs={clubs} allRoutes={routes} routes={visibleRoutes} displayName={displayName} noticeFor={noticeFor} onSelect={r=>{if(!noticeFor(r))void select(r)}} onPlay={()=>{if(selected?.coordinates?.length){void challengeSelected();return;}if(visibleRoutes.length===1){if(!noticeFor(visibleRoutes[0]))void select(visibleRoutes[0]);return;}Alert.alert(visibleRoutes.length?'Elegí una ruta':'No hay rutas disponibles',visibleRoutes.length?'Tocá una de las rutas de la lista para seleccionarla.':'No encontramos rutas publicadas para esta zona y tu nivel. Revisá el nivel de tu perfil o probá Tendencia.');}} running={race.running} onCenter={()=>mapRef.current?.send({type:'center'})} onPick={()=>{}} onMapReady={()=>{if((filter==='CERCA'||filter==='TENDENCIA')&&screen==='dashboard')void refresh();}} mapRef={mapRef} route={displayedMapRoute} start={route.start} destination={route.destination} onReset={()=>{}} onNavigate={setScreen}/>
  {!!selected&&<View style={{position:'absolute',top:0,bottom:0,left:0,right:0,zIndex:100}}><ChallengeDetailScreen route={selected}
    onClose={()=>{setSelected(null);setScreen('dashboard')}}
    startNotice={startNotice} onChallenge={()=>void challengeSelected()}
    onLeaderboard={()=>{if(!selected.id)return;setBusy('Cargando clasificación...');routeLeaderboard(selected.id).then(result=>{const rows=result.data||[];Alert.alert('Tabla de posiciones',rows.length?rows.map((r,i)=>`${i+1}. ${r.user_id.slice(0,8)} · ${formatDuration(Math.floor(r.best_elapsed_ms/1000))}`).join('\n'):'Todavía no hay tiempos registrados.');}).catch(e=>Alert.alert('Clasificación',userFacingError(e))).finally(()=>setBusy(null));}}
    onChallengeFriend={()=>Alert.alert('Desafiar a un amigo','La selección de amigos para enviar desafíos todavía no está disponible.')}/></View>}
 </View> : content}{(!!busy || (screen==='dashboard'&&loading))&&<View accessibilityRole="progressbar" pointerEvents="auto" style={{position:'absolute',top:0,bottom:0,left:0,right:0,zIndex:999,backgroundColor:'rgba(0,18,35,.72)',alignItems:'center',justifyContent:'center',padding:24}}><ActivityIndicator size="large" color="#00bdd3"/><Text style={{color:'#fff',fontSize:16,fontWeight:'700',marginTop:18,textAlign:'center'}}>{busy || (initialLoaded ? 'Actualizando rutas...' : 'Buscando rutas cercanas...')}</Text></View>}</View></LevelThemeProvider>;
}

// A single reserved Android system-navigation area shared by every screen.
export default function App(){
 return <SafeAreaProvider><SafeAreaView edges={['top','bottom']} style={{flex:1,backgroundColor:'#171714'}}>
  <StatusBar barStyle="light-content" backgroundColor="#171714" />
  <AppContent/>
  <OloAlertHost/>
 </SafeAreaView></SafeAreaProvider>;
}
