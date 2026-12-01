package com.fastnfresh.pos;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.core.content.FileProvider;
import com.getcapacitor.BridgeActivity;
import java.io.File;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;

public class MainActivity extends BridgeActivity {
    private WebView activePrintWebView;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        if (this.bridge != null && this.bridge.getWebView() != null) {
            this.bridge.getWebView().addJavascriptInterface(new AndroidBridge(), "AndroidBridge");
        }
    }

    public class AndroidBridge {
        @JavascriptInterface
        public void printHtml(final String html, final String jobName) {
            final String safeJobName = (jobName == null || jobName.trim().isEmpty())
                    ? "FastNFresh-Receipt"
                    : jobName.trim();

            runOnUiThread(() -> {
                WebView printWebView = new WebView(MainActivity.this);
                printWebView.setWebViewClient(new WebViewClient() {
                    @Override
                    public void onPageFinished(WebView view, String url) {
                        PrintManager printManager = (PrintManager) getSystemService(Context.PRINT_SERVICE);
                        if (printManager != null) {
                            PrintDocumentAdapter adapter = view.createPrintDocumentAdapter(safeJobName);
                            printManager.print(
                                    safeJobName,
                                    adapter,
                                    new PrintAttributes.Builder().build()
                            );
                        }
                        activePrintWebView = null;
                    }
                });
                activePrintWebView = printWebView;
                printWebView.loadDataWithBaseURL(null, html, "text/html", "UTF-8", null);
            });
        }

        @JavascriptInterface
        public boolean shareCsv(final String csvContent, final String fileName) {
            try {
                final String safeName = (fileName == null || fileName.trim().isEmpty())
                        ? "FastNFresh_Sales.csv"
                        : fileName.replaceAll("[^a-zA-Z0-9._-]", "_");
                File outFile = new File(getCacheDir(), safeName);
                try (FileOutputStream fos = new FileOutputStream(outFile)) {
                    fos.write(csvContent.getBytes(StandardCharsets.UTF_8));
                }
                Uri contentUri = FileProvider.getUriForFile(
                        MainActivity.this,
                        getPackageName() + ".fileprovider",
                        outFile
                );
                Intent intent = new Intent(Intent.ACTION_SEND);
                intent.setType("text/csv");
                intent.putExtra(Intent.EXTRA_STREAM, contentUri);
                intent.putExtra(Intent.EXTRA_SUBJECT, safeName);
                intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                runOnUiThread(() ->
                        startActivity(Intent.createChooser(intent, "Export Sales CSV"))
                );
                return true;
            } catch (Exception e) {
                return false;
            }
        }
    }
}
