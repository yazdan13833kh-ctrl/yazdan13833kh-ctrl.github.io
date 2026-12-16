# گزارش بازبینی فاز ۱۰ — مدیریت سازمان و وضعیت کاربران

## هدف محصول در این فاز

درخواست محصول: اپ عملیاتی آنلاین برای چند کاربر که مدیر سازمان تعریف و مدیریت می‌کند، همراه با صفحهٔ مدیریتی در همان اپ برای دیدن وضعیت کلان و کنترل دسترسی کاربران. این فاز داشبورد و چرخهٔ عمر کاربر را در اپ Flutter و API پیاده می‌کند؛ هنوز استقرار cloud یا انتشار فروشگاهی نیست.

## تغییرات

- صفحهٔ «مدیریت سازمان» در اپ، تب «نمای کلی» دارد: کاربران آنلاین/فعال/غیرفعال، تیم‌ها، زون‌ها، کانال‌ها، دستگاه‌های ثبت‌شده، تعداد دستگاه‌های شبیه‌سازی‌شده و تماس‌های جاری. داشبورد هر ۳۰ ثانیه تازه می‌شود و خطای دسترسی/سرور را نشان می‌دهد.
- اپ ارسال heartbeat می‌کند: هنگام بازبودن در foreground، هنگام بازگشت به اپ و هر ۳۰ ثانیه. «آنلاین» یعنی heartbeat در ۹۰ ثانیهٔ اخیر؛ این نشان‌دهندهٔ حضور اپ است، نه اتصال رادیوی سخت‌افزاری یا تضمین حضور در پس‌زمینه.
- API مدیر، خلاصهٔ tenant-scoped می‌دهد؛ کاربر عادی دسترسی ندارد و اطلاعات سازمان دیگر در شمارش وارد نمی‌شود. Rate limit درخواست‌های دارای JWT معتبر بر اساس کاربر/سازمان کلیدگذاری می‌شود تا چند کاربر پشت یک IP مشترک NAT بی‌جهت سهمیهٔ IP را مصرف نکنند؛ درخواست ورود همچنان با IP محدود می‌شود.
- مدیر می‌تواند کاربر جدید با نقش مجاز ایجاد کند و دسترسی کاربر را حذف/بازگرداند. حذف **soft delete** است: حساب disabled می‌شود، refresh sessionها باطل و رویداد ممیزی ثبت می‌شود؛ سوابق برای یکپارچگی داده پاک نمی‌شوند. مالک سازمان و حساب فعلی از مسیر حذف قابل حذف نیستند.
- migration تازه `last_seen_at` را به کاربران اضافه می‌کند. بررسی migrationها یک ایراد موجود را نیز یافت: دو head مستقل Alembic باعث شکست `upgrade head` می‌شدند. migration ادغام headها افزوده شد تا زنجیره یک head داشته باشد.

## راستی‌آزمایی محلی

- Ruff (فرمت و lint) برای backend و migrationها: موفق.
- backend: **۴۲ آزمون موفق، ۱ آزمون integration عمداً skip**؛ هشدار deprecation Starlette/httpx در TestClient باقی است.
- زنجیرهٔ Alembic روی SQLite محلی: `upgrade head` → `downgrade base` → `upgrade head` موفق؛ یک head باقی می‌ماند. سه migration قدیمی نیز صرفاً format شدند تا مرحلهٔ format-check تعریف‌شده در CI از ابتدا تا انتها برقرار باشد.
- Flutter SDK در محیط موجود نیست؛ widget test جدید مدیریت کاربران و `flutter analyze/test` در این محیط اجرا نشده‌اند.

## موارد لازم برای رسیدن به محصول آنلاین واقعی

- API و DB هنوز روی cloud/staging مستقر نشده‌اند. آدرس HTTPS عمومی، DNS/TLS، PostgreSQL پایدار، Redis مشترک، secrets، backup storage، دامنه‌های مجاز CORS، پایش و مسئولیت عملیات نیاز به فراهم‌سازی در حساب زیرساخت متعلق به شما دارند.
- CI سرویس‌محور PostgreSQL/Redis و backup/restore واقعیِ دادهٔ ساختگی در phase 9 تعریف شده، اما چون push انجام نشده، اجرای GitHub Actions آن دیده/تأیید نشده است.
- build و آزمون Flutter روی Android/iOS واقعی، اعلان push، قطع/وصل شبکه و چند دستگاه باید انجام شود. این فاز heartbeat آنلاین را فقط برای اپ باز در foreground اعتبارسنجی مفهومی می‌کند؛ اجرای تست موبایل محلی انجام نشده است.
- شمار دستگاه‌ها فعلاً شامل ماکت شبیه‌سازی است؛ بدون دستگاه، SDK/protocol و مجوز رسمی، وضعیت یا اتصال رادیوی واقعی ادعا نمی‌شود.
- حذف کاربر عمداً غیرفعال‌سازی برگشت‌پذیر است، نه حذف فیزیکی رکورد و تاریخچه.

## فایل‌های اصلی تغییرکرده

`backend/app/main.py`, `backend/app/models.py`, `backend/app/schemas.py`, `backend/migrations/versions/c2a9e43f1d70_add_user_presence.py`, `backend/migrations/versions/d14f2e6ab0cd_merge_existing_heads.py`, format-only edits to `2a4c9e7b31d0`, `5b7a1c9d4e20` and `8d2d4a61c7be`, `backend/tests/test_admin_dashboard.py`, `backend/tests/test_security_delivery.py`, `mobile/lib/features/admin/data/admin_repository.dart`, `mobile/lib/features/admin/presentation/admin_management_screen.dart`, `mobile/lib/features/auth/data/presence_repository.dart`, `mobile/lib/features/radio/presentation/radio_simulator_screen.dart`, `mobile/test/admin_management_test.dart`.

**وضعیت بازبینی:** شاخهٔ محلی `feature/phase-10-admin-console`; هنوز commit، push یا merge نشده است. برای رفتن به فاز بعدی تأیید کاربر لازم است.
