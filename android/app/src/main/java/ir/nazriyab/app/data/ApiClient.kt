package ir.nazriyab.app.data

import com.google.gson.Gson
import com.google.gson.reflect.TypeToken
import ir.nazriyab.app.BuildConfig
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.MultipartBody
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.asRequestBody
import okhttp3.RequestBody.Companion.toRequestBody
import java.io.File
import java.util.concurrent.TimeUnit

class ApiException(val status: Int, message: String, val fields: Map<String, String>? = null) : Exception(message)

object ApiClient {
    private val gson = Gson()
    private val client = OkHttpClient.Builder()
        .connectTimeout(20, TimeUnit.SECONDS)
        .readTimeout(30, TimeUnit.SECONDS)
        .writeTimeout(60, TimeUnit.SECONDS)
        .build()

    private val base = BuildConfig.API_BASE_URL.trimEnd('/')

    inline fun <reified T> get(path: String, token: String? = null): T? =
        request(path, "GET", null, token, object : TypeToken<T>() {}.type) as T?

    inline fun <reified T> post(path: String, body: Any?, token: String? = null, idempotencyKey: String? = null): T? =
        request(path, "POST", body, token, object : TypeToken<T>() {}.type, idempotencyKey) as T?

    inline fun <reified T> patch(path: String, body: Any?, token: String? = null): T? =
        request(path, "PATCH", body, token, object : TypeToken<T>() {}.type) as T?

    inline fun <reified T> delete(path: String, token: String? = null): T? =
        request(path, "DELETE", null, token, object : TypeToken<T>() {}.type) as T?

    fun request(path: String, method: String, body: Any?, token: String?, type: java.lang.reflect.Type, idempotencyKey: String? = null): Any? {
        val builder = Request.Builder()
            .url("$base${path.removePrefix("/api/v1")}")
            .header("Accept", "application/json")

        if (token != null) {
            builder.header("Authorization", "Bearer $token")
            builder.header("X-Auth-Token", token)
        }
        if (idempotencyKey != null) builder.header("Idempotency-Key", idempotencyKey)

        val jsonType = "application/json; charset=utf-8".toMediaType()
        val requestBody = if (body != null) gson.toJson(body).toRequestBody(jsonType) else null

        when (method) {
            "GET" -> builder.get()
            "POST" -> builder.post(requestBody ?: "".toRequestBody(jsonType))
            "PATCH" -> builder.patch(requestBody ?: "".toRequestBody(jsonType))
            "DELETE" -> builder.delete()
            else -> throw IllegalArgumentException("Unsupported method")
        }

        client.newCall(builder.build()).execute().use { response ->
            val text = response.body?.string().orEmpty()
            val envelopeType = TypeToken.getParameterized(ApiEnvelope::class.java, type).type
            val envelope: ApiEnvelope<*>? = try {
                gson.fromJson(text, envelopeType)
            } catch (_: Exception) {
                null
            }

            if (!response.isSuccessful || envelope?.success != true) {
                val error = envelope?.error
                throw ApiException(
                    response.code,
                    error?.message ?: "خطا در ارتباط با سرور (${response.code})",
                    error?.fields,
                )
            }

            return envelope.data
        }
    }

    fun uploadReportImage(reportId: String, file: File, token: String): ImageInfo? {
        val media = "image/*".toMediaType()
        val body = MultipartBody.Builder()
            .setType(MultipartBody.FORM)
            .addFormDataPart("image", file.name, file.asRequestBody(media))
            .build()

        val request = Request.Builder()
            .url("$base/reports/$reportId/images")
            .header("Authorization", "Bearer $token")
            .header("X-Auth-Token", token)
            .post(body)
            .build()

        client.newCall(request).execute().use { response ->
            val text = response.body?.string().orEmpty()
            val envelope: ApiEnvelope<ImageInfo>? = try {
                gson.fromJson(text, TypeToken.getParameterized(ApiEnvelope::class.java, ImageInfo::class.java).type)
            } catch (_: Exception) {
                null
            }
            if (!response.isSuccessful || envelope?.success != true) {
                throw ApiException(response.code, envelope?.error?.message ?: "بارگذاری تصویر انجام نشد.")
            }
            return envelope.data
        }
    }
}
