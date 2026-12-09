package ir.nazriyab.app.payment

import android.app.Activity
import androidx.activity.ComponentActivity
import ir.cafebazaar.poolakey.Connection
import ir.cafebazaar.poolakey.ConnectionState
import ir.cafebazaar.poolakey.Payment
import ir.cafebazaar.poolakey.config.PaymentConfiguration
import ir.cafebazaar.poolakey.config.SecurityCheck
import ir.cafebazaar.poolakey.entity.PurchaseInfo
import ir.cafebazaar.poolakey.request.PurchaseRequest
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlin.coroutines.resume
import kotlin.coroutines.resumeWithException

/**
 * Bazaar flavor: Poolakey purchase flow. Verification happens on the server
 * through Bazaar's Developers API; no client-side success is trusted.
 */
class StorePaymentGatewayImpl(private val activity: Activity) : StorePaymentGateway {
    private val payment = Payment(context = activity, config = PaymentConfiguration(SecurityCheck.Disable))
    private var connection: Connection? = null

    private suspend fun connect() {
        if (connection?.getState() == ConnectionState.Connected) return
        suspendCancellableCoroutine { continuation ->
            connection = payment.connect {
                connectionSucceed { continuation.resume(Unit) }
                connectionFailed { continuation.resumeWithException(it) }
            }
        }
    }

    override suspend fun pendingPurchases(): List<StorePurchase> {
        connect()
        val items = suspendCancellableCoroutine { continuation ->
            payment.getPurchasedProducts {
                querySucceed { continuation.resume(it) }
                queryFailed { continuation.resume(emptyList()) }
            }
        }
        return items.map { info ->
            StorePurchase("bazaar", info.productId, info.purchaseToken, info.originalJson, info.dataSignature)
        }
    }

    override suspend fun purchase(productId: String): PurchaseOutcome {
        return try {
            connect()
            val component = activity as? ComponentActivity
                ?: throw IllegalStateException("فعالیت جاری برای پرداخت بازار معتبر نیست.")

            val info = suspendCancellableCoroutine { continuation ->
                payment.purchaseProduct(
                    registry = component.activityResultRegistry,
                    request = PurchaseRequest(productId = productId, payload = "nazriyab"),
                ) {
                    purchaseSucceed { continuation.resume(it) }
                    purchaseCanceled { continuation.resumeWithException(IllegalStateException("خرید لغو شد.")) }
                    purchaseFailed { continuation.resumeWithException(it) }
                    failedToBeginFlow { continuation.resumeWithException(it) }
                }
            }

            PurchaseOutcome(
                purchase = StorePurchase(
                    store = "bazaar",
                    productId = info.productId,
                    token = info.purchaseToken,
                    originalJson = info.originalJson,
                    signature = info.dataSignature,
                ),
            )
        } catch (exception: Exception) {
            PurchaseOutcome(error = exception.message ?: "خرید بازار انجام نشد.")
        }
    }

    override suspend fun consume(purchase: StorePurchase) {
        suspendCancellableCoroutine { continuation ->
            payment.consumeProduct(purchase.token) {
                consumeSucceed { continuation.resume(Unit) }
                consumeFailed { continuation.resume(Unit) }
            }
        }
    }

    override fun close() {
        connection?.disconnect()
        connection = null
    }
}
