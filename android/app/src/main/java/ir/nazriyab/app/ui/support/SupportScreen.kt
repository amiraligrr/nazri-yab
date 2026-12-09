package ir.nazriyab.app.ui.support

import android.app.Activity
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material3.Checkbox
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import ir.nazriyab.app.BuildConfig
import ir.nazriyab.app.data.Donation
import ir.nazriyab.app.data.DonationProduct
import ir.nazriyab.app.data.Repo
import ir.nazriyab.app.data.Supporter
import ir.nazriyab.app.data.VerifyDonationRequest
import ir.nazriyab.app.payment.StorePayments
import ir.nazriyab.app.ui.components.AppField
import ir.nazriyab.app.ui.components.EmptyBox
import ir.nazriyab.app.ui.components.InfoBanner
import ir.nazriyab.app.ui.components.PrimaryButton
import ir.nazriyab.app.ui.faNum
import ir.nazriyab.app.ui.statusLabel
import ir.nazriyab.app.ui.toman
import kotlinx.coroutines.launch

@Composable
fun SupportScreen() {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val activity = context as? Activity
    val gateway = remember { activity?.let { StorePayments.create(it) } }

    var products by remember { mutableStateOf<List<DonationProduct>>(emptyList()) }
    var storeEnabled by remember { mutableStateOf(false) }
    var donations by remember { mutableStateOf<List<Donation>>(emptyList()) }
    var supporters by remember { mutableStateOf<List<Supporter>>(emptyList()) }
    var donors by remember { mutableStateOf(0) }
    var loading by remember { mutableStateOf(true) }
    var error by remember { mutableStateOf<String?>(null) }
    var message by remember { mutableStateOf<String?>(null) }
    var purchasing by remember { mutableStateOf<String?>(null) }
    var showName by remember { mutableStateOf(false) }
    var showAmount by remember { mutableStateOf(false) }
    var displayName by remember { mutableStateOf("") }

    suspend fun refresh() {
        runCatching { Repo.donationProducts(BuildConfig.STORE) }
            .onSuccess {
                products = it.products
                storeEnabled = it.stores[BuildConfig.STORE]?.enabled ?: false
            }
            .onFailure { error = it.message }
        runCatching { Repo.myDonations() }.onSuccess { donations = it }
        runCatching { Repo.supporters() }.onSuccess {
            supporters = it.supporters
            donors = it.totals.donors
        }
        loading = false
    }

    suspend fun recoverPending() {
        val manager = gateway ?: return
        val pending = runCatching { manager.pendingPurchases() }.getOrDefault(emptyList())
        if (pending.isEmpty()) return

        var recovered = 0
        for (purchase in pending) {
            val product = products.firstOrNull { it.productId == purchase.productId } ?: continue
            val outcome = runCatching {
                Repo.verifyDonation(
                    VerifyDonationRequest(
                        store = BuildConfig.STORE,
                        productId = product.productId,
                        purchaseToken = purchase.token,
                        originalJson = purchase.originalJson,
                        signature = purchase.signature,
                        showName = false,
                        showAmount = false,
                        displayName = null,
                    ),
                )
            }
            if (outcome.isSuccess) {
                runCatching { manager.consume(purchase) }
                recovered++
            }
        }
        if (recovered > 0) {
            message = "خرید قبلی بازیابی و ثبت شد. ممنون از حمایتت."
            refresh()
        }
    }

    LaunchedEffect(Unit) {
        refresh()
        runCatching { recoverPending() }
    }
    DisposableEffect(Unit) {
        onDispose { gateway?.close() }
    }

    fun buy(product: DonationProduct) {
        val paymentManager = gateway ?: run {
            message = "درگاه پرداخت در این نسخه در دسترس نیست."
            return
        }
        purchasing = product.productId
        message = null
        scope.launch {
            val outcome = paymentManager.purchase(product.productId)
            if (outcome.purchase == null) {
                purchasing = null
                message = outcome.error ?: "خرید انجام نشد."
                return@launch
            }

            val purchase = outcome.purchase
            runCatching {
                Repo.verifyDonation(
                    VerifyDonationRequest(
                        store = BuildConfig.STORE,
                        productId = product.productId,
                        purchaseToken = purchase.token,
                        originalJson = purchase.originalJson,
                        signature = purchase.signature,
                        showName = showName,
                        showAmount = showAmount,
                        displayName = if (showName) displayName.trim() else null,
                    ),
                )
            }.onSuccess {
                runCatching { paymentManager.consume(purchase) }
                message = "حمایت شما ثبت شد. ممنون که همراهی می‌کنی."
                refresh()
            }.onFailure {
                message = it.message ?: "تأیید پرداخت انجام نشد."
            }
            purchasing = null
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                modifier = Modifier
                    .size(46.dp)
                    .background(MaterialTheme.colorScheme.secondaryContainer, RoundedCornerShape(15.dp)),
                contentAlignment = Alignment.Center,
            ) {
                Icon(Icons.Default.Favorite, contentDescription = null, tint = MaterialTheme.colorScheme.secondary)
            }
            Column(modifier = Modifier.padding(start = 10.dp)) {
                Text("حمایت از نذری‌یاب", style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold)
                Text(
                    "نسخه ${StorePayments.label(BuildConfig.STORE)} · ${faNum(donors)} حامی",
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        }
        Spacer(Modifier.height(8.dp))
        Text(
            "نذری‌یاب رایگان است و از فروش نذری درآمدی ندارد. حمایت‌ها صرف سرور، بررسی گزارش‌ها و توسعه می‌شود. مبلغ به‌صورت پیش‌فرض خصوصی است.",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        Spacer(Modifier.height(12.dp))

        if (message != null) {
            InfoBanner(text = message!!)
            Spacer(Modifier.height(10.dp))
        }
        if (error != null) {
            InfoBanner(text = error!!, background = MaterialTheme.colorScheme.errorContainer)
            Spacer(Modifier.height(10.dp))
        }

        if (!storeEnabled) {
            InfoBanner(
                title = "پرداخت این فروشگاه فعال نیست",
                text = "پرداخت ${StorePayments.label(BuildConfig.STORE)} هنوز در سرور پیکربندی نشده است. تا فعال‌شدن، تراکنشی ثبت نمی‌شود.",
            )
            Spacer(Modifier.height(10.dp))
        }

        if (loading) {
            Text("در حال دریافت بسته‌های حمایت…", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        } else if (products.isEmpty()) {
            EmptyBox(
                "بسته حمایتی ثبت نشده",
                "مدیر باید شناسه محصولات ${StorePayments.label(BuildConfig.STORE)} را در پنل تنظیم کند.",
                "💛",
            )
        } else {
            products.forEach { product ->
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(bottom = 8.dp)
                        .background(MaterialTheme.colorScheme.surface, RoundedCornerShape(18.dp))
                        .padding(14.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(product.title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                        Text(
                            "${toman(product.amountToman)} · ${StorePayments.hint(BuildConfig.STORE)}",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                    TextButton(
                        enabled = storeEnabled && purchasing == null,
                        onClick = { buy(product) },
                    ) {
                        if (purchasing == product.productId) {
                            Text("در حال پرداخت…", color = MaterialTheme.colorScheme.primary)
                        } else {
                            Text("حمایت", color = MaterialTheme.colorScheme.primary, fontWeight = FontWeight.Bold)
                        }
                    }
                }
            }
        }

        Spacer(Modifier.height(10.dp))
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .background(MaterialTheme.colorScheme.surface, RoundedCornerShape(20.dp))
                .padding(14.dp),
        ) {
            Text("نمایش عمومی", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
            Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.fillMaxWidth()) {
                Switch(checked = showName, onCheckedChange = { showName = it })
                Text("نام من در فهرست حامیان نمایش داده شود", style = MaterialTheme.typography.bodySmall, modifier = Modifier.padding(start = 8.dp))
            }
            if (showName) {
                AppField("نام نمایشی", displayName, { displayName = it.take(60) }, placeholder = "مثلاً یک رهگذر")
            }
            Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.fillMaxWidth()) {
                Switch(checked = showAmount, onCheckedChange = { showAmount = it })
                Text("مبلغ حمایتم در آمار عمومی نمایش داده شود", style = MaterialTheme.typography.bodySmall, modifier = Modifier.padding(start = 8.dp))
            }
            Spacer(Modifier.height(6.dp))
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Default.Lock, contentDescription = null, modifier = Modifier.size(13.dp), tint = MaterialTheme.colorScheme.primary)
                Text(
                    "بدون رضایت تو، نام یا مبلغ نمایش داده نمی‌شود.",
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.padding(start = 4.dp),
                )
            }
        }

        if (donations.isNotEmpty()) {
            Spacer(Modifier.height(14.dp))
            Text("تاریخچه حمایت من", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
            Spacer(Modifier.height(6.dp))
            donations.take(8).forEach { donation ->
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(bottom = 6.dp)
                        .background(MaterialTheme.colorScheme.surface, RoundedCornerShape(14.dp))
                        .padding(12.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    Column {
                        Text(toman(donation.amountToman), style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.Bold)
                        Text(
                            "${if (donation.provider == "bazaar") "بازار" else "مایکت"} · ${donation.publicId}",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                    Text(statusLabel(donation.status), style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary)
                }
            }
        }

        if (supporters.isNotEmpty()) {
            Spacer(Modifier.height(14.dp))
            Text("حامیان همراه", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
            Spacer(Modifier.height(6.dp))
            supporters.take(12).forEach { supporter ->
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(bottom = 4.dp)
                        .background(MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.4f), RoundedCornerShape(12.dp))
                        .padding(10.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    Text(supporter.displayName, style = MaterialTheme.typography.bodySmall)
                    Text(
                        supporter.totalToman?.let { toman(it) } ?: "مبلغ خصوصی",
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }
        }

        Spacer(Modifier.height(20.dp))
        Text(
            "made by Amiraligrr for everyone, everywhere · founder@yourlifeos.ir",
            style = MaterialTheme.typography.labelSmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.6f),
            modifier = Modifier.fillMaxWidth(),
        )
        Spacer(Modifier.height(20.dp))
    }
}
