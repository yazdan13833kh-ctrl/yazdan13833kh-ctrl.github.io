# فاز ۱۱ — بستهٔ استقرار آنلاین (single-host)

## هدف و مرز این بسته

این راهنما یک استقرار خودمیزبانِ تک‌سروری برای API می‌دهد: Caddy برای HTTPS، FastAPI، PostgreSQL، Redis، Alembic و volumeهای پایدار. مدیران از داخل اپ Flutter به پنل مدیریت سازمان می‌رسند. این پیکربندی هنوز روی حساب cloud یا دامنهٔ واقعی اجرا نشده و به‌تنهایی HA، push notification یا اتصال رادیوی فیزیکی فراهم نمی‌کند.

## پیش‌نیاز سرور

- یک VM لینوکسی پشتیبانی‌شده، دسترسی SSH محدود به مدیران، Docker Engine و افزونهٔ Docker Compose v2.
- DNS دامنه به IP عمومی سرور اشاره کند. فقط TCP پورت‌های 80 و 443 (و UDP 443 برای HTTP/3) از اینترنت باز باشند؛ SSH فقط از IPهای مدیریتی.
- فضای ذخیرهٔ کافی و رمزگذاری‌شده برای volumeهای PostgreSQL، Redis، رسانه و گواهی Caddy؛ پایش مصرف دیسک و RAM.
- فایل‌های release روی سرور از منبع مورد اعتماد و با نسخه/commit بازبینی‌شده دریافت شوند. این راهنما خودش artifact را به سرور منتقل یا اجرا نمی‌کند.

## راه‌اندازی اولیه

1. `deploy/compose/` را روی سرور قرار دهید و از همان مسیر اجرا کنید:
   `./generate-env.sh api.example.com`
2. فایل `.env` فقط روی سرور و با mode `600` ایجاد می‌شود؛ از آن نسخهٔ امن در secret manager تهیه کنید. آن را در Git، ticket، پیام یا log قرار ندهید. اسکریپت یک passphrase جدا برای backup می‌سازد؛ پیش از اتکا به backup، آن را جداگانه در secret manager خارج از همان سرور escrow کنید.
3. اگر subnet `172.29.0.0/24` با شبکهٔ موجود سرور تداخل دارد، پیش از اجرا subnet را در `docker-compose.yml` و `RATE_LIMIT_TRUSTED_PROXIES` در `.env` هماهنگ و یکسان تغییر دهید.
4. مطمئن شوید A/AAAA DNS درست است و فایروال پورت‌ها را باز کرده است. اجرای Caddy برای صدور certificate به DNS عمومی و دسترسی ورودی نیاز دارد.
5. اجرا: `docker compose up -d --build`. migration service پس از سلامت PostgreSQL اجرا می‌شود؛ API بعد از migration و Redis healthy بالا می‌آید؛ Caddy فقط پس از readiness، API را منتشر می‌کند.
6. پس از healthy شدن سرویس‌ها، `./bootstrap-owner.sh` را در terminal امن اجرا کنید. تنها مالک اولیهٔ سازمان ساخته می‌شود؛ password روی صفحه نمایش داده نمی‌شود. گذرواژه را از کانال امن مستقل به مدیر تحویل دهید.
7. اپ Flutter را برای محیط هدف با API URL زیر build کنید:
   `https://api.example.com/api/v1/`
   مقدار آن برای Flutter از طریق `--dart-define=API_BASE_URL=...` تأمین می‌شود. URL واقعی، امضای Android/iOS، نصب روی دستگاه و انتشار store نیازمند مالکیت حساب‌های شماست.
8. بررسی کنید `https://api.example.com/health` پاسخ liveness و `/health/ready` پاسخ readiness بدهد. سپس با حساب owner وارد اپ شوید، کاربر آزمایشی بسازید، در دستگاه دوم login کنید و شمارندهٔ online را پس از heartbeat بررسی کنید.

## رفتار امنیتی این Compose

- پورت DB و Redis روی host منتشر نمی‌شوند؛ DB/Redis فقط روی شبکهٔ داخلی Compose هستند. API فقط از Caddy قابل دسترسی است.
- PostgreSQL یک نقش `rasad_root` برای initialize/backup/restore دارد؛ API و migration با نقش `team_rasad` جدا اجرا می‌شوند و password مستقل دارند. اسکریپت init role فقط روی volume دیتابیس تازه اجرا می‌شود؛ برای volume قدیمی پیش از reuse باید migration/role را جداگانه برنامه‌ریزی کنید.
- Caddy TLS خودکار می‌گیرد و renewal می‌کند. فایل‌های certificate در volumeهای پایدارند؛ از پاک‌کردن آن‌ها هنگام upgrade خودداری کنید.
- API با UID غیر root، filesystem فقط‌خواندنی، capabilityهای حذف‌شده و فقط volume رسانهٔ قابل‌نوشتن اجرا می‌شود.
- rate-limit storage در Redis password-protected است؛ فقط IP ثابت container Caddy به عنوان proxy مورد اعتماد تنظیم شده. اگر subnet عوض شد، دو تنظیم باید هماهنگ شوند.
- مقدار `CORS_ALLOW_ORIGINS` در `.env` باید فقط originهای دقیق browser client باشد؛ اپ native برای CORS به allowlist نیاز ندارد.
- `LIVEKIT_*` در فایل اولیه خالی است؛ تا وقتی LiveKit واقعی و قابل‌دسترسی پیکربندی نشده، تماس صوتی واقعی آماده نیست.

