package app.tadabbur.mushaf;

import com.getcapacitor.BridgeActivity;
import android.os.Bundle;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(ArabicSpeechPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
