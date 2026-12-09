package ir.nazriyab.app.ui

import android.annotation.SuppressLint
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale
import java.util.TimeZone

private val inputFormat = SimpleDateFormat("yyyy-MM-dd HH:mm:ss", Locale.US).apply {
    timeZone = TimeZone.getTimeZone("Asia/Tehran")
}

private val timeFormat = SimpleDateFormat("HH:mm", Locale.US).apply {
    timeZone = TimeZone.getTimeZone("Asia/Tehran")
}

private val submitFormat = SimpleDateFormat("yyyy-MM-dd HH:mm", Locale.US).apply {
    timeZone = TimeZone.getTimeZone("Asia/Tehran")
}

private val persianMonths = arrayOf(
    "فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور",
    "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند",
)

private fun parse(value: String?): Date? {
    if (value.isNullOrBlank()) return null
    return runCatching { inputFormat.parse(value.replace("T", " ").take(19)) }.getOrNull()
}

@SuppressLint("NewApi")
fun jalaliDate(value: String?): String {
    val date = parse(value) ?: return "—"
    val calendar = android.icu.util.Calendar.getInstance(android.icu.util.ULocale("fa_IR@calendar=persian"))
    calendar.time = date
    val day = calendar.get(android.icu.util.Calendar.DAY_OF_MONTH)
    val month = calendar.get(android.icu.util.Calendar.MONTH)
    val year = calendar.get(android.icu.util.Calendar.YEAR)
    return "$day ${persianMonths.getOrElse(month) { "" }} $year"
}

fun timeOf(value: String?): String {
    val date = parse(value) ?: return "—"
    return timeFormat.format(date)
}

fun submitDateTime(date: Date): String = submitFormat.format(date)

fun defaultStart(): Date {
    val calendar = Calendar.getInstance(TimeZone.getTimeZone("Asia/Tehran"))
    calendar.add(Calendar.HOUR_OF_DAY, 1)
    return calendar.time
}

fun defaultEnd(): Date {
    val calendar = Calendar.getInstance(TimeZone.getTimeZone("Asia/Tehran"))
    calendar.add(Calendar.HOUR_OF_DAY, 4)
    return calendar.time
}

fun faNum(value: Int): String = toPersianDigits(String.format(Locale.US, "%,d", value).replace(',', '٬'))

fun toPersianDigits(value: String): String = value
    .replace("0", "۰").replace("1", "۱").replace("2", "۲").replace("3", "۳")
    .replace("4", "۴").replace("5", "۵").replace("6", "۶").replace("7", "۷")
    .replace("8", "۸").replace("9", "۹")

fun faNum(value: Double): String {
    val rounded = if (value % 1.0 == 0.0) value.toInt().toString() else String.format(Locale.US, "%.1f", value)
    return rounded.replace("0", "۰").replace("1", "۱").replace("2", "۲").replace("3", "۳")
        .replace("4", "۴").replace("5", "۵").replace("6", "۶").replace("7", "۷")
        .replace("8", "۸").replace("9", "۹").replace(".", "٫")
}

fun toman(value: Int): String = "${faNum(value)} تومان"

fun statusLabel(status: String): String = when (status) {
    "pending" -> "در انتظار بررسی"
    "approved" -> "تأییدشده"
    "rejected" -> "ردشده"
    "needs_revision" -> "نیاز به اصلاح"
    "expired" -> "پایان‌یافته"
    "verified" -> "تأییدشده"
    "failed" -> "ناموفق"
    "refunded" -> "بازگشتی"
    else -> status
}

fun foodLabel(food: String): String = when (food) {
    "hot_meal" -> "غذای گرم"
    "breakfast" -> "صبحانه"
    "dessert" -> "دسر"
    "drink" -> "نوشیدنی"
    else -> "سایر"
}

fun foodEmoji(food: String): String = when (food) {
    "hot_meal" -> "🍲"
    "breakfast" -> "🍞"
    "dessert" -> "🍮"
    "drink" -> "🫖"
    else -> "🍽️"
}

fun reportTypeLabel(type: String): String = when (type) {
    "nazri" -> "نذری"
    "mokeb" -> "موکب"
    "salavati" -> "ایستگاه صلواتی"
    else -> "سایر"
}
