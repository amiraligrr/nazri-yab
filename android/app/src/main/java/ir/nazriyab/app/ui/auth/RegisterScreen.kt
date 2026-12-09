package ir.nazriyab.app.ui.auth

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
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
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Person
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CheckboxDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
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
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import ir.nazriyab.app.BuildConfig
import ir.nazriyab.app.data.ApiException
import ir.nazriyab.app.data.City
import ir.nazriyab.app.data.Province
import ir.nazriyab.app.data.RegisterRequest
import ir.nazriyab.app.data.Repo
import ir.nazriyab.app.data.SessionStore
import ir.nazriyab.app.ui.BrandBackground
import ir.nazriyab.app.ui.components.AppField
import ir.nazriyab.app.ui.components.InfoBanner
import ir.nazriyab.app.ui.components.PickerField
import ir.nazriyab.app.ui.components.PrimaryButton
import ir.nazriyab.app.ui.components.SecondaryButton
import ir.nazriyab.app.ui.components.SelectionDialog
import ir.nazriyab.app.ui.theme.Vazirmatn
import kotlinx.coroutines.launch

private val stepTitles = listOf("شهر تو", "مشخصات", "شماره موبایل", "تأیید نهایی")

@Composable
fun RegisterScreen(onRegistered: () -> Unit, onShowIntro: () -> Unit) {
    val scope = rememberCoroutineScope()
    val uriHandler = LocalUriHandler.current

    var step by remember { mutableStateOf(0) }
    var provinces by remember { mutableStateOf<List<Province>>(emptyList()) }
    var cities by remember { mutableStateOf<List<City>>(emptyList()) }
    var province by remember { mutableStateOf<Province?>(null) }
    var city by remember { mutableStateOf<City?>(null) }
    var provinceDialog by remember { mutableStateOf(false) }
    var cityDialog by remember { mutableStateOf(false) }

    var firstName by remember { mutableStateOf("") }
    var lastName by remember { mutableStateOf("") }
    var age by remember { mutableStateOf("") }
    var phone by remember { mutableStateOf("") }
    var terms by remember { mutableStateOf(false) }
    var privacy by remember { mutableStateOf(false) }
    var errors by remember { mutableStateOf<Map<String, String>>(emptyMap()) }
    var generalError by remember { mutableStateOf<String?>(null) }
    var loading by remember { mutableStateOf(false) }

    LaunchedEffect(Unit) {
        runCatching { Repo.provinces() }.onSuccess { provinces = it }
    }

    LaunchedEffect(province?.id) {
        val id = province?.id ?: return@LaunchedEffect
        runCatching { Repo.cities(id) }.onSuccess {
            cities = it
            city = null
        }
    }

    fun validate(current: Int): Boolean {
        val next = mutableMapOf<String, String>()
        if (current == 0) {
            if (province == null) next["province_id"] = "استان را انتخاب کنید."
            if (city == null) next["city_id"] = "شهر را انتخاب کنید."
        }
        if (current == 1) {
            if (firstName.trim().length < 2) next["first_name"] = "نام را کامل وارد کنید."
            if (lastName.trim().length < 2) next["last_name"] = "نام خانوادگی را کامل وارد کنید."
            val value = age.toIntOrNull()
            if (value == null || value !in 10..100) next["age"] = "سن باید بین ۱۰ تا ۱۰۰ باشد."
        }
        if (current == 2) {
            val normalized = phone.replace("[^0-9]".toRegex(), "").replace(Regex("^(0098|98)"), "0")
            if (!Regex("^09[0-9]{9}$").matches(normalized)) next["phone"] = "شماره موبایل معتبر نیست."
        }
        if (current == 3) {
            if (!terms) next["terms"] = "پذیرش قوانین الزامی است."
            if (!privacy) next["privacy"] = "پذیرش حریم خصوصی الزامی است."
        }
        errors = next
        return next.isEmpty()
    }

    fun submit() {
        if (!validate(3)) return
        loading = true
        generalError = null
        scope.launch {
            try {
                val response = Repo.register(
                    RegisterRequest(
                        firstName = firstName.trim(),
                        lastName = lastName.trim(),
                        age = age.toInt(),
                        phone = phone,
                        provinceId = province!!.id,
                        cityId = city!!.id,
                        termsAccepted = terms,
                        privacyAccepted = privacy,
                        deviceLabel = Repo.deviceLabel(),
                        appVersion = BuildConfig.VERSION_NAME,
                    ),
                )
                SessionStore.saveToken(response.token)
                loading = false
                onRegistered()
            } catch (exception: Exception) {
                loading = false
                if (exception is ApiException) {
                    errors = exception.fields.orEmpty()
                    generalError = exception.message
                    when {
                        exception.fields?.containsKey("phone") == true -> step = 2
                        exception.fields?.containsKey("first_name") == true ||
                            exception.fields?.containsKey("last_name") == true ||
                            exception.fields?.containsKey("age") == true -> step = 1
                        exception.fields?.containsKey("city_id") == true -> step = 0
                    }
                } else {
                    generalError = exception.message ?: "ثبت‌نام انجام نشد."
                }
            }
        }
    }

    BrandBackground {
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .padding(horizontal = 20.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            item {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(top = 8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    Column {
                        Text(
                            "نذری‌یاب",
                            style = MaterialTheme.typography.titleLarge,
                            fontWeight = FontWeight.Bold,
                            color = MaterialTheme.colorScheme.primary,
                        )
                        Text(
                            "ثبت‌نام سریع · بدون رمز و پیامک",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                    TextButton(onClick = onShowIntro) {
                        Text("معرفی", color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                }
            }

            item {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(MaterialTheme.colorScheme.surface, RoundedCornerShape(24.dp))
                        .padding(18.dp),
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text(
                            stepTitles[step],
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold,
                        )
                        Text(
                            "${step + 1} از ${stepTitles.size}",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                    Spacer(Modifier.height(10.dp))
                    LinearProgressIndicator(
                        progress = { (step + 1) / stepTitles.size.toFloat() },
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(6.dp)
                            .clip(RoundedCornerShape(50)),
                    )
                    Spacer(Modifier.height(18.dp))

                    when (step) {
                        0 -> {
                            Icon(
                                Icons.Default.LocationOn,
                                contentDescription = null,
                                tint = MaterialTheme.colorScheme.primary,
                                modifier = Modifier
                                    .size(42.dp)
                                    .background(MaterialTheme.colorScheme.primaryContainer, RoundedCornerShape(14.dp))
                                    .padding(9.dp),
                            )
                            Spacer(Modifier.height(10.dp))
                            Text("کجا زندگی می‌کنی؟", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                            Spacer(Modifier.height(4.dp))
                            Text(
                                "شهر انتخابی مبنای جستجوی توست؛ حتی بدون GPS. بعداً قابل تغییر است.",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                            Spacer(Modifier.height(16.dp))
                            PickerField(
                                label = "استان",
                                value = province?.name,
                                placeholder = "انتخاب استان",
                                onClick = { provinceDialog = true },
                                error = errors["province_id"],
                                required = true,
                            )
                            Spacer(Modifier.height(12.dp))
                            PickerField(
                                label = "شهر",
                                value = city?.name,
                                placeholder = if (province == null) "اول استان را انتخاب کن" else "انتخاب شهر",
                                onClick = { if (province != null) cityDialog = true },
                                error = errors["city_id"],
                                required = true,
                            )
                        }
                        1 -> {
                            Icon(
                                Icons.Default.Person,
                                contentDescription = null,
                                tint = MaterialTheme.colorScheme.primary,
                                modifier = Modifier
                                    .size(42.dp)
                                    .background(MaterialTheme.colorScheme.primaryContainer, RoundedCornerShape(14.dp))
                                    .padding(9.dp),
                            )
                            Spacer(Modifier.height(10.dp))
                            Text("یه آشنایی کوتاه", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                            Spacer(Modifier.height(4.dp))
                            Text(
                                "این اطلاعات فقط در پروفایل تو دیده می‌شود و برای ارتباطات احتمالی استفاده می‌شود.",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                            Spacer(Modifier.height(16.dp))
                            AppField(
                                label = "نام",
                                value = firstName,
                                onValueChange = { firstName = it },
                                error = errors["first_name"],
                                required = true,
                                placeholder = "مثلاً امیرعلی",
                            )
                            Spacer(Modifier.height(12.dp))
                            AppField(
                                label = "نام خانوادگی",
                                value = lastName,
                                onValueChange = { lastName = it },
                                error = errors["last_name"],
                                required = true,
                                placeholder = "مثلاً رستمی",
                            )
                            Spacer(Modifier.height(12.dp))
                            AppField(
                                label = "سن",
                                value = age,
                                onValueChange = { age = it.filter(Char::isDigit).take(3) },
                                error = errors["age"],
                                hint = "بین ۱۰ تا ۱۰۰ سال",
                                keyboardType = KeyboardType.Number,
                                required = true,
                                placeholder = "۲۵",
                            )
                        }
                        2 -> {
                            Icon(
                                Icons.Default.Lock,
                                contentDescription = null,
                                tint = MaterialTheme.colorScheme.primary,
                                modifier = Modifier
                                    .size(42.dp)
                                    .background(MaterialTheme.colorScheme.primaryContainer, RoundedCornerShape(14.dp))
                                    .padding(9.dp),
                            )
                            Spacer(Modifier.height(10.dp))
                            Text("شماره موبایل", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                            Spacer(Modifier.height(4.dp))
                            Text(
                                "شماره فقط از نظر قالب بررسی می‌شود. تأیید پیامکی فعال نیست؛ بنابراین «تأییدشده» نمایش داده نمی‌شود.",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                            Spacer(Modifier.height(16.dp))
                            AppField(
                                label = "شماره موبایل",
                                value = phone,
                                onValueChange = { phone = it },
                                error = errors["phone"],
                                hint = "برای ارتباطات احتمالی؛ عمومی نمایش داده نمی‌شود.",
                                keyboardType = KeyboardType.Phone,
                                required = true,
                                placeholder = "09123456789",
                            )
                            Spacer(Modifier.height(14.dp))
                            InfoBanner(
                                title = "یک نکته مهم",
                                text = "اگر نشست این دستگاه از بین برود، بازیابی خودکار حساب ممکن نیست. برای پیگیری با پشتیبانی تماس بگیر.",
                                tone = MaterialTheme.colorScheme.secondary,
                                background = MaterialTheme.colorScheme.secondaryContainer.copy(alpha = 0.45f),
                            )
                        }
                        else -> {
                            Icon(
                                Icons.Default.Check,
                                contentDescription = null,
                                tint = MaterialTheme.colorScheme.primary,
                                modifier = Modifier
                                    .size(42.dp)
                                    .background(MaterialTheme.colorScheme.primaryContainer, RoundedCornerShape(14.dp))
                                    .padding(9.dp),
                            )
                            Spacer(Modifier.height(10.dp))
                            Text("تأیید نهایی", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                            Spacer(Modifier.height(4.dp))
                            Text(
                                "اطلاعات را بررسی کن و قوانین را بپذیر.",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                            Spacer(Modifier.height(14.dp))
                            Column(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .background(MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f), RoundedCornerShape(16.dp))
                                    .padding(14.dp),
                                verticalArrangement = Arrangement.spacedBy(8.dp),
                            ) {
                                SummaryRow("شهر", "${province?.name ?: "—"}، ${city?.name ?: "—"}")
                                SummaryRow("نام", "$firstName $lastName")
                                SummaryRow("سن", age)
                                SummaryRow("موبایل", phone)
                            }
                            Spacer(Modifier.height(12.dp))
                            CheckRow(
                                checked = terms,
                                text = "قوانین و شرایط استفاده را خوانده‌ام و می‌پذیرم.",
                                error = errors["terms"],
                                onCheckedChange = { terms = it },
                                onLink = { uriHandler.openUri("${BuildConfig.WEBSITE_URL}/terms") },
                            )
                            Spacer(Modifier.height(8.dp))
                            CheckRow(
                                checked = privacy,
                                text = "سیاست حریم خصوصی را می‌پذیرم.",
                                error = errors["privacy"],
                                onCheckedChange = { privacy = it },
                                onLink = { uriHandler.openUri("${BuildConfig.WEBSITE_URL}/privacy") },
                            )
                        }
                    }

                    if (generalError != null) {
                        Spacer(Modifier.height(12.dp))
                        Text(
                            generalError!!,
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.error,
                        )
                    }

                    Spacer(Modifier.height(18.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        if (step > 0) {
                            SecondaryButton(
                                text = "قبلی",
                                onClick = { step-- },
                                modifier = Modifier.weight(1f),
                            )
                        }
                        PrimaryButton(
                            text = if (step == 3) "ساخت پروفایل" else "بعدی",
                            onClick = {
                                if (step == 3) submit()
                                else if (validate(step)) step++
                            },
                            modifier = Modifier.weight(if (step == 0) 1f else 1.3f),
                            loading = loading,
                        )
                    }
                }
            }

            item {
                Text(
                    "با ساخت پروفایل، مسئولیت صحت گزارش‌هایت را می‌پذیری. هیچ رمزی ذخیره نمی‌شود.",
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    textAlign = TextAlign.Center,
                    modifier = Modifier.fillMaxWidth(),
                )
                Spacer(Modifier.height(10.dp))
                Text(
                    "made by Amiraligrr for everyone, everywhere · founder@yourlifeos.ir",
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.65f),
                    textAlign = TextAlign.Center,
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(bottom = 18.dp),
                )
            }
        }
    }

    if (provinceDialog) {
        SelectionDialog(
            title = "انتخاب استان",
            items = provinces,
            label = { it.name },
            onSelect = { selected ->
                province = selected
                city = null
            },
            onDismiss = { provinceDialog = false },
        )
    }

    if (cityDialog) {
        SelectionDialog(
            title = "انتخاب شهر",
            items = cities,
            label = { it.name },
            onSelect = { city = it },
            onDismiss = { cityDialog = false },
        )
    }
}

@Composable
private fun SummaryRow(label: String, value: String) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
    ) {
        Text(label, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        Text(value, style = MaterialTheme.typography.bodySmall, fontWeight = FontWeight.Medium)
    }
}

@Composable
private fun CheckRow(
    checked: Boolean,
    text: String,
    error: String?,
    onCheckedChange: (Boolean) -> Unit,
    onLink: () -> Unit,
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .background(MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.35f), RoundedCornerShape(14.dp))
            .clickable { onCheckedChange(!checked) }
            .padding(10.dp),
        verticalAlignment = Alignment.Top,
    ) {
        Checkbox(
            checked = checked,
            onCheckedChange = onCheckedChange,
            colors = CheckboxDefaults.colors(checkedColor = MaterialTheme.colorScheme.primary),
            modifier = Modifier.size(24.dp),
        )
        Column(modifier = Modifier.weight(1f).padding(start = 4.dp)) {
            Text(text, style = MaterialTheme.typography.bodySmall)
            TextButton(onClick = onLink) {
                Text("مشاهده متن کامل", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary)
            }
            if (error != null) {
                Text(error, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.error)
            }
        }
    }
}
