package com.jarvis.assistant;

import android.Manifest;
import android.content.Intent;
import android.net.Uri;
import android.provider.AlarmClock;
import android.telephony.PhoneNumberUtils;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

@CapacitorPlugin(name = "JarvisNative", permissions = {@Permission(alias = "microphone", strings = {Manifest.permission.RECORD_AUDIO})})
public class JarvisNativePlugin extends Plugin {
    @PluginMethod
    public void requestMicrophonePermission(PluginCall call) {
        if (getPermissionState("microphone") == com.getcapacitor.PermissionState.GRANTED) {
            JSObject result = new JSObject();
            result.put("granted", true);
            call.resolve(result);
        } else {
            requestPermissionForAlias("microphone", call, "microphonePermissionCallback");
        }
    }

    @PermissionCallback
    private void microphonePermissionCallback(PluginCall call) {
        JSObject result = new JSObject();
        boolean granted = getPermissionState("microphone") == com.getcapacitor.PermissionState.GRANTED;
        result.put("granted", granted);
        if (granted) call.resolve(result);
        else call.reject("Microphone permission was not granted. Enable it in Android Settings > Apps > JARVIS > Permissions.");
    }

    @PluginMethod
    public void openApp(PluginCall call) {
        String name = call.getString("name", "").trim().toLowerCase();
        String pkg = null;
        switch (name) {
            case "settings": pkg = "com.android.settings"; break;
            case "camera": pkg = "com.android.camera2"; break;
            case "chrome": pkg = "com.android.chrome"; break;
            case "youtube": pkg = "com.google.android.youtube"; break;
            case "maps": case "google maps": pkg = "com.google.android.apps.maps"; break;
            case "calculator": pkg = "com.google.android.calculator"; break;
            case "phone": case "dialer":
                Intent dial = new Intent(Intent.ACTION_DIAL);
                getActivity().startActivity(dial);
                call.resolve(); return;
            case "messages": case "sms":
                Intent sms = new Intent(Intent.ACTION_MAIN);
                sms.addCategory(Intent.CATEGORY_APP_MESSAGING);
                getActivity().startActivity(sms);
                call.resolve(); return;
        }
        if (pkg == null) { call.reject("I don't have a launcher shortcut for that app yet. Try Settings, Camera, Chrome, YouTube, Maps, Calculator, Phone, or Messages."); return; }
        Intent launch = getContext().getPackageManager().getLaunchIntentForPackage(pkg);
        if (launch == null) { call.reject("That app is not installed or Android does not expose it."); return; }
        getActivity().startActivity(launch);
        call.resolve();
    }

    @PluginMethod
    public void setAlarm(PluginCall call) {
        Integer hour = call.getInt("hour");
        Integer minute = call.getInt("minute", 0);
        String label = call.getString("label", "JARVIS reminder");
        if (hour == null || hour < 0 || hour > 23 || minute < 0 || minute > 59) {
            call.reject("Please provide a valid time."); return;
        }
        Intent intent = new Intent(AlarmClock.ACTION_SET_ALARM);
        intent.putExtra(AlarmClock.EXTRA_HOUR, hour);
        intent.putExtra(AlarmClock.EXTRA_MINUTES, minute);
        intent.putExtra(AlarmClock.EXTRA_MESSAGE, label);
        intent.putExtra(AlarmClock.EXTRA_SKIP_UI, false);
        getActivity().startActivity(intent);
        call.resolve();
    }

    @PluginMethod
    public void dialNumber(PluginCall call) {
        String number = call.getString("number", "").trim();
        if (number.isEmpty()) { call.reject("Please provide a phone number."); return; }
        Intent intent = new Intent(Intent.ACTION_DIAL, Uri.fromParts("tel", number, null));
        getActivity().startActivity(intent);
        call.resolve();
    }

    @PluginMethod
    public void draftMessage(PluginCall call) {
        String number = call.getString("number", "").trim();
        String body = call.getString("body", "");
        Intent intent = new Intent(Intent.ACTION_SENDTO, Uri.parse("smsto:" + Uri.encode(number)));
        intent.putExtra("sms_body", body);
        getActivity().startActivity(intent);
        call.resolve();
    }
}