package com.olorunners

import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.uimanager.ViewManager

class RunQueueModule(context: ReactApplicationContext): ReactContextBaseJavaModule(context) {
    override fun getName() = "OloRunQueue"
    private val prefs = context.getSharedPreferences("olo_pending_runs", 0)
    @ReactMethod fun isGpsEnabled(promise: Promise) {
        try {
            val manager = reactApplicationContext.getSystemService(android.content.Context.LOCATION_SERVICE) as android.location.LocationManager
            promise.resolve(manager.isProviderEnabled(android.location.LocationManager.GPS_PROVIDER))
        } catch (e: Exception) { promise.reject("GPS_STATUS", e) }
    }
    @ReactMethod fun read(promise: Promise) { promise.resolve(prefs.getString("queue", "[]")) }
    @ReactMethod fun write(json: String, promise: Promise) {
        val ok = prefs.edit().putString("queue", json).commit()
        if(ok) promise.resolve(true) else promise.reject("STORAGE", "No se pudo guardar el recorrido")
    }
}
class RunQueuePackage: ReactPackage {
    override fun createNativeModules(context: ReactApplicationContext): List<NativeModule> = listOf(RunQueueModule(context))
    override fun createViewManagers(context: ReactApplicationContext): List<ViewManager<*, *>> = emptyList()
}
