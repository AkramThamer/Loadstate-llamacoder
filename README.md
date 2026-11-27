# عمارتنا – Android

نسخة مشروع React/TypeScript الأصلي مجهزة بهيكل Vite وCapacitor لتجهيز تطبيق Android.

## المتطلبات
- Node.js 20 أو أحدث
- Android Studio مع Android SDK
- JDK 17 أو 21

## الإعداد والبناء
```bash
npm install
npx cap add android
npm run android:sync
npx cap open android
```
من Android Studio اختر **Build > Build Bundle(s) / APK(s) > Build APK(s)**.

لإنشاء APK debug من سطر الأوامر بعد تثبيت Android SDK وGradle:
```bash
npm run android:build
```
المسار المعتاد: `android/app/build/outputs/apk/debug/app-debug.apk`.

## ملاحظات
- البيانات حالياً محفوظة محلياً في LocalStorage على الجهاز، ولا يوجد مزامنة سحابية أو تسجيل دخول.
- احتفظ بنسخة احتياطية من بيانات التطبيق قبل حذف التطبيق أو مسح بياناته.
- التطبيق واجهته عربية ويدعم RTL، ويستخدم الاسم التجاري «عمارتنا».


## تحديث: مركز الرسائل والتحصيل
- تمت إضافة تبويب «الرسائل والتحصيل».
- يدعم تجهيز فاتورة/كشف مستحقات، طلب سداد، وتأكيد استلام السداد.
- يفتح WhatsApp أو تطبيق SMS برسالة جاهزة ليقوم المستخدم بمراجعتها وإرسالها يدوياً.
- لا توجد رسائل تلقائية أو جماعية في هذه المرحلة. الإرسال الآلي عبر WhatsApp Business يحتاج إعداد حساب أعمال ومزود خدمة معتمد.
