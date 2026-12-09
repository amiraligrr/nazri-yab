package ir.nazriyab.app.data

import com.google.gson.annotations.SerializedName

data class ApiEnvelope<T>(
    val success: Boolean,
    val data: T?,
    val meta: Meta?,
    val error: ApiError?,
)

data class ApiError(
    val code: String?,
    val message: String?,
    val fields: Map<String, String>?,
    val hint: String?,
)

data class Meta(val pagination: Pagination?)

data class Pagination(
    val page: Int,
    @SerializedName("per_page") val perPage: Int,
    val total: Int,
    @SerializedName("total_pages") val totalPages: Int,
)

data class NamedRef(val id: Int, val name: String?)

data class Province(val id: Int, val name: String, val slug: String)

data class City(
    val id: Int,
    @SerializedName("province_id") val provinceId: Int,
    val name: String,
    val slug: String,
    val latitude: Double?,
    val longitude: Double?,
)

data class ImageInfo(val id: Int, val url: String, val width: Int, val height: Int)

data class ReportSummary(
    @SerializedName("public_id") val publicId: String,
    val title: String,
    val menu: String,
    @SerializedName("report_type") val reportType: String,
    @SerializedName("food_category") val foodCategory: String,
    val city: String?,
    val province: String?,
    val address: String,
    val latitude: Double,
    val longitude: Double,
    @SerializedName("starts_at") val startsAt: String,
    @SerializedName("ends_at") val endsAt: String,
    @SerializedName("distance_km") val distanceKm: Double?,
    @SerializedName("image_url") val imageUrl: String?,
)

data class StatusHistory(
    @SerializedName("from_status") val fromStatus: String?,
    @SerializedName("to_status") val toStatus: String,
    @SerializedName("actor_type") val actorType: String,
    val reason: String?,
    @SerializedName("created_at") val createdAt: String,
)

data class ClosureInfo(
    @SerializedName("public_id") val publicId: String,
    val status: String,
    @SerializedName("created_at") val createdAt: String,
    @SerializedName("reviewed_at") val reviewedAt: String?,
    @SerializedName("review_note") val reviewNote: String?,
)

data class ReportDetail(
    @SerializedName("public_id") val publicId: String,
    val title: String,
    val description: String?,
    val menu: String,
    @SerializedName("report_type") val reportType: String,
    val ownership: String,
    @SerializedName("food_category") val foodCategory: String,
    val province: NamedRef,
    val city: NamedRef,
    val address: String,
    val latitude: Double,
    val longitude: Double,
    @SerializedName("starts_at") val startsAt: String,
    @SerializedName("ends_at") val endsAt: String,
    val status: String,
    @SerializedName("is_active") val isActive: Boolean,
    @SerializedName("image_urls") val imageUrls: List<String>,
    val images: List<ImageInfo>,
    @SerializedName("view_count") val viewCount: Int,
    @SerializedName("created_at") val createdAt: String,
    @SerializedName("distance_km") val distanceKm: Double?,
    @SerializedName("rejection_reason") val rejectionReason: String?,
    val history: List<StatusHistory>?,
    @SerializedName("closure_request") val closureRequest: ClosureInfo?,
)

data class User(
    val id: Int,
    @SerializedName("first_name") val firstName: String,
    @SerializedName("last_name") val lastName: String,
    val age: Int,
    val phone: String?,
    @SerializedName("phone_verified") val phoneVerified: Boolean,
    val province: NamedRef,
    val city: NamedRef,
    @SerializedName("created_at") val createdAt: String,
    @SerializedName("last_active_at") val lastActiveAt: String?,
)

data class MeResponse(
    val user: User,
    val summary: MeSummary,
    val sessions: List<Session>,
)

data class MeSummary(
    val reports: Map<String, Int>,
    @SerializedName("donations_total_toman") val donationsTotalToman: Int,
    @SerializedName("active_sessions") val activeSessions: Int,
)

