# Как собрать и подписать «Loiq Sherali» через GitHub Actions

Всё, что нужно, — сделать один раз: репозиторий, ключ подписи и 4 секрета. Дальше каждая сборка идёт сама.

---

## 1. Загрузить проект на GitHub (5 минут)

Репозиторий: **https://github.com/sharipovip/Laiq_Sherali** (public).

### Вариант А — через сайт GitHub (без Git)
1. Откройте https://github.com/sharipovip/Laiq_Sherali → кнопка **Add file → Upload files**.
2. Распакуйте архив `LoiqSherali-1.0-GitHub.zip` на компьютере.
3. Перетащите **содержимое** папки `Laiq_Sherali` в окно браузера (не саму папку).
   Важно: скрытая папка `.github` должна попасть в репозиторий — если браузер её не видит, загрузите через вариант Б.
4. Commit message: `Initial: Loiq Sherali 1.0 — full corpus, 27 audio, 186 photos`.
5. **Commit changes**.

### Вариант Б — через Git (надёжнее, сохраняет папку `.github`)
```bash
cd Laiq_Sherali
git init -b main
git remote add origin https://github.com/sharipovip/Laiq_Sherali.git
git add .
git commit -m "Initial: Loiq Sherali 1.0"
git push -u origin main
```

---

## 2. Создать ключ подписи (10 минут, один раз на всю жизнь приложения)

Ключ лежит в архиве в папке `keystore/` (`release.jks`), пароль — в файле `keystore/KEYSTORE-INFO.txt`.
Если захотите создать свой — команда ниже (нужен установленный Java):

```bash
keytool -genkeypair -v \
  -keystore release.jks -alias loiq \
  -keyalg RSA -keysize 4096 -validity 10000 \
  -dname "CN=Parviz Sharipov, O=Loiq Sherali, C=TJ"
```

> **Ключ нельзя потерять.** Без него нельзя выпустить обновление приложения в Google Play.
> Сохраните `release.jks` в трёх местах: у себя на компьютере, на флешке, в менеджере паролей.
> Никогда не выкладывайте `release.jks` в публичный репозиторий — только в GitHub Secrets (шаг 3).

---

## 3. Добавить 4 секрета в GitHub (5 минут)

Репозиторий → **Settings → Secrets and variables → Actions → New repository secret**:

| Имя секрета | Что вписать |
|---|---|
| `KEYSTORE_BASE64` | содержимое файла `keystore/KEYSTORE_BASE64.txt` (одна длинная строка) |
| `KEYSTORE_PASSWORD` | пароль хранилища (из `KEYSTORE-INFO.txt`) |
| `KEY_ALIAS` | `loiq` |
| `KEY_PASSWORD` | пароль ключа (из `KEYSTORE-INFO.txt`) |

Как получить `KEYSTORE_BASE64` самому (macOS/Linux):
```bash
base64 -i release.jks | tr -d '\n' > KEYSTORE_BASE64.txt     # macOS
base64 -w0 release.jks > KEYSTORE_BASE64.txt                  # Linux
```
Windows (PowerShell):
```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("release.jks")) | Set-Content KEYSTORE_BASE64.txt
```

---

## 4. Собрать подписанный APK и AAB

**Релиз по тегу** — создаёт подписанные файлы и кладёт их в **Releases**:

```bash
git tag v1.0.0
git push origin v1.0.0
```
(или на сайте: **Releases → Draft a new release → Choose a tag → `v1.0.0` → Publish release**)

Через 5–8 минут в **Releases** появятся:
- `app-release.aab` — **для Google Play** (загружать только его);
- `app-release.apk` — для установки на телефон напрямую.

**Обычная сборка (debug APK, без подписи)** — вкладка **Actions → Build APK → Run workflow**.
Файл появится внизу страницы запуска в разделе **Artifacts**.

---

## 5. Если сборка упала

| Ошибка | Что сделать |
|---|---|
| `KEYSTORE_BASE64 secret is missing` | добавить секреты (шаг 3) |
| `Keystore was tampered with, or password was incorrect` | проверить `KEYSTORE_PASSWORD` и `KEY_PASSWORD` (в кавычках не нужны, без пробелов в конце) |
| `Given final block not properly padded` | строка `KEYSTORE_BASE64` повреждена — сгенерировать заново |
| `SDK location not found` | это не ваша ошибка, повторить запуск (Actions → Re-run jobs) |

---

## 6. Проверить, что APK подписан

```bash
apksigner verify --print-certs app-release.apk
```
Должно быть написано `CN=Parviz Sharipov` и `Verified using v2 scheme: true`.
