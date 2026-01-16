package io.ionic.starter;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onStart() {
        super.onStart();
        this.bridge.getWebView().setPadding(0, 0, 0, 0);
    }
}
