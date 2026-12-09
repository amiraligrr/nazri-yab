package ir.nazriyab.app.ui.submit

import android.app.DatePickerDialog
import android.app.TimePickerDialog
import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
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
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.MyLocation
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.RadioButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import ir.nazriyab.app.data.ApiException
import ir.nazriyab.app.data.City
import ir.nazriyab.app.data.CreateReportRequest
import ir.nazriyab.app.data.Province
import ir.nazriyab.app.data.Repo
import ir.nazriyab.app.ui.components.AppField
import ir.nazriyab.app.ui.components.InfoBanner
import ir.nazriyab.app.ui.components.PickerField
import ir.nazriyab.app.ui.components.PrimaryButton
import ir.nazriyab.app.ui.components.SecondaryButton
import ir.nazriyab.app.ui.components.SelectionDialog
import ir.nazriyab.app.ui.defaultEnd
import ir.nazriyab.app.ui.defaultStart
import ir.nazriyab.app.ui.jalaliDate
import ir.nazriyab.app.ui.submitDateTime
import ir.nazriyab.app.ui.timeOf
import kotlinx.coroutines.launch
import org.osmdroid.events.MapEventsReceiver
import org.osmdroid.util.GeoPoint
import org.osmdroid.views.MapView
import org.osmdroid.views.overlay.MapEventsOverlay
import org.osmdroid.views.overlay.Marker
import java.io.File
import java.util.Calendar
import java.util.Date

private val typeOptions = listOf("nazri" to "نذری", "mokeb" to "موکب", "salavati" to "ایستگاه صلواتی", "other" to "سایر")
private val ownershipOptions = listOf("own" to "متعلق به خودم", "not_own" to "متعلق به من نیست", "unsure" to "مطمئن نیستم")
private val foodOptions = listOf("hot_meal" to "غذای گرم", "breakfast" to "صبحانه", "dessert" to "دسر", "drink" to "نوشیدنی", "other" to "سایر")

