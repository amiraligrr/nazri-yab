package ir.nazriyab.app.ui.intro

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
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import ir.nazriyab.app.ui.BrandBackground
import ir.nazriyab.app.ui.components.PrimaryButton
import ir.nazriyab.app.ui.theme.Vazirmatn
import kotlinx.coroutines.launch

private data class Slide(
    val eyebrow: String,
    val title: String,
    val description: String,
    val emoji: String,
    val chips: List<Pair<String, String>>,
)

private val slides = listOf(
    Slide(
        eyebrow = "نذری‌یاب",
        title = "نذری نزدیک تو،\nبا کمک مردم",
        description = "محل‌های توزیع نذری، موکب‌ها و ایستگاه‌های صلواتی اطرافت را با فاصله، نوع غذا و ساعت فعالیت ببین.",
        emoji = "🍲",
        chips = listOf("🍲 نذری" to "۱.۲ کیلومتر", "🫖 چای" to "فعال تا ۲۱:۰۰", "🍮 دسر" to "تأییدشده"),
    ),
    Slide(
        eyebrow = "مردمی و بررسی‌شده",
        title = "هر گزارش،\nیک سفره تازه",
        description = "اگر نذری‌ای می‌شناسی که روی نقشه نیست، ثبتش کن. همه گزارش‌ها قبل از انتشار توسط تیم بررسی می‌شوند.",
        emoji = "🤝",
        chips = listOf("📝 ثبت سریع" to "بررسی انسانی", "✅ تأیید تیم" to "بدون داده ساختگی", "📍 روی نقشه" to "زنده"),
    ),
    Slide(
        eyebrow = "ساده و امن",
        title = "بدون رمز،\nبدون پیامک",
        description = "ورود با رمز یا کد پیامکی نداریم. یک نشست امن روی همین دستگاه ساخته می‌شود و شماره فقط برای ارتباطات احتمالی ذخیره می‌شود.",
        emoji = "🔐",
        chips = listOf("🔐 نشست امن" to "توکن هش‌شده", "📵 بدون OTP" to "بدون رمز", "⚙️ قابل ابطال" to "از حساب من"),
    ),
)

@Composable
fun IntroScreen(onFinished: () -> Unit) {
    val pagerState = rememberPagerState(pageCount = { slides.size })
    val scope = rememberCoroutineScope()
    val current = slides[pagerState.currentPage]
    val last = pagerState.currentPage == slides.lastIndex

    BrandBackground {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(horizontal = 20.dp),
        ) {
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
                        "نذری نزدیک تو، با کمک مردم",
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
                TextButton(onClick = onFinished) {
                    Text("رد کردن", color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
            }

            Spacer(Modifier.height(14.dp))

            HorizontalPager(
                state = pagerState,
                modifier = Modifier
                    .fillMaxWidth()
                    .weight(1f),
            ) { page ->
                val slide = slides[page]
                Column(
                    modifier = Modifier.fillMaxSize(),
                    horizontalAlignment = Alignment.CenterHorizontally,
                ) {
                    Spacer(Modifier.height(8.dp))
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(300.dp)
                            .clip(RoundedCornerShape(32.dp))
                            .background(
                                Brush.linearGradient(
                                    listOf(
                                        MaterialTheme.colorScheme.primaryContainer,
                                        MaterialTheme.colorScheme.surface,
                                        MaterialTheme.colorScheme.secondaryContainer.copy(alpha = 0.4f),
                                    ),
                                ),
                            ),
                    ) {
                        Text(
                            text = slide.emoji,
                            fontSize = 84.sp,
                            modifier = Modifier.align(Alignment.Center),
                        )
                        Row(
                            modifier = Modifier
                                .align(Alignment.BottomCenter)
                                .padding(14.dp),
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                        ) {
                            slide.chips.take(2).forEach { (chip, sub) ->
                                Column(
                                    modifier = Modifier
                                        .weight(1f)
                                        .background(MaterialTheme.colorScheme.surface.copy(alpha = 0.92f), RoundedCornerShape(14.dp))
                                        .padding(8.dp),
                                ) {
                                    Text(chip, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurface)
                                    Text(sub, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant, fontSize = 8.sp)
                                }
                            }
                        }
                    }

                    Spacer(Modifier.height(20.dp))
                    Text(
                        text = slide.eyebrow,
                        style = MaterialTheme.typography.labelMedium,
                        color = MaterialTheme.colorScheme.primary,
                        fontWeight = FontWeight.Bold,
                    )
                    Spacer(Modifier.height(8.dp))
                    Text(
                        text = slide.title,
                        style = MaterialTheme.typography.headlineMedium,
                        fontWeight = FontWeight.Bold,
                        textAlign = TextAlign.Center,
                        lineHeight = 40.sp,
                    )
                    Spacer(Modifier.height(10.dp))
                    Text(
                        text = slide.description,
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        textAlign = TextAlign.Center,
                        modifier = Modifier.padding(horizontal = 8.dp),
                    )
                }
            }

            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(vertical = 12.dp),
                horizontalArrangement = Arrangement.Center,
            ) {
                slides.indices.forEach { index ->
                    Box(
                        modifier = Modifier
                            .padding(horizontal = 3.dp)
                            .size(if (index == pagerState.currentPage) 22.dp else 7.dp, 7.dp)
                            .clip(RoundedCornerShape(50))
                            .background(
                                if (index == pagerState.currentPage) MaterialTheme.colorScheme.primary
                                else MaterialTheme.colorScheme.outline,
                            ),
                    )
                }
            }

            if (pagerState.currentPage > 0) {
                TextButton(
                    onClick = {
                        scope.launch { pagerState.animateScrollToPage(pagerState.currentPage - 1) }
                    },
                ) {
                    Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = null, modifier = Modifier.size(16.dp))
                    Text(" قبلی", color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
            }

            PrimaryButton(
                text = if (last) "شروع ثبت‌نام" else "بعدی",
                onClick = {
                    if (last) onFinished()
                    else scope.launch { pagerState.animateScrollToPage(pagerState.currentPage + 1) }
                },
                modifier = Modifier.padding(bottom = 10.dp),
            )
            Text(
                "made by Amiraligrr · founder@yourlifeos.ir",
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.7f),
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(bottom = 12.dp),
                textAlign = TextAlign.Center,
            )
        }
    }
}
