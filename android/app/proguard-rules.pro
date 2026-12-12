# Add project specific ProGuard rules here.
# Keep Google Mobile Ads / UMP classes
-keep class com.google.android.gms.ads.** { *; }
-keep class com.google.android.ump.** { *; }
-keep class io.invertase.googlemobileads.** { *; }

# Keep Notifee classes
-keep class io.invertase.notifee.** { *; }
-keep class app.notifee.core.** { *; }

# Keep react-native-iap / Nitro / Google Play Billing classes
-keep class com.margelo.nitro.** { *; }
-keep class com.android.billingclient.api.** { *; }
-keep class dev.hyo.openiap.** { *; }

# Keep Sound, ViewShot, Share, Haptics
-keep class com.zmxv.RNSound.** { *; }
-keep class fr.greweb.reactnativeviewshot.** { *; }
-keep class cl.json.** { *; }
-keep class com.mkuczera.** { *; }
