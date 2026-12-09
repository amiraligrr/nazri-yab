package ir.nazriyab.app.payment

import android.app.Activity
import ir.myket.billingclient.IabHelper
import ir.myket.billingclient.util.Purchase
import ir.nazriyab.app.BuildConfig
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlin.coroutines.resume
import kotlin.coroutines.resumeWithException

/**
 * Myket flavor: in-app billing through the official Myket billing client.
 * The server verifies the RSA signature; the app never marks a purchase as
 * verified on its own.
 */
class StorePaymentGatewayImpl(private val activity: Activity) : StorePaymentGateway {
    private var helper: IabHelper? = null
    private var lastPurchase: Purchase? = null
    private val purchasesByToken = mutableMapOf<String, Purchase>()

    private suspend fun ensureHelper(): IabHelper {
        helper?.let { return it }
        if (BuildConfig.MYKET_PUBLIC_KEY.isBlank()) {
            throw IllegalStateException("کلید عمومی مایکت در این نسخه تنظیم نشده است.")
        }

        val instance = IabHelper(activity.applicationContext, BuildConfig.MYKET_PUBLIC_KEY)
        suspendCancellableCoroutine { continuation ->
            instance.startSetup { result ->
                if (result.isSuccess) continuation.resume(instance)
                else continuation.resumeWithException(IllegalStateException(result.message ?: "اتصال به مایکت برقرار نشد."))
            }
        }
        helper = instance
        return instance
    }

    override suspend fun purchase(productId: String): PurchaseOutcome {
        return try {
            val instance = ensureHelper()
            val purchase = suspendCancellableCoroutine { continuation ->
                instance.launchPurchaseFlow(
                    activity,
                    productId,
                    { result, info ->
                        if (result.isSuccess && info != null) {
                            lastPurchase = info
                            purchasesByToken[info.token] = info
                            continuation.resume(info)
                        } else {
                            continuation.resumeWithException(IllegalStateException(result.message ?: "خرید انجام نشد."))
                        }
                    },
                    "nazriyab",
                )
            }

            PurchaseOutcome(
                purchase = StorePurchase(
                    store = "myket",
                    productId = purchase.sku,
                    token = purchase.token,
                    originalJson = purchase.originalJson,
                    signature = purchase.signature,
                ),
            )
        } catch (exception: Exception) {
            PurchaseOutcome(error = exception.message ?: "خرید مایکت انجام نشد.")
        }
    }

    override suspend fun pendingPurchases(): List<StorePurchase> {
        if (BuildConfig.MYKET_PUBLIC_KEY.isBlank()) return emptyList()
        val instance = runCatching { ensureHelper() }.getOrNull() ?: return emptyList()
        val purchases = suspendCancellableCoroutine { continuation ->
            instance.queryInventoryAsync(false, null) { result, inventory ->
                if (result.isSuccess && inventory != null) {
                    continuation.resume(inventory.allPurchases ?: emptyList())
                } else {
                    continuation.resume(emptyList())
                }
            }
        }
        return purchases.map { item ->
            purchasesByToken[item.token] = item
            StorePurchase("myket", item.sku, item.token, item.originalJson, item.signature)
        }
    }

    override suspend fun consume(purchase: StorePurchase) {
        val current = purchasesByToken[purchase.token] ?: lastPurchase ?: return
        val instance = helper ?: return
        suspendCancellableCoroutine { continuation ->
            instance.consumeAsync(current) { _, _ -> continuation.resume(Unit) }
        }
    }

    override fun close() {
        helper?.dispose()
        helper = null
    }
}
