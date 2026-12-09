package ir.nazriyab.app.data

import android.os.Build
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.net.URLEncoder
import java.util.UUID

object Repo {
    private suspend fun <T> io(block: () -> T): T = withContext(Dispatchers.IO) { block() }

    private fun token(): String? = SessionStore.token

    suspend fun provinces(): List<Province> = io { ApiClient.get<List<Province>>("/provinces").orEmpty() }

    suspend fun cities(provinceId: Int): List<City> =
        io { ApiClient.get<List<City>>("/cities?province_id=$provinceId").orEmpty() }

    suspend fun register(request: RegisterRequest): RegisterResponse =
        io { ApiClient.post<RegisterResponse>("/auth/register", request) ?: error("پاسخ خالی از سرور") }

    suspend fun me(): MeResponse = io { ApiClient.get<MeResponse>("/users/me", token()) ?: error("دریافت پروفایل ناموفق بود") }

    suspend fun reports(
        query: String = "",
        food: String = "",
        page: Int = 1,
        lat: Double? = null,
        lng: Double? = null,
        radiusKm: Int = 20,
    ): List<ReportSummary> = io {
        val params = buildList {
            if (query.isNotBlank()) add("q=${URLEncoder.encode(query, "UTF-8")}")
            if (food.isNotBlank()) add("food_category=$food")
            if (lat != null && lng != null) {
                add("lat=$lat")
                add("lng=$lng")
                add("radius_km=$radiusKm")
            }
            add("page=$page")
            add("per_page=30")
        }.joinToString("&")
        ApiClient.get<List<ReportSummary>>("/reports?$params").orEmpty()
    }

    suspend fun mapReports(lat: Double, lng: Double, radiusKm: Int = 30): List<ReportSummary> = io {
        ApiClient.get<List<ReportSummary>>("/map/reports?lat=$lat&lng=$lng&radius_km=$radiusKm&per_page=300").orEmpty()
    }

    suspend fun report(publicId: String): ReportDetail =
        io { ApiClient.get<ReportDetail>("/reports/$publicId") ?: error("گزارش پیدا نشد") }

    suspend fun myReport(publicId: String): ReportDetail =
        io { ApiClient.get<ReportDetail>("/users/me/reports/$publicId", token()) ?: error("گزارش پیدا نشد") }

    suspend fun createReport(request: CreateReportRequest): ReportDetail = io {
        ApiClient.post<ReportDetail>("/reports", request, token(), UUID.randomUUID().toString())
            ?: error("ثبت گزارش ناموفق بود")
    }

    suspend fun uploadImage(publicId: String, file: java.io.File): ImageInfo? = io {
        ApiClient.uploadReportImage(publicId, file, token() ?: error("نشست معتبر نیست"))
    }

    suspend fun requestClosure(publicId: String, reason: String?): Unit = io {
        ApiClient.post<Map<String, Any>>("/reports/$publicId/closure-requests", mapOf("reason" to reason), token())
        Unit
    }

    suspend fun donationProducts(store: String): DonationProductsResponse =
        io { ApiClient.get<DonationProductsResponse>("/donation-products?store=$store") ?: error("دریافت بسته‌های حمایت ناموفق بود") }

    suspend fun verifyDonation(request: VerifyDonationRequest): Donation =
        io { ApiClient.post<Donation>("/donations/verify", request, token()) ?: error("تأیید حمایت ناموفق بود") }

    suspend fun myDonations(): List<Donation> = io {
        ApiClient.get<List<Donation>>("/users/me/donations", token()).orEmpty()
    }

    suspend fun supporters(): SupportersResponse = io {
        ApiClient.get<SupportersResponse>("/supporters") ?: SupportersResponse(emptyList(), SupporterTotals(0, 0))
    }

    suspend fun supportMessages(): List<SupportMessage> = io {
        ApiClient.get<List<SupportMessage>>("/users/me/support-messages", token()).orEmpty()
    }

    suspend fun sendSupport(subject: String, message: String): Unit = io {
        ApiClient.post<Map<String, Any>>(
            "/support/messages",
            mapOf("subject" to subject, "message" to message),
            token(),
        )
        Unit
    }

    suspend fun logout() {
        io {
            runCatching { ApiClient.post<Map<String, Any>>("/auth/logout", null, token()) }
        }
        SessionStore.clear()
    }

    fun deviceLabel(): String = "${Build.MANUFACTURER} ${Build.MODEL}".trim().take(100)
}
