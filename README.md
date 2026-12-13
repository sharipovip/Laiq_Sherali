# Loiq Sherali — Android

Офлайн-приложение с поэзией Лоиқ Шералӣ: **997 текстов (980 стихотворений + 17 четверостиший), 28 записей голоса, 188 фотографий**.
Сделано Парвиз Шарипов (Parviz Sharipov). Package: `tj.loiq.sherali`.

- `app/` — Kotlin-оболочка (WebView + локальные ассеты, без разрешений, без интернета); ассет собирается из `web/` скриптом `tools/build_assets.py`
- `web/` — исходники интерфейса (HTML/CSS/JS + `compiled/` данные и медиа)
- `docs/` — политика конфиденциальности и пользовательское соглашение (RU / TJ / EN)
- `.github/workflows/` — сборка и релиз: APK/AAB **только в GitHub Releases**, никуда не загружаются автоматически

## Как получить подписанный AAB
1. Сгенерировать ключ один раз:
   `keytool -genkeypair -keystore release.jks -alias loiq -keyalg RSA -keysize 4096 -validity 10000`
2. В GitHub → Settings → Secrets добавить: `KEYSTORE_BASE64` (base64 от release.jks), `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD`.
3. Поставить тег: `git tag v1.0.0 && git push origin v1.0.0`.
4. В Releases появятся `app-release.aab` и `app-release.apk`. AAB вручную загрузить в Play Console.

## Локальная сборка
```
python tools/build_assets.py      # собирает web/ → app/src/main/assets/loiq/index.html
./gradlew :app:assembleDebug      # APK для проверки
```

**Ключ хранить в трёх местах.** Потеря = невозможность обновлять приложение в Play.
