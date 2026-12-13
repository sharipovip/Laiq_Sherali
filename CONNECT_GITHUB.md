# Загрузить проект в GitHub — кратко

Репозиторий: `https://github.com/sharipovip/Laiq_Sherali`

1. `git init -b main` (если ещё нет) → `git remote add origin https://github.com/sharipovip/Laiq_Sherali.git`
2. `git push -u origin main`
3. Settings → Secrets and variables → Actions: `KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD` (см. HOW_TO_BUILD.md)
4. `git tag v1.0.0 && git push origin v1.0.0` → подписанные `app-release.aab` и `app-release.apk` появятся в Releases
5. GitHub Pages для политики: Settings → Pages → Source: `main` / folder `/docs` → Privacy URL:
   `https://sharipovip.github.io/Laiq_Sherali/privacy-policy-ru.html`

Подробно — в `HOW_TO_BUILD.md`.