data class Session(
    val id: Int,
    @SerializedName("device_label") val deviceLabel: String?,
    val platform: String,
    @SerializedName("created_at") val createdAt: String,
    @SerializedName("last_used_at") val lastUsedAt: String,
    @SerializedName("expires_at") val expiresAt: String,
)

data class RegisterResponse(
    val user: User,
    val token: String,
    @SerializedName("expires_at") val expiresAt: String,
)

data class RegisterRequest(
    @SerializedName("first_name") val firstName: String,
    @SerializedName("last_name") val lastName: String,
    val age: Int,
    val phone: String,
    @SerializedName("province_id") val provinceId: Int,
    @SerializedName("city_id") val cityId: Int,
    @SerializedName("terms_accepted") val termsAccepted: Boolean,
    @SerializedName("privacy_accepted") val privacyAccepted: Boolean,
    val platform: String = "android",
    @SerializedName("device_label") val deviceLabel: String,
    @SerializedName("app_version") val appVersion: String,
)

data class CreateReportRequest(
    @SerializedName("report_type") val reportType: String,
    val ownership: String,
    val title: String,
    val menu: String,
    @SerializedName("food_category") val foodCategory: String,
    val description: String?,
    @SerializedName("province_id") val provinceId: Int,
    @SerializedName("city_id") val cityId: Int,
    val address: String,
    val latitude: Double,
    val longitude: Double,
    @SerializedName("starts_at") val startsAt: String,
    @SerializedName("ends_at") val endsAt: String,
)

data class DonationProduct(
    val store: String,
    @SerializedName("product_id") val productId: String,
    val title: String,
    @SerializedName("amount_toman") val amountToman: Int,
)

data class DonationProductsResponse(
    val products: List<DonationProduct>,
    @SerializedName("stores") val stores: Map<String, StoreStatus>,
)

data class StoreStatus(val enabled: Boolean)

data class Donation(
    @SerializedName("public_id") val publicId: String,
    @SerializedName("amount_toman") val amountToman: Int,
    val status: String,
    val provider: String,
    @SerializedName("created_at") val createdAt: String,
    @SerializedName("verified_at") val verifiedAt: String?,
)

data class Supporter(
    @SerializedName("display_name") val displayName: String,
    @SerializedName("show_amount") val showAmount: Boolean,
    @SerializedName("total_toman") val totalToman: Int?,
    @SerializedName("donations_count") val donationsCount: Int,
)

data class SupportersResponse(
    val supporters: List<Supporter>,
    val totals: SupporterTotals,
)

data class SupporterTotals(
    val donors: Int,
    @SerializedName("public_total_toman") val publicTotalToman: Int,
)

data class SupportMessage(
    @SerializedName("public_id") val publicId: String,
    val subject: String,
    val message: String,
    val status: String,
    val reply: String?,
    @SerializedName("created_at") val createdAt: String,
)

data class BrandInfo(
    val name: String,
    val tagline: String,
    @SerializedName("support_email") val supportEmail: String,
    @SerializedName("founder_name") val founderName: String,
    @SerializedName("founder_url") val founderUrl: String,
    @SerializedName("android_url") val androidUrl: String,
    @SerializedName("android_url_bazaar") val androidUrlBazaar: String,
)

data class PublicSettings(
    val brand: BrandInfo,
    val flags: Map<String, Boolean>,
    val map: MapInfo,
)

data class MapInfo(val lat: Double, val lng: Double, val zoom: Int)

data class VerifyDonationRequest(
    val store: String,
    @SerializedName("product_id") val productId: String,
    @SerializedName("purchase_token") val purchaseToken: String?,
    @SerializedName("original_json") val originalJson: String?,
    val signature: String?,
    @SerializedName("show_name") val showName: Boolean,
    @SerializedName("show_amount") val showAmount: Boolean,
    @SerializedName("display_name") val displayName: String?,
)

data class VoidResponse(val ok: Boolean = true)
