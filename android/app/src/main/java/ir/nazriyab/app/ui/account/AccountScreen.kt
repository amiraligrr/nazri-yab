package ir.nazriyab.app.ui.account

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
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.filled.Logout
import androidx.compose.material.icons.filled.Phone
import androidx.compose.material.icons.filled.Shield
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import ir.nazriyab.app.BuildConfig
import ir.nazriyab.app.data.MeResponse
import ir.nazriyab.app.data.Repo
import ir.nazriyab.app.payment.StorePayments
import ir.nazriyab.app.ui.components.EmptyBox
import ir.nazriyab.app.ui.faNum
import ir.nazriyab.app.ui.jalaliDate
import ir.nazriyab.app.ui.components.InfoBanner
import ir.nazriyab.app.ui.components.PrimaryButton
import ir.nazriyab.app.ui.components.SecondaryButton
import kotlinx.coroutines.launch

@Composable
fun AccountScreen(onLoggedOut: () -> Unit) {
    val scope = rememberCoroutineScope()
    val uriHandler = LocalUriHandler.current
    var me by remember { mutableStateOf<MeResponse?>(null) }
    var error by remember { mutableStateOf<String?>(null) }
    var loading by remember { mutableStateOf(true) }
    var loggingOut by remember { mutableStateOf(false) }

    LaunchedEffect(Unit) {
        runCatching { Repo.me() }
            .onSuccess { me = it; loading = false }
            .onFailure { error = it.message; loading = false }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
    ) {
        Text("حساب من", style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold)
        Text(
            "پروفایل، نشست‌ها و اطلاعات حساب",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        Spacer(Modifier.height(12.dp))

        when {
            loading -> Text("در حال دریافت…", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            error != null -> EmptyBox("خطا در دریافت حساب", error ?: "", "⚠️")
            me != null -> {
                val data = me!!
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(MaterialTheme.colorScheme.surface, RoundedCornerShape(24.dp))
                        .padding(18.dp),
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Box(
                            modifier = Modifier
                                .size(58.dp)
                                .background(MaterialTheme.colorScheme.primary, RoundedCornerShape(18.dp)),
                            contentAlignment = Alignment.Center,
                        ) {
                            Text(
                                "${data.user.firstName.firstOrNull() ?: ""}${data.user.lastName.firstOrNull() ?: ""}",
                                style = MaterialTheme.typography.titleLarge,
                                color = MaterialTheme.colorScheme.onPrimary,
                                fontWeight = FontWeight.Bold,
                            )
                        }
                        Column(modifier = Modifier.padding(start = 12.dp)) {
                            Text(
                                "${data.user.firstName} ${data.user.lastName}",
                                style = MaterialTheme.typography.titleLarge,
                                fontWeight = FontWeight.Bold,
                            )
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Icon(Icons.Default.LocationOn, contentDescription = null, modifier = Modifier.size(12.dp), tint = MaterialTheme.colorScheme.primary)
                                Text(
                                    "${data.user.province.name ?: "—"}، ${data.user.city.name ?: "—"}",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                )
                            }
                        }
                    }
                    Spacer(Modifier.height(12.dp))
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .background(MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.4f), RoundedCornerShape(14.dp))
                            .padding(10.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Icon(Icons.Default.Phone, contentDescription = null, modifier = Modifier.size(14.dp), tint = MaterialTheme.colorScheme.primary)
                        Text(
                            data.user.phone ?: "—",
                            style = MaterialTheme.typography.bodySmall,
                            modifier = Modifier.padding(start = 6.dp),
                        )
                        Text(
                            " · تأیید نشده",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.secondary,
                        )
                    }
                    Spacer(Modifier.height(8.dp))
                    Text(
                        "عضویت: ${jalaliDate(data.user.createdAt)}",
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )

                    Spacer(Modifier.height(14.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        StatBox("گزارش‌ها", data.summary.reports["total"] ?: 0, Modifier.weight(1f))
                        StatBox("تأییدشده", data.summary.reports["approved"] ?: 0, Modifier.weight(1f))
                        StatBox("در انتظار", data.summary.reports["pending"] ?: 0, Modifier.weight(1f))
                    }
                }

                Spacer(Modifier.height(12.dp))
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(MaterialTheme.colorScheme.surface, RoundedCornerShape(20.dp))
                        .padding(14.dp),
                ) {
                    Text("نشست‌های فعال", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                    data.sessions.forEach { session ->
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(top = 8.dp)
                                .background(MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.35f), RoundedCornerShape(12.dp))
                                .padding(10.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                        ) {
                            Column {
                                Text(
                                    session.deviceLabel ?: if (session.platform == "android") "اپلیکیشن اندروید" else "مرورگر",
                                    style = MaterialTheme.typography.labelMedium,
                                )
                                Text(
                                    "آخرین استفاده: ${jalaliDate(session.lastUsedAt)}",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                )
                            }
                            Text("فعال", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary)
                        }
                    }
                }

                Spacer(Modifier.height(12.dp))
                InfoBanner(
                    title = "تأیید پیامکی",
                    text = "شماره موبایل تأیید نشده است. اگر نشست این دستگاه از بین برود، بازیابی خودکار حساب ممکن نیست.",
                    tone = MaterialTheme.colorScheme.secondary,
                    background = MaterialTheme.colorScheme.secondaryContainer.copy(alpha = 0.4f),
                )
                Spacer(Modifier.height(12.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    TextButton(onClick = { uriHandler.openUri("${BuildConfig.WEBSITE_URL}/terms") }) { Text("قوانین") }
                    TextButton(onClick = { uriHandler.openUri("${BuildConfig.WEBSITE_URL}/privacy") }) { Text("حریم خصوصی") }
                    TextButton(onClick = { uriHandler.openUri("mailto:founder@yourlifeos.ir") }) { Text("پشتیبانی") }
                }

                Spacer(Modifier.height(12.dp))
                SecondaryButton(
                    text = if (loggingOut) "در حال خروج…" else "خروج از حساب",
                    onClick = {
                        loggingOut = true
                        scope.launch {
                            Repo.logout()
                            loggingOut = false
                            onLoggedOut()
                        }
                    },
                    enabled = !loggingOut,
                )
            }
        }

        Spacer(Modifier.height(20.dp))
        Row(verticalAlignment = Alignment.CenterVertically) {
            Icon(Icons.Default.Shield, contentDescription = null, modifier = Modifier.size(14.dp), tint = MaterialTheme.colorScheme.primary)
            Text(
                "نسخه ${StorePayments.label(BuildConfig.STORE)} · ${BuildConfig.VERSION_NAME}",
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.padding(start = 4.dp),
            )
        }
        Spacer(Modifier.height(6.dp))
        Text(
            "made by Amiraligrr for everyone, everywhere · founder@yourlifeos.ir",
            style = MaterialTheme.typography.labelSmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.6f),
        )
        Spacer(Modifier.height(20.dp))
    }
}

@Composable
private fun StatBox(label: String, value: Int, modifier: Modifier = Modifier) {
    Column(
        modifier = modifier
            .background(MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.45f), RoundedCornerShape(12.dp))
            .padding(10.dp),
    ) {
        Text(label, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        Text(faNum(value), style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
        Text("مورد", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.7f), fontSize = 8.sp)
    }
}
