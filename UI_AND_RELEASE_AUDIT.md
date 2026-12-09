# Tilchi Kids UI va reliz auditi

**Production audit 42/100. Ommaviy reliz bloklangan.** Bola progressi vaqtinchalik Worker xotirasida, ota-ona profili tasdiqlangan server sessiyasiga ulanmagan va Premium amali to‘lovni tasdiqlamaydi.

## O‘yin ekranidagi o‘zgarish

Muqovada bog‘ va bir asosiy boshlash tugmasi bor. Darsda shu bog‘dan kichik sahna, bekatlar, tinglash va rasmli javoblar chiqadi. Ilgari 375 px kabi ekranda pastdagi tugma bilan javoblar orasida katta bo‘sh hudud qolardi. Endi yordam va tasdiqlash javoblarga yaqinlashgan. O‘yinlar alohida mavzu kartalarida, ota-ona formasi esa yorliqli bir ustunda. Bir bosishda mehmon o‘yini saqlandi.

| Mezon | Ball / 10 | Tekshiruv |
| --- | --- | --- |
| Rang | 9 | Ikki aksentning har biri vazifaga ega. `styles.css` tokenlari orqali qorong‘i rejimga o‘tadi. |
| Tipografiya | 8 | Nunito, to‘rt asosiy rem o‘lchami. `styles.css` va `index.html`. |
| Oraliq | 8 | Birinchi savolda boshqaruvlar bir guruh, 320 px ekranda ham sig‘di. `styles.css` dagi dars va bekatlar. |
| Komponentlar | 8 | Qahramon va meva rasmlari takroriy uchrashuvda tanish qoladi. `App.tsx` dagi muqova, dars va kutubxona. |
| Moslashuv | 9 | 320, 375, 390 va 1440 px Chrome’da gorizontal chiqib ketish kuzatilmadi. |
| Qorong‘i rejim | 8 | 390 va 1440 px ekranlarda ochilish, dars va ota-ona formasi tekshirildi. |
| Harakat | 8 | Bosish holati va fikr bildirish. Reduced-motion bilan sinov. |
| Accessibility | 8 | Asosiy matn va fon juftlari kamida 6.95:1. Birinchi mashqning asosiy boshqaruvlari va klaviatura fokusi ko‘rib chiqildi. To‘liq WCAG tekshiruvi talab qilinadi. |
| Zichlik | 8 | Bolaning birinchi ekranidan XP paneli olib tashlandi. Keyingi o‘yin va yordam oldinda. |
| Holatlar | 7 | Yuklanish va xato matni bor. Tarmoq uzilganda darsni avvalgi qadamdan tiklash hozircha mavjud emas. |

Ballar vizual va muhandislik bahosi. Bolalarning diqqatini yoki qaytishini o‘lchagan natija kerak.

## Reliz bloklovchilari

1. **Ota-ona sessiyasi.** `apps/api/src/index.ts:54` profilni mijoz yuborgan identifikator orqali tanlaydi. Sozlamalar ham shu modelda. Ota-ona profili va bola ma’lumotlari tasdiqlangan sessiyaga bog‘lanishi kerak.
2. **Progress saqlanishi.** `apps/api/src/store.ts:98` profil va urinishlarni Map’da saqlaydi. Migratsiya fayli bor, lekin `apps/api/wrangler.jsonc` D1 binding e’lon qilmaydi. Qayta ishga tushirish va parallel yozuvlar bilan davom etish sinovi kerak.
3. **To‘lov.** `apps/api/src/index.ts:128` Premium’ni darhol yoqadi. Pullik reliz tasdiqlangan va takroriy kelganda bir marta ishlaydigan to‘lov hodisasi orqali huquq berishi kerak.

## Dalil

Mahalliy Chrome’da boshlash, tinglash, yordam, javob berish, kutubxona va ota-ona formasi ishladi. API testlari, TypeScript va Vite build ishlatildi. Workspace checkout’da alohida Git tarixi yoki CI ta’rifi ko‘rinmadi. Worker konfiguratsiyalari va mavjud migratsiya o‘qildi. Jonli Worker, rollback, fizik telefon va bolalar bilan sinov o‘tkazilmadi. Lighthouse yoki maydon Core Web Vitals ma’lumotlari olinmadi.

Keyingi reliz ishi ota-ona sessiyasi bilan birga D1’da progress saqlash va yangi Worker ishga tushganidan keyin shu progressni tiklashni sinash.

[W3C 44 px nishon o‘lchami](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html) · [UNICEF RITEC](https://www.unicef.org/childrightsandbusiness/workstreams/responsible-technology/online-gaming/ritec-design-toolbox) · [Khan Academy Kids](https://www.khanacademy.org/kids) · [Apple HIG materiallari](https://developer.apple.com/design/human-interface-guidelines/materials)