## Upgrade و Rollback

- پیش از هر upgrade، backup رمزگذاری‌شده بگیرید و checksum را بررسی کنید.
- ابتدا روی staging با نسخهٔ مشابه PostgreSQL ارتقا و restore را تمرین کنید.
- اجرای `docker compose up -d --build` migrationها را به head می‌برد. برای migration مخرب، الگوی expand/contract و سازگاری نسخهٔ قبلی را پیشاپیش بررسی کنید.
- برای rollback معمولاً ابتدا image قبلی را بازگردانید، اما فقط اگر با schema جدید سازگار است. `alembic downgrade` یا restore روی دیتابیس اصلی rollback عادی نیست؛ restore را به دیتابیس جدید و با تأیید DBA انجام دهید.
- بررسی log: `docker compose logs --since=10m api caddy migrate`; از قرار دادن Authorization header، password یا `.env` در log خودداری کنید.

## Backup و نگهداشت

سرویس profile `ops` با PostgreSQL client هم‌نسخه و GPG دارد. پس از escrow کردن کلید و healthy شدن DB، `./backup-now.sh` یک dump رمزگذاری‌شده در `backups/` می‌سازد. این مقصد هنوز روی همان host است؛ scheduler بیرونی باید archive و checksum را به storage مستقل/immutable منتقل کند. زمان‌بندی نمونهٔ cron: `30 2 * * * cd /opt/team-rasad/deploy/compose && ./backup-now.sh`.

برای تمرین، `./restore-to-test-db.sh --confirm ARCHIVE_FILENAME restore_drill_YYYYMMDD` فقط یک دیتابیس **جدید** با پیشوند `restore_` می‌سازد و archive را آنجا بازمی‌گرداند؛ اگر نام مقصد از قبل وجود داشته باشد `createdb` متوقف می‌شود. داده و credential واقعی را وارد staging/customer restore نکنید مگر با مجوز و تأیید DBA. پس از بررسی staging، دیتابیس آزمایشی را با حساب DBA پاک کنید. passphrase file را کنار archive نگه ندارید.

برای cleanup زمان‌دار، scheduler بیرونی می‌تواند از کانتینر API اجرا کند:

```sh
docker compose run --rm --no-deps api python -m app.maintenance purge-expired-locations
docker compose run --rm --no-deps api python /app/scripts/purge_expired_voice.py
```

زمان‌بندی، retention backup، RPO/RTO، هشدار شکست job، چرخش کلید و تمرین بازیابی مسئولیت مالک عملیات است.

## وضعیت بازبینی و آزمون محلی

- `ruff format --check` و `ruff check` برای backend موفق؛ تست‌ها: **۴۲ موفق، ۱ مورد skip شده**. تنها هشدار تست، deprecation مربوط به `starlette.testclient` و `httpx` است.
- YAML مربوط به Compose و GitHub Actions parse شده و syntax اسکریپت‌های shell و کدهای embedded در workflow بررسی شده است؛ `git diff --check` نیز موفق است.
- Docker/Compose در محیط توسعه موجود نیست؛ آزمون‌های واقعی از GitHub Actions استفاده شدند. اجرای شمارهٔ ۵ روی commit `1e54177`: job بک‌اند موفق شد؛ smoke test مربوط به Compose و آزمون عملیات/بازیابی ناموفق شدند؛ تحلیل Flutter نیز خطا داد. اصلاح خطای شناخته‌شدهٔ نبود `redis-cli` آغاز شده و تشخیص دو خطای دیگر به logهای کامل job نیاز دارد.
- این شاخه commit و push شده است، اما merge یا استقرار واقعی انجام نشده. فاز ۱۱ هنوز نهایی نیست؛ باید آزمون‌های ناموفق اصلاح و workflow دوباره اجرا شود.

## موارد خارج از پیکربندی تک‌سروری

- Cloud provider، IP/domain واقعی، کلیدها، ترافیک و استقرار staging/production از طرف ما انتخاب یا ایجاد نشده‌اند.
- تک‌سرور نقطهٔ شکست یگانه است؛ HA، failover، autoscaling، object storage مشترک برای چند API node، WAF، SSO سازمانی، push و مانیتورینگ مرکزی نیازمند طراحی و زیرساخت جداست.
- وضعیت online در اپ فقط heartbeat foreground در پنجرهٔ ۹۰ ثانیه است؛ حضور دائمی در پس‌زمینه تضمین نمی‌شود.
- build native و تست چنددستگاهی Flutter، آزمایش چندکاربرهٔ load، backup/restore واقعی staging و اتصال سخت‌افزار واقعی باید جداگانه انجام شوند.
