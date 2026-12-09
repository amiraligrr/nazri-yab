package ir.nazriyab.app.ui.report

import android.content.Intent
import android.net.Uri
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
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.filled.Share
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import ir.nazriyab.app.data.Repo
import ir.nazriyab.app.data.ReportDetail
import ir.nazriyab.app.ui.components.EmptyBox
import ir.nazriyab.app.ui.components.InfoBanner
import ir.nazriyab.app.ui.components.PrimaryButton
import ir.nazriyab.app.ui.components.RemoteImage
import ir.nazriyab.app.ui.components.SecondaryButton
import ir.nazriyab.app.ui.faNum
import ir.nazriyab.app.ui.foodEmoji
import ir.nazriyab.app.ui.foodLabel
import ir.nazriyab.app.ui.jalaliDate
import ir.nazriyab.app.ui.reportTypeLabel
import ir.nazriyab.app.ui.timeOf
import kotlinx.coroutines.launch

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ReportDetailScreen(publicId: String, onBack: () -> Unit) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var report by remember { mutableStateOf<ReportDetail?>(null) }
    var error by remember { mutableStateOf<String?>(null) }
    var loading by remember { mutableStateOf(true) }
    var closureOpen by remember { mutableStateOf(false) }
    var closureReason by remember { mutableStateOf("") }
    var closureMessage by remember { mutableStateOf<String?>(null) }
    var sending by remember { mutableStateOf(false) }

    LaunchedEffect(publicId) {
        loading = true
        runCatching { Repo.report(publicId) }
            .onSuccess { report = it; loading = false }
            .onFailure { error = it.message; loading = false }
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text(report?.title ?: "جزئیات نذری", style = MaterialTheme.typography.titleMedium) },
                navigationIcon = {
                    IconButton(onClick = onBack) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "بازگشت")
                    }
                },
                actions = {
                    if (report != null) {
                        IconButton(onClick = {
                            val intent = Intent(Intent.ACTION_SEND).apply {
                                type = "text/plain"
                                putExtra(
                                    Intent.EXTRA_TEXT,
                                    "${report!!.title} — ${report!!.menu}\nhttps://nazriyab.amiraligrr.ir/app/report?id=${report!!.publicId}",
                                )
                            }
                            context.startActivity(Intent.createChooser(intent, "اشتراک نذری"))
                        }) {
                            Icon(Icons.Default.Share, contentDescription = "اشتراک")
                        }
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = MaterialTheme.colorScheme.background),
            )
        },
    ) { padding ->
        when {
            loading -> Box(modifier = Modifier.fillMaxSize().padding(padding), contentAlignment = Alignment.Center) {
                Text("در حال دریافت…", color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
            error != null -> Box(modifier = Modifier.fillMaxSize().padding(padding)) {
                EmptyBox("این نذری در دسترس نیست", error ?: "", "🔎")
            }
            report != null -> {
                val item = report!!
                Column(
                    modifier = Modifier
                        .padding(padding)
                        .fillMaxSize()
                        .verticalScroll(rememberScrollState()),
                ) {
                    Box(modifier = Modifier.fillMaxWidth().height(230.dp)) {
                        if (item.imageUrls.isNotEmpty()) {
                            RemoteImage(
                                url = item.imageUrls.first(),
                                modifier = Modifier.fillMaxSize(),
                                contentDescription = item.title,
                            )
                        } else {
                            Box(
                                modifier = Modifier
                                    .fillMaxSize()
                                    .background(MaterialTheme.colorScheme.primaryContainer),
                                contentAlignment = Alignment.Center,
                            ) {
                                Text(foodEmoji(item.foodCategory), fontSize = 64.sp)
                            }
                        }
                    }

                    Column(modifier = Modifier.padding(18.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text(item.title, style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold)
                        }
                        Spacer(Modifier.height(4.dp))
                        Text(
                            "${item.menu} · ${foodLabel(item.foodCategory)} · ${reportTypeLabel(item.reportType)}",
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                        Spacer(Modifier.height(10.dp))
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(Icons.Default.LocationOn, contentDescription = null, modifier = Modifier.size(15.dp), tint = MaterialTheme.colorScheme.primary)
                            Text(
                                "${item.province.name}، ${item.city.name} · ${item.address}",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                        Spacer(Modifier.height(10.dp))
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            InfoBanner(
                                title = "زمان",
                                text = "${jalaliDate(item.startsAt)} · ${timeOf(item.startsAt)} تا ${timeOf(item.endsAt)}",
                                background = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f),
                            )
                        }
                        Spacer(Modifier.height(12.dp))

                        if (!item.description.isNullOrBlank()) {
                            Text("توضیحات", style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            Spacer(Modifier.height(4.dp))
                            Text(item.description, style = MaterialTheme.typography.bodyMedium)
                            Spacer(Modifier.height(12.dp))
                        }

                        if (closureMessage != null) {
                            InfoBanner(title = "ثبت شد", text = closureMessage!!)
                            Spacer(Modifier.height(10.dp))
                        }

                        PrimaryButton(
                            text = "مسیریابی",
                            onClick = {
                                val uri = Uri.parse("geo:${item.latitude},${item.longitude}?q=${item.latitude},${item.longitude}(${Uri.encode(item.title)})")
                                context.startActivity(Intent(Intent.ACTION_VIEW, uri))
                            },
                        )
                        Spacer(Modifier.height(8.dp))
                        SecondaryButton(
                            text = "گزارش پایان فعالیت",
                            onClick = { closureOpen = true },
                        )
                        Spacer(Modifier.height(14.dp))
                        Text(
                            "made by Amiraligrr for everyone, everywhere",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.6f),
                            modifier = Modifier.fillMaxWidth(),
                        )
                    }
                }
            }
        }
    }

    if (closureOpen) {
        AlertDialog(
            onDismissRequest = { closureOpen = false },
            title = { Text("گزارش پایان فعالیت") },
            text = {
                Column {
                    Text(
                        "این درخواست بررسی می‌شود و تا تأیید مدیر، محل از نقشه حذف نمی‌شود.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                    Spacer(Modifier.height(10.dp))
                    OutlinedTextField(
                        value = closureReason,
                        onValueChange = { closureReason = it.take(500) },
                        placeholder = { Text("توضیح اختیاری…") },
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(14.dp),
                    )
                }
            },
            confirmButton = {
                TextButton(
                    enabled = !sending,
                    onClick = {
                        sending = true
                        scope.launch {
                            runCatching { Repo.requestClosure(publicId, closureReason.ifBlank { null }) }
                                .onSuccess {
                                    closureMessage = "درخواست پایان فعالیت در صف بررسی قرار گرفت."
                                    closureOpen = false
                                    closureReason = ""
                                }
                                .onFailure { closureMessage = it.message }
                            sending = false
                        }
                    },
                ) {
                    Text(if (sending) "در حال ارسال…" else "ثبت گزارش")
                }
            },
            dismissButton = {
                TextButton(onClick = { closureOpen = false }) { Text("انصراف") }
            },
            shape = RoundedCornerShape(24.dp),
            containerColor = MaterialTheme.colorScheme.surface,
        )
    }
}
