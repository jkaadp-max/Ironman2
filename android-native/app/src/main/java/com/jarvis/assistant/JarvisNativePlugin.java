package com.jarvis.assistant;

import android.Manifest;
import android.app.Activity;
import android.speech.RecognizerIntent;
import android.speech.tts.TextToSpeech;
import java.util.Locale;
import android.content.Intent;
import android.net.Uri;
import android.provider.AlarmClock;\nimport android.provider.CalendarContract;
import android.telephony.PhoneNumberUtils;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import com.getcapacitor.annotation.ActivityCallback;

@CapacitorPlugin(name = "JarvisNative", permissions = {@Permission(alias = "microphone", strings = {Manifest.permission.RECORD_AUDIO})})
public class JarvisNativePlugin extends Plugin {
    private TextToSpeech textToSpeech;
    private boolean textToSpeechReady = false;

    @Override
    public void load() {
        super.load();
        textToSpeech = new TextToSpeech(getContext(), result -> {
            if (result == TextToSpeech.SUCCESS) {
                textToSpeechReady = true;
                textToSpeech.setLanguage(Locale.forLanguageTag("en-IN"));
            }
        });
    }

    @PluginMethod
    public void speakText(PluginCall call) {
        String text = call.getString("text", "").trim();
        if (text.isEmpty()) {
            call.reject("There is no text to speak.");
            return;
        }
        if (textToSpeech == null || !textToSpeechReady) {
            call.reject("Android text-to-speech is still starting. Try again.");
            return;
        }
        String language = call.getString("language", "en-IN");
        int languageResult = textToSpeech.setLanguage(Locale.forLanguageTag(language));
        if (languageResult == TextToSpeech.LANG_MISSING_DATA || languageResult == TextToSpeech.LANG_NOT_SUPPORTED) {
            call.reject("The selected text-to-speech language is not installed on this device.");
            return;
        }
        int result = textToSpeech.speak(text, TextToSpeech.QUEUE_FLUSH, null, "jarvis-" + System.currentTimeMillis());
        if (result == TextToSpeech.ERROR) call.reject("Android could not speak this reply.");
        else call.resolve();
    }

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
    public void startVoiceRecognition(PluginCall call) {
        if (getPermissionState("microphone") != com.getcapacitor.PermissionState.GRANTED) {
            call.reject("Microphone permission is required. Tap the microphone and allow access.");
            return;
        }
        Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        String language = call.getString("language", "en-IN");
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, language);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, language);
        intent.putExtra(RecognizerIntent.EXTRA_PROMPT, "Speak to JARVIS");
        try {
            startActivityForResult(call, intent, "voiceRecognitionResult");
        } catch (Exception e) {
            call.reject("No Android speech recognition service is available on this device.");
        }
    }

    @ActivityCallback
    private void voiceRecognitionResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null) {
            call.reject("Voice recognition was cancelled or did not return a result.");
            return;
        }
        java.util.ArrayList<String> matches = result.getData().getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
        if (matches == null || matches.isEmpty()) {
            call.reject("No speech was detected. Please try again.");
            return;
        }
        JSObject response = new JSObject();
        response.put("transcript", matches.get(0));
        call.resolve(response);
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
        if (pkg == null) {
            android.content.pm.PackageManager pm = getContext().getPackageManager();
            for (android.content.pm.ApplicationInfo app : pm.getInstalledApplications(0)) {
                String label = pm.getApplicationLabel(app).toString().toLowerCase().trim();
                if (label.equals(name) || label.contains(name) || name.contains(label)) {
                    Intent candidate = pm.getLaunchIntentForPackage(app.packageName);
                    if (candidate != null) { pkg = app.packageName; break; }
                }
            }
        }
        if (pkg == null) { call.reject("I couldn't find an installed app named " + name + ". Check the app name and try again."); return; }
        Intent launch = getContext().getPackageManager().getLaunchIntentForPackage(pkg);
        if (launch == null) { call.reject("That app is not installed or Android does not expose it."); return; }
        getActivity().startActivity(launch);
        call.resolve();
    }

    @PluginMethod
    public void setReminder(PluginCall call) {
        String title = call.getString("title", "").trim();
        Long beginTime = call.getLong("beginTime");
        if (title.isEmpty() || beginTime == null || beginTime <= System.currentTimeMillis()) {
            call.reject("Please provide a reminder title and a future time.");
            return;
        }
        Intent intent = new Intent(Intent.ACTION_INSERT);
        intent.setData(CalendarContract.Events.CONTENT_URI);
        intent.putExtra(CalendarContract.Events.TITLE, title);
        intent.putExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME, beginTime);
        intent.putExtra(CalendarContract.EXTRA_EVENT_END_TIME, beginTime + 30 * 60 * 1000L);
        intent.putExtra(CalendarContract.Events.ALL_DAY, false);
        try {
            getActivity().startActivity(intent);
            call.resolve();
        } catch (Exception e) {
            call.reject("No calendar app is available to save this reminder.");
        }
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