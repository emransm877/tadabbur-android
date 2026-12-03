package app.tadabbur.mushaf;

import android.media.AudioAttributes;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.Locale;

@CapacitorPlugin(name = "ArabicSpeech")
public class ArabicSpeechPlugin extends Plugin {
    private TextToSpeech engine;
    private boolean ready;
    private PluginCall pending;
    private volatile int generation;
    private volatile String lastUtterance;
    private boolean destroyed;

    private void state(String value) {
        JSObject result = new JSObject();
        result.put("state", value);
        result.put("generation", generation);
        notifyListeners("speechState", result);
    }

    @PluginMethod
    public void speak(PluginCall call) {
        String text = call.getString("text", "").trim();
        if (text.isEmpty()) { call.reject("No Arabic text was supplied."); return; }
        getActivity().runOnUiThread(() -> {
            if (destroyed) { call.reject("Reader closed."); return; }
            if (pending != null) pending.reject("Replaced by another reading.");
            pending = call;
            if (engine == null) {
                engine = new TextToSpeech(getContext(), status -> getActivity().runOnUiThread(() -> {
                    if (destroyed) return;
                    ready = status == TextToSpeech.SUCCESS;
                    if (!ready) {
                        if (pending != null) pending.reject("Enable an Arabic text-to-speech voice in Android settings.");
                        pending = null;
                        engine.shutdown();
                        engine = null;
                        return;
                    }
                    engine.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build());
                    engine.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                        @Override public void onStart(String id) {}
                        @Override public void onDone(String id) { getActivity().runOnUiThread(() -> { if (id.equals(lastUtterance)) state("done"); }); }
                        @Override public void onError(String id) { getActivity().runOnUiThread(() -> { if (id.startsWith(generation + ":")) state("error"); }); }
                    });
                    playPending();
                }));
            } else if (ready) playPending();
        });
    }

    private void playPending() {
        PluginCall call = pending;
        pending = null;
        if (call == null) return;
        if (engine.setLanguage(new Locale("ar")) < TextToSpeech.LANG_AVAILABLE) {
            call.reject("Install an Arabic text-to-speech voice in Android settings.");
            return;
        }
        generation++;
        engine.stop();
        engine.setSpeechRate(0.85f);
        String text = call.getString("text", "");
        int limit = Math.min(3500, TextToSpeech.getMaxSpeechInputLength() - 1);
        int count = 0;
        int offset = 0;
        while (offset < text.length()) {
            int end = Math.min(offset + limit, text.length());
            if (end < text.length()) {
                int space = text.lastIndexOf(' ', end);
                if (space > offset) end = space;
                else if (Character.isHighSurrogate(text.charAt(end - 1))) end--;
            }
            String id = generation + ":" + count++;
            lastUtterance = id;
            int status = engine.speak(text.substring(offset, end), offset == 0 ? TextToSpeech.QUEUE_FLUSH : TextToSpeech.QUEUE_ADD, new Bundle(), id);
            if (status == TextToSpeech.ERROR) {
                engine.stop();
                call.reject("The Arabic speech engine could not start.");
                return;
            }
            offset = end;
        }
        state("speaking");
        JSObject result = new JSObject();
        result.put("generation", generation);
        call.resolve(result);
    }

    @PluginMethod
    public void stop(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            generation++;
            lastUtterance = null;
            if (pending != null) { pending.reject("Reading stopped."); pending = null; }
            if (engine != null) engine.stop();
            state("stopped");
            call.resolve();
        });
    }

    @Override
    protected void handleOnDestroy() {
        destroyed = true;
        if (pending != null) { pending.reject("Reader closed."); pending = null; }
        if (engine != null) { engine.stop(); engine.shutdown(); }
        engine = null;
        ready = false;
    }
}
