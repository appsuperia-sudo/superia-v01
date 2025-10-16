# ===========================
# SUPERIA V1.0 - PROGUARD RULES
# ===========================

# ===========================
# CAPACITOR CORE
# ===========================
-keep class com.getcapacitor.** { *; }
-keep @com.getcapacitor.annotation.CapacitorPlugin class * { *; }
-keepclassmembers class * {
    @com.getcapacitor.annotation.CapacitorPlugin *;
}

# ===========================
# WEBVIEW + JAVASCRIPT
# ===========================
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
-keepattributes JavascriptInterface
-keepattributes *Annotation*

# Keep all WebView classes
-keep class android.webkit.** { *; }

# ===========================
# CORDOVA PLUGINS
# ===========================
-keep class org.apache.cordova.** { *; }
-keep class org.json.** { *; }

# ===========================
# CONTACTS PLUGIN
# ===========================
-keep class com.capacitor.community.contacts.** { *; }

# ===========================
# SMS PLUGIN
# ===========================
-keep class com.awesome.cordova.plugins.sms.** { *; }

# ===========================
# DEBUGGING & STACK TRACES
# ===========================
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile

# ===========================
# NATIVE METHODS
# ===========================
-keepclasseswithmembernames class * {
    native <methods>;
}

# ===========================
# ENUMS
# ===========================
-keepclassmembers enum * {
    public static **[] values();
    public static ** valueOf(java.lang.String);
}

# ===========================
# SERIALIZABLE
# ===========================
-keepclassmembers class * implements java.io.Serializable {
    static final long serialVersionUID;
    private static final java.io.ObjectStreamField[] serialPersistentFields;
    private void writeObject(java.io.ObjectOutputStream);
    private void readObject(java.io.ObjectInputStream);
    java.lang.Object writeReplace();
    java.lang.Object readResolve();
}

# ===========================
# ANDROIDX
# ===========================
-keep class androidx.** { *; }
-keep interface androidx.** { *; }
-dontwarn androidx.**

# ===========================
# OPTIMIZATION
# ===========================
-optimizationpasses 5
-dontusemixedcaseclassnames
-dontskipnonpubliclibraryclasses
-verbose

# Remove logging in production
-assumenosideeffects class android.util.Log {
    public static *** d(...);
    public static *** v(...);
    public static *** i(...);
}
