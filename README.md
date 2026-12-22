# OLO Runners — React Native + GPS + Android

React Native 0.87.1 project with the Crown-inspired interface, GPS/race flow, BATALLAS and REINO screens.

## Android build fix
This package includes the missing Gradle wrapper entry points and wrapper configuration that were absent from the previous package:
- `android/gradlew`
- `android/gradlew.bat`
- `android/gradle/wrapper/gradle-wrapper.properties`

The wrapper downloads Gradle 8.11.1 on first Android build.

## Important
Keep this compatibility setting in `android/app/build.gradle`:
`playServicesLocationVersion = '21.0.1'`

## Install
```bash
npm install
npx react-native start
```

In another terminal:
```bash
cd ~/Desktop/WalkGuard
npx react-native run-android
```


## Android build compatibility (RN 0.87.1)
This version uses Android Gradle Plugin 9.2.1, Kotlin 2.2.0 and Gradle 9.4.1, matching the React Native 0.87 generation. The Gradle wrapper script and properties are kept in sync.

## Nombre de la aplicación
El nombre visible en Android es OLO Runners. Se conserva temporalmente el identificador interno `com.walkguard` y el nombre del componente `WalkGuard` para mantener compatibilidad. No se cambió el icono ni se integró todavía la API OLO.
