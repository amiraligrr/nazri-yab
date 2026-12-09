# NazriYab Android

Kotlin + Jetpack Compose app with **two completely separate store flavors**.

| Flavor | Application ID | Store | Billing |
|---|---|---|---|
| `myket` | `ir.nazriyab.app` | مایکت | Myket IAB (RSA signature verified server-side) |
| `bazaar` | `ir.nazriyab.bazaar` | بازار | Poolakey + Bazaar OAuth/API verified server-side |

## Build

```bash
cd android
./gradlew :app:assembleMyketDebug
./gradlew :app:assembleBazaarDebug
```

APKs:

```
app/build/outputs/apk/myket/debug/app-myket-debug.apk
app/build/outputs/apk/bazaar/debug/app-bazaar-debug.apk
```

Release (requires your own keystore and Myket public key):

```bash
MYKET_PUBLIC_KEY='base64-public-key' ./gradlew :app:assembleMyketRelease
```

The Myket public key is injected as `BuildConfig.MYKET_PUBLIC_KEY`; without it the Myket payment button returns a clear configuration error. Never commit the key.

## Payment separation

- Product catalogs are fetched from `/api/v1/donation-products?store=myket|bazaar`.
- The API verifies Myket purchases by RSA signature and Bazaar purchases through Bazaar's official validation API.
- A purchase is never considered successful on the device; only the server response counts.
- The server stores separate `store` values for products and donations, so the two versions never mix transactions.

## Map

The app uses **osmdroid** with tiles from the same-origin proxy:

```
https://nazriyab.amiraligrr.ir/api/v1/tiles/{light|dark}/{z}/{x}/{y}
```

This bypasses network restrictions that block CARTO/OSM tiles directly in Iran. The proxy is cached server-side.

## Session security

The session token is encrypted with an Android Keystore AES-GCM key and stored in private SharedPreferences. There is no password/OTP flow; the UI explains that phone numbers are not verified and automatic account recovery is impossible.

## Intro + registration

On first launch, three intro slides are shown (`IntroScreen`), then a full-screen four-step registration (`RegisterScreen`) matching the web onboarding. After that, the main shell opens with Home, Map, Submit, Support and Account.

## Notes

- `versionCode` / `versionName` must be bumped before publishing.
- Add launcher icon assets and store screenshots before release.
- Bazaar signing/public key is configured in the Bazaar developer panel; the server holds the OAuth credentials.
