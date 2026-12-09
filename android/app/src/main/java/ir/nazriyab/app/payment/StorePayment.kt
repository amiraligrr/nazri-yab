package ir.nazriyab.app.payment

import android.app.Activity
import android.content.Context
import android.content.Intent

data class StorePurchase(
    val store: String,
    val productId: String,
    val token: String,
    val originalJson: String?,
    val signature: String?,
)

data class PurchaseOutcome(
    val purchase: StorePurchase? = null,
    val error: String? = null,
)

interface StorePaymentGateway {
    suspend fun pendingPurchases(): List<StorePurchase>
    suspend fun purchase(productId: String): PurchaseOutcome
    suspend fun consume(purchase: StorePurchase)
    fun close()
}

object StoreActivityBridge {
    var handler: ((Int, Int, Intent?) -> Boolean)? = null
}

object StorePayments {
    fun create(activity: Activity): StorePaymentGateway = StorePaymentGatewayImpl(activity)
    fun label(store: String): String = if (store == "bazaar") "بازار" else "مایکت"
    fun hint(store: String): String =
        if (store == "bazaar") "پرداخت از طریق بازار و تأیید API سرور"
        else "پرداخت از طریق مایکت و بررسی امضای خرید"

    fun store(context: Context): String = ir.nazriyab.app.BuildConfig.STORE
}
