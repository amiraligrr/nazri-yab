package ir.nazriyab.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.runtime.Composable
import ir.nazriyab.app.data.SessionStore
import ir.nazriyab.app.ui.AppRoot
import ir.nazriyab.app.payment.StoreActivityBridge
import ir.nazriyab.app.ui.theme.NazriYabTheme
import android.content.Intent

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        SessionStore.init(applicationContext)

        setContent {
            NazriYabTheme {
                AppRoot()
            }
        }
    }

    @Deprecated("Deprecated in Java")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        if (StoreActivityBridge.handler?.invoke(requestCode, resultCode, data) == true) {
            return
        }
        super.onActivityResult(requestCode, resultCode, data)
    }
}