@Composable
fun SubmitScreen(onDone: () -> Unit) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var step by remember { mutableStateOf(0) }
    val steps = listOf("نوع محل", "موقعیت", "زمان و ارسال")

    var type by remember { mutableStateOf("nazri") }
    var ownership by remember { mutableStateOf("not_own") }
    var title by remember { mutableStateOf("") }
    var menu by remember { mutableStateOf("") }
    var food by remember { mutableStateOf("hot_meal") }
    var description by remember { mutableStateOf("") }

    var provinces by remember { mutableStateOf<List<Province>>(emptyList()) }
    var cities by remember { mutableStateOf<List<City>>(emptyList()) }
    var province by remember { mutableStateOf<Province?>(null) }
    var city by remember { mutableStateOf<City?>(null) }
    var provinceDialog by remember { mutableStateOf(false) }
    var cityDialog by remember { mutableStateOf(false) }

    var address by remember { mutableStateOf("") }
    var latitude by remember { mutableStateOf<Double?>(null) }
    var longitude by remember { mutableStateOf<Double?>(null) }

    var startsAt by remember { mutableStateOf(defaultStart()) }
    var endsAt by remember { mutableStateOf(defaultEnd()) }
    var imageUri by remember { mutableStateOf<Uri?>(null) }

    var errors by remember { mutableStateOf<Map<String, String>>(emptyMap()) }
    var generalError by remember { mutableStateOf<String?>(null) }
    var loading by remember { mutableStateOf(false) }
    var success by remember { mutableStateOf(false) }

    LaunchedEffect(Unit) {
        runCatching { Repo.provinces() }.onSuccess { provinces = it }
    }
    LaunchedEffect(province?.id) {
        province?.id?.let { id ->
            runCatching { Repo.cities(id) }.onSuccess {
                cities = it
                city = null
            }
        }
    }

    val mapView = remember {
        MapView(context).apply {
            setMultiTouchControls(true)
            controller.setZoom(12.0)
            controller.setCenter(GeoPoint(35.6892, 51.3890))
            overlays.add(
                MapEventsOverlay(object : MapEventsReceiver {
                    override fun singleTapConfirmedHelper(p: GeoPoint): Boolean {
                        latitude = p.latitude
                        longitude = p.longitude
                        return true
                    }

                    override fun longPressHelper(p: GeoPoint): Boolean = false
                }),
            )
        }
    }

    LaunchedEffect(latitude, longitude, city) {
        if (city?.latitude != null && city?.longitude != null) {
            mapView.controller.animateTo(GeoPoint(city!!.latitude!!, city!!.longitude!!))
        }
        mapView.overlays.removeAll { it is Marker }
        val lat = latitude
        val lng = longitude
        if (lat != null && lng != null) {
            mapView.overlays.add(
                Marker(mapView).apply {
                    position = GeoPoint(lat, lng)
                    setAnchor(Marker.ANCHOR_CENTER, Marker.ANCHOR_BOTTOM)
                },
            )
        }
        mapView.invalidate()
    }

    val imagePicker = rememberLauncherForActivityResult(ActivityResultContracts.GetContent()) { uri ->
        imageUri = uri
    }

    fun validate(current: Int): Boolean {
        val next = mutableMapOf<String, String>()
        if (current == 0) {
            if (title.trim().length < 3) next["title"] = "عنوان حداقل ۳ کاراکتر است."
            if (menu.trim().length < 2) next["menu"] = "نوع غذا را وارد کنید."
        }
        if (current == 1) {
            if (province == null) next["province_id"] = "استان را انتخاب کنید."
            if (city == null) next["city_id"] = "شهر را انتخاب کنید."
            if (address.trim().length < 5) next["address"] = "آدرس را کامل‌تر وارد کنید."
            if (latitude == null || longitude == null) next["location"] = "نقطه را روی نقشه انتخاب کنید."
        }
        if (current == 2) {
            if (!endsAt.after(startsAt)) next["ends_at"] = "پایان باید بعد از شروع باشد."
            if (endsAt.before(Date())) next["ends_at"] = "زمان پایان گذشته است."
            if (endsAt.time - startsAt.time > 14L * 24 * 3600 * 1000) next["ends_at"] = "حداکثر مدت ۱۴ روز است."
        }
        errors = next
        return next.isEmpty()
    }

    fun pickDate(current: Date, onPicked: (Date) -> Unit) {
        val calendar = Calendar.getInstance().apply { time = current }
        DatePickerDialog(
            context,
            { _, year, month, day ->
                val updated = Calendar.getInstance().apply {
                    time = current
                    set(Calendar.YEAR, year)
                    set(Calendar.MONTH, month)
                    set(Calendar.DAY_OF_MONTH, day)
                }
                onPicked(updated.time)
            },
            calendar.get(Calendar.YEAR),
            calendar.get(Calendar.MONTH),
            calendar.get(Calendar.DAY_OF_MONTH),
        ).show()
    }

    fun pickTime(current: Date, onPicked: (Date) -> Unit) {
        val calendar = Calendar.getInstance().apply { time = current }
        TimePickerDialog(
            context,
            { _, hour, minute ->
                val updated = Calendar.getInstance().apply {
                    time = current
                    set(Calendar.HOUR_OF_DAY, hour)
                    set(Calendar.MINUTE, minute)
                }
                onPicked(updated.time)
            },
            calendar.get(Calendar.HOUR_OF_DAY),
            calendar.get(Calendar.MINUTE),
            true,
        ).show()
    }

    fun submit() {
        if (!validate(2)) return
        loading = true
        generalError = null
        scope.launch {
            try {
                val report = Repo.createReport(
                    CreateReportRequest(
                        reportType = type,
                        ownership = ownership,
                        title = title.trim(),
                        menu = menu.trim(),
                        foodCategory = food,
                        description = description.trim().ifBlank { null },
                        provinceId = province!!.id,
                        cityId = city!!.id,
                        address = address.trim(),
                        latitude = latitude!!,
                        longitude = longitude!!,
                        startsAt = submitDateTime(startsAt),
                        endsAt = submitDateTime(endsAt),
                    ),
                )
                imageUri?.let { uri ->
                    runCatching {
                        val file = File(context.cacheDir, "report-${System.currentTimeMillis()}.jpg")
                        context.contentResolver.openInputStream(uri)?.use { input ->
                            file.outputStream().use { output -> input.copyTo(output) }
                        }
                        Repo.uploadImage(report.publicId, file)
                    }
                }
                loading = false
                success = true
            } catch (exception: Exception) {
                loading = false
                if (exception is ApiException) {
                    errors = exception.fields.orEmpty()
                    generalError = exception.message
                    if (exception.fields?.keys?.any { it in listOf("title", "menu") } == true) step = 0
                    if (exception.fields?.keys?.any { it in listOf("province_id", "city_id", "address", "latitude", "longitude") } == true) step = 1
                } else {
                    generalError = exception.message
                }
            }
        }
    }

    Column(modifier = Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp)) {
        Text("ثبت نذری جدید", style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold)
        Text(
            "اطلاعات را مرحله‌به‌مرحله وارد کن؛ همه گزارش‌ها بررسی می‌شوند.",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        Spacer(Modifier.height(12.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            steps.indices.forEach { index ->
                Column(modifier = Modifier.weight(1f)) {
                    LinearProgressIndicator(
                        progress = { if (index <= step) 1f else 0f },
                        modifier = Modifier.fillMaxWidth().height(5.dp).clip(RoundedCornerShape(50)),
                    )
                    Text(steps[index], style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
            }
        }
        Spacer(Modifier.height(14.dp))

        Column(
            modifier = Modifier
                .fillMaxWidth()
                .background(MaterialTheme.colorScheme.surface, RoundedCornerShape(24.dp))
                .padding(16.dp),
        ) {
            if (step == 0) {
                Text("چه نوع محلی است؟", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                Spacer(Modifier.height(8.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth()) {
                    typeOptions.forEach { (value, label) ->
                        FilterChip(
                            selected = type == value,
                            onClick = { type = value },
                            label = { Text(label, style = MaterialTheme.typography.labelSmall) },
                            modifier = Modifier.weight(1f),
                        )
                    }
                }
                Spacer(Modifier.height(12.dp))
                Text("وضعیت مالکیت", style = MaterialTheme.typography.labelMedium)
                ownershipOptions.forEach { (value, label) ->
                    Row(
                        modifier = Modifier.fillMaxWidth().clickable { ownership = value },
                        verticalAlignment = androidx.compose.ui.Alignment.CenterVertically,
                    ) {
                        RadioButton(selected = ownership == value, onClick = { ownership = value })
                        Text(label, style = MaterialTheme.typography.bodySmall)
                    }
                }
                Spacer(Modifier.height(8.dp))
                AppField("عنوان محل", title, { title = it }, error = errors["title"], required = true, placeholder = "مثلاً نذری حضرت ابوالفضل")
                Spacer(Modifier.height(10.dp))
                AppField("نوع غذا یا پذیرایی", menu, { menu = it }, error = errors["menu"], required = true, placeholder = "مثلاً عدس‌پلو")
                Spacer(Modifier.height(10.dp))
                Text("دسته غذا", style = MaterialTheme.typography.labelMedium)
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth()) {
                    foodOptions.take(3).forEach { (value, label) ->
                        FilterChip(
                            selected = food == value,
                            onClick = { food = value },
                            label = { Text(label, style = MaterialTheme.typography.labelSmall) },
                            modifier = Modifier.weight(1f),
                        )
                    }
                }
                Spacer(Modifier.height(4.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth()) {
                    foodOptions.drop(3).forEach { (value, label) ->
                        FilterChip(
                            selected = food == value,
                            onClick = { food = value },
                            label = { Text(label, style = MaterialTheme.typography.labelSmall) },
                            modifier = Modifier.weight(1f),
                        )
                    }
                }
                Spacer(Modifier.height(10.dp))
                AppField("توضیحات (اختیاری)", description, { description = it.take(1000) }, singleLine = false, maxLines = 3)
            }

            if (step == 1) {
                Text("کجاست؟", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                Spacer(Modifier.height(10.dp))
                PickerField("استان", province?.name, "انتخاب استان", { provinceDialog = true }, errors["province_id"], true)
                Spacer(Modifier.height(8.dp))
                PickerField("شهر", city?.name, "انتخاب شهر", { if (province != null) cityDialog = true }, errors["city_id"], true)
                Spacer(Modifier.height(8.dp))
                AppField("آدرس", address, { address = it }, error = errors["address"], required = true, placeholder = "خیابان، کوچه، نشانه")
                Spacer(Modifier.height(8.dp))
                Row(verticalAlignment = androidx.compose.ui.Alignment.CenterVertically) {
                    Text("نقطه روی نقشه", style = MaterialTheme.typography.labelMedium, modifier = Modifier.weight(1f))
                    TextButton(onClick = {
                        val location = mapView.mapCenter as GeoPoint
                        latitude = location.latitude
                        longitude = location.longitude
                    }) {
                        Icon(Icons.Default.MyLocation, contentDescription = null, modifier = Modifier.size(14.dp))
                        Text("استفاده از مرکز نقشه")
                    }
                }
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(230.dp)
                        .clip(RoundedCornerShape(18.dp)),
                ) {
                    AndroidView(factory = { mapView }, modifier = Modifier.fillMaxSize())
                    Box(
                        modifier = Modifier
                            .align(androidx.compose.ui.Alignment.BottomCenter)
                            .padding(8.dp)
                            .background(MaterialTheme.colorScheme.surface.copy(alpha = 0.9f), RoundedCornerShape(10.dp))
                            .padding(horizontal = 8.dp, vertical = 4.dp),
                    ) {
                        Text(
                            if (latitude != null) "نقطه انتخاب شد" else "روی نقشه بزن یا برای انتخاب مرکز، دکمه بالا را بزن",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                }
                if (errors["location"] != null) Text(errors["location"]!!, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.error)
            }

            if (step == 2) {
                Text("چه زمانی فعال است؟", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                Spacer(Modifier.height(10.dp))
                Column(
                    modifier = Modifier.fillMaxWidth().background(MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.4f), RoundedCornerShape(16.dp)).padding(12.dp),
                ) {
                    Text("شروع فعالیت", style = MaterialTheme.typography.labelMedium)
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        TextButton(onClick = { pickDate(startsAt) { startsAt = it } }, modifier = Modifier.weight(1f)) {
                            Text(jalaliDate(submitDateTime(startsAt)))
                        }
                        TextButton(onClick = { pickTime(startsAt) { startsAt = it } }, modifier = Modifier.weight(1f)) {
                            Text(timeOf(submitDateTime(startsAt)))
                        }
                    }
                    Spacer(Modifier.height(8.dp))
                    Text("پایان فعالیت", style = MaterialTheme.typography.labelMedium)
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        TextButton(onClick = { pickDate(endsAt) { endsAt = it } }, modifier = Modifier.weight(1f)) {
                            Text(jalaliDate(submitDateTime(endsAt)))
                        }
                        TextButton(onClick = { pickTime(endsAt) { endsAt = it } }, modifier = Modifier.weight(1f)) {
                            Text(timeOf(submitDateTime(endsAt)))
                        }
                    }
                    if (errors["ends_at"] != null) Text(errors["ends_at"]!!, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.error)
                }
                Spacer(Modifier.height(10.dp))
                TextButton(onClick = { imagePicker.launch("image/*") }) {
                    Text(if (imageUri == null) "افزودن تصویر (اختیاری)" else "تصویر انتخاب شد ✓")
                }
                Spacer(Modifier.height(6.dp))
                InfoBanner(
                    title = "یادآوری",
                    text = "گزارش فقط پس از بررسی تیم روی نقشه نمایش داده می‌شود. اطلاعات نادرست باعث رد گزارش می‌شود.",
                )
            }

            if (generalError != null) {
                Spacer(Modifier.height(10.dp))
                Text(generalError!!, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.error)
            }

            Spacer(Modifier.height(16.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                if (step > 0) {
                    SecondaryButton("قبلی", { step-- }, Modifier.weight(1f))
                }
                PrimaryButton(
                    text = if (step == 2) "ارسال برای بررسی" else "بعدی",
                    onClick = {
                        if (step == 2) submit()
                        else if (validate(step)) step++
                    },
                    modifier = Modifier.weight(if (step == 0) 1f else 1.4f),
                    loading = loading,
                )
            }
        }
        Spacer(Modifier.height(24.dp))
    }

    if (provinceDialog) {
        SelectionDialog("انتخاب استان", provinces, { it.name }, { province = it; city = null }, { provinceDialog = false })
    }
    if (cityDialog) {
        SelectionDialog("انتخاب شهر", cities, { it.name }, { city = it }, { cityDialog = false })
    }
    if (success) {
        AlertDialog(
            onDismissRequest = { success = false; onDone() },
            title = { Text("ثبت شد") },
            text = { Text("گزارش تو در صف بررسی قرار گرفت. وضعیت را از حساب کاربری پیگیری کن.") },
            confirmButton = { TextButton(onClick = { success = false; onDone() }) { Text("باشه") } },
            containerColor = MaterialTheme.colorScheme.surface,
            shape = RoundedCornerShape(24.dp),
        )
    }
}
