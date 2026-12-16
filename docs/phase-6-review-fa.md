# بازبینی فاز ۶ — پایداری و چرخهٔ عمر

**شاخه:** `feature/phase-6-resilience`، منشعب از Commit محلی فاز ۵ (`f345bd5`).  
**وضعیت:** تغییرات اولیه برای بازبینی کد آماده‌اند؛ پذیرش عملیاتی/نهایی انجام نشده.  
**Commit فاز ۶:** ساخته نشده؛ push و merge هم انجام نشده‌اند.

## تغییرات این برش

- **Android تماس Duplex:** سرویس foreground از نوع `microphone` با اعلان دائمیِ تماس فعال، درخواست مجوز اعلان در Android 13+، و شروع/توقف سرویس در چرخهٔ تماس اضافه شد. در صورت رد مجوز اعلان یا خطای سرویس، تماس در پیش‌زمینه ادامه می‌یابد و UI هشدار می‌دهد.
- **iOS:** حالت پس‌زمینهٔ `audio` افزوده و متن مجوز میکروفن برای تماس زنده و پیام صوتی شفاف شد.
- **اتصال تماس:** وضعیت‌های reconnect/resume LiveKit نمایش داده می‌شوند. اتصال اولیه تا چهار تلاش با backoff نمایی و jitter انجام می‌شود. در حالت PTT هنگام reconnect یا رفتن برنامه به پس‌زمینه، نوبت آزاد می‌شود؛ Duplex با تنظیمات سیستم امکان ادامهٔ صوت در پس‌زمینه دارد.
- **همگام‌سازی چت:** polling فقط در foreground انجام می‌شود؛ پس از برگشت برنامه sync فوری اجرا می‌شود. در خطا، retry با backoff نمایی و jitter از ۱ ثانیه تا سقف ۲ دقیقه انجام می‌شود؛ در موفقیت فاصلهٔ معمول polling شش ثانیه است.
- تابع backoff و آزمون واحد مستقل برای افزایش، سقف، jitter و ورودی نامعتبر اضافه شده است.

## شواهد و محدودیت آزمون

| بررسی | نتیجه |
|---|---|
| `dart format` فایل‌های Dart تغییریافته | موفق |
| `flutter test --no-pub test/retry_policy_test.dart` | **۳ تست موفق** |
| `git diff --check` | موفق |
| XML parsing برای AndroidManifest و iOS Info.plist | موفق |
| آزمون تماس پس از تغییرات فاز ۶ | کامپایلر Dart به‌طور غیرمنتظره خارج شد؛ اجرای ۱۰ دقیقه‌ای کامل نشد و تست‌ها نتیجهٔ قطعی ندارند |
| `flutter analyze` و تحلیل مستقیم فایل‌ها | analysis server با کد -9/crash خاتمه یافت؛ نتیجهٔ تحلیل معتبر در این اجرا به دست نیامد |
| `flutter build apk --debug` | اجرا نشد: محیط فاقد Android SDK است |
| `flutter build bundle` | متوقف شد: build hooks به Android SDK نیاز داشتند و SDK در محیط موجود نیست |
| iOS build و آزمون واقعی | انجام‌پذیر نبود؛ Xcode/دستگاه iOS در این محیط موجود نیست |

## معیارهای فاز ۶ که هنوز اثبات نشده‌اند

1. اجرای واقعی سرویس foreground، نمایش اعلان و ادامهٔ Duplex در پس‌زمینه روی Android؛ بررسی Android 13/14+، مجوز میکروفن/اعلان، برگشت به تماس و خاتمهٔ بی‌خطر.
2. فعال‌بودن صوت پس‌زمینه در iOS در چارچوب سیاست سیستم‌عامل و آزمون Push/بازگشت به foreground.
3. اجرای آزمون پایدار هشت‌ساعته با صفحهٔ خاموش روی حداقل سه مدل/برند Android و ثبت باتری، قطع‌ها و reconnectها.
4. Force Stop و محدودیت‌های سازنده مستند و روی دستگاه‌ها بررسی شوند؛ سرویس ادعای زنده‌ماندن پس از Force Stop ندارد.
5. اجرای مجدد مجموعهٔ کامل آزمون Flutter و analyzer در محیطی با منابع پایدار، سپس build واقعی Android/iOS.

**نتیجه:** این برش بخشی از سازوکارهای پایداری را پیاده می‌کند، اما تا build، آزمون دستگاهی و تست‌های چندساعته فاز ۶ کامل یا آمادهٔ انتشار محسوب نمی‌شود.

## فایل‌های اصلی

- `mobile/android/app/src/main/kotlin/com/example/team_rasad/CallForegroundService.kt`
- `mobile/android/app/src/main/kotlin/com/example/team_rasad/MainActivity.kt`
- `mobile/android/app/src/main/AndroidManifest.xml`
- `mobile/ios/Runner/Info.plist`
- `mobile/lib/features/call/data/call_foreground_service.dart`
- `mobile/lib/features/call/presentation/live_call_screen.dart`
- `mobile/lib/core/network/retry_policy.dart`
- `mobile/lib/features/chat/presentation/chat_screen.dart`
- `mobile/test/retry_policy_test.dart`

تا دریافت بازخورد شما، Commit فاز ۶ یا رفتن به فاز بعدی انجام نمی‌شود.
