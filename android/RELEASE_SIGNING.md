# Release signing

- Keystore: `android/keystore/nazriyab-release.jks`
- Alias: `nazriyab`
- Key: RSA 4096
- Certificate SHA-256: `8B:48:55:C3:78:B6:C2:72:26:1F:AB:BF:10:4C:4B:5B:32:1D:0D:AA:FB:85:66:1E:01:98:CD:0E:07:B0:CA:94`
- Passwords: stored in `android/keystore.properties` (gitignored)

## Build

```bash
cd android
MYKET_PUBLIC_KEY='...' ./gradlew :app:assembleMyketRelease :app:assembleBazaarRelease
```

Outputs:

```
app/build/outputs/apk/myket/release/app-myket-release.apk
app/build/outputs/apk/bazaar/release/app-bazaar-release.apk
```

## Warning

Back up the `.jks` file and both passwords somewhere safe and offline.
Losing them means you cannot publish updates for the existing store listings.

The keystore is intentionally excluded from Git.
