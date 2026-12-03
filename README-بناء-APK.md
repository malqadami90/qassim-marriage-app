# تطبيق مكتب القصيم للزواج

## تجربة سريعة (بدون APK)
افتح مجلد `web/index.html` عبر أي خادم ثابت، أو: `npm install && npm run dev`.
حسابات التجربة (كلمة المرور ١٢٣٤ ورمز التحقق ١٢٣٤): 500000001 رجل، 500000002 امرأة، 500000003 منسقة، 500000005 إدارة.

## بناء APK (على جهازك)
المتطلبات: Node 20 + JDK 17 + Android Studio (SDK).
```
npm install
npm run build
npx cap sync android
cd android && ./gradlew assembleDebug
```
الناتج: `android/app/build/outputs/apk/debug/app-debug.apk`

أو ارفع المجلد إلى GitHub وشغّل Workflow «Build Android APK» وحمّل الملف من Artifacts.
