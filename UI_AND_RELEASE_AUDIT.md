# Tilchi Kids ommaviy reliz auditi

2026-yil 10-dekabr

**Qaror.** Ommaviy reklama va pullik relizni kuting. Avval haqiqiy ota-ona Google akkaunti bilan to‘liq yo‘lni bitta sinov oilasida tekshiring. Jonli sayt allaqachon ochiq.

**Birinchi ish.** Toza brauzerda mehmon sifatida «Ranglar bog‘i»ni tugating. XP, kartochka va hisobotni yozib oling. Ota-ona Google hisobini ulang va ikkinchi qurilmada shu natijalarni tekshiring. Sozlamani o‘zgartirib qayta kirganda saqlanganini tekshiring. Sinov akkauntidan chiqing, qayta kiring va yakunda uning ma’lumotlarini o‘chiring. Eski sessiya endi shu ma’lumotni ocholmasligini tekshiring. Shu mashq uchun haqiqiy bola ismi yoki ovozi kerak emas.

## Reliz qarori uchun dalillar

| Ustuvorlik | Holat | Qabul mezoni |
| --- | --- | --- |
| P0. Ota-ona akkaunti va progress | Jonli Google start 302 qaytardi. D1 tekshiradigan health javobi muvaffaqiyatli. Repo testida Google javobi fixture bilan almashtiriladi. Ishlayotgan Google callback va boshqa qurilmada aynan shu profil tiklanishi hali kuzatilmadi. | Yuqoridagi hisob mashqi Safari va Chrome’da qayta bajariladi. Yangi brauzerda progress va sozlamalar mos keladi, o‘chirilgan sinov hisobi qaytmaydi. |
| P0. Bola maxfiyligi | Jonli maxfiylik sahifasi ochiladi. Unda Chrome mikrofoni uchun Google xizmati, D1’ning xorijda joylashishi va ma’lumot o‘chirish yozilgan. Siyosat jurnal muddatini 7 kun deb ko‘rsatadi. Amaldagi retention, yetkazib beruvchilar va bolaning mikrofoniga oid ota-ona roziligi oqimi tasdiqlanmadi. | Ma’lumotlar xaritasi va amaldagi saqlash muddatini servis egasi tekshiradi. Mikrofon ishlatilishidan oldin oilaga tushunarli tanlov beriladi yoki mikrofon ommaviy pilotda o‘chiriladi. Ishlaydigan yordam aloqa kanali maxfiylik sahifasiga qo‘shiladi. |
| P1. Birinchi dars va audio | Mobil Chromium’da dars boshlash va javob ekraniga o‘tish ko‘rildi. Platforma brauzer nutqiga tayanadi. Kontent testi so‘z ID, dars va javob variantlarini tekshiradi. Haqiqiy iPhone/Android, jim rejim va inglizcha ovozsiz brauzerda sinov yo‘q. | Har bir qurilmada birinchi dars, audio, yordam, xato va takrorlashni kuzatish. Bola ovozsiz ham mashqni tugata oladi. Birinchi darsni yoshga mos kichik oilaviy pilotda kuzatish. [MDN SpeechRecognition](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition) |
| P1. Operatsion tayyorgarlik | GitHub main CI muvaffaqiyatli. Health D1’dagi progress, sessiya, Google identifikatori va curriculum jadvallarini o‘qiydi. Reliz hujjatida juft rollback bor. Jonli build bilan Git SHA bog‘lanishi, alert qabul qiluvchi va tiklash mashqi tasdiqlanmadi. | Release SHA yoziladi. Health, login va dars saqlash bo‘yicha xatolar kuzatiladi. Sinovdan oldin javobgar va D1 tiklash mashqi belgilanadi. [CI](https://github.com/xam1dullo/tilchi-kids/actions/runs/48470428925) |
| P1. Pilot natijalari | 249 so‘zli lug‘at jonli brauzerda ko‘rindi. Bolalar bilan o‘lchangan birinchi dars yakunlanishi yoki qaytish ko‘rsatkichi mavjudligi tasdiqlanmadi. | Oilalar roziligi bilan kichik pilot. Birinchi marta darsni mustaqil boshlash, tugatish, qayerda yordam zarurligi va qaytib mashq qilishni kuzatish. Raqamni o‘lchagandan keyin chiqarish. [Pilot mezonlari](RETENTION_RESEARCH.md) · [UNICEF RITEC](https://www.unicef.org/innovation/responsible-innovation-technology-children-ritec) |
| P2. Pullik reja | API billing amali 503 qaytaradi. Bepul dars limiti bor. | Bepul pilot uchun to‘lov shart emas. Pullik reliz uchun ota-ona checkout’i, provayder tasdig‘i, takroriy webhook, bekor qilish va qaytarish sinovlari kerak. [API](apps/api/src/index.ts) |
| P2. Ochiq sahifa | Jonli `/robots.txt` va `/sitemap.xml` ilova HTMLʼini qaytardi. Bosh sahifada title bor. | Ommaviy indekslash kerak bo‘lsa haqiqiy robots va sitemap, ulashish rasmi, meta tavsifi va canonical manzilni tekshirish. |

Qo‘shimcha dalillar. [Jonli Kids](https://kids.tilchi.uz/) · [API health](https://api.kids.tilchi.uz/v1/health) · [Maxfiylik siyosati](https://kids.tilchi.uz/privacy) · [OAuth va D1 testlari](apps/api/src/index.test.ts) · [Reliz yo‘riqnomasi](RELEASE.md)

## Jonli ekranlardan redizayn qarorlari

| Ekran | Avvalgi holat | Redizayn |
| --- | --- | --- |
| Bosh ekran | Akkauntsiz darsga kirish bor. Ota-ona bo‘limi kutubxonadan keyin topiladi. Muqova umumiy nom bilan ochiladi. | Ota-ona kirishi yuqorida. Bitta asosiy tugma, yosh va akkauntsiz boshlash haqida qisqa yozuv. Olma bog‘i va haqiqiy dars mavzulari. |
| Darslar | Yuzga yaqin dars va sinov qatori uzun ro‘yxatda. | Navbatdagi dars tepada. Mavzular yig‘ilgan holda, ichida nom, bajarilgan darslar va mavzu yakunidagi sinov bor. |
| Dars va mukofot | Birinchi bog‘ sahnasi mavjud. Dars javobi va sovrin animatsiya bilan kiradi. | Muqova va darsda bitta bog‘ illyustratsiyasi. Javob, bekat va mukofot holati harakatsiz ko‘rinadi. |
| Vazifalar va lug‘at | Mavzular yon tomonga uzun suriladigan tugmalar qatorida. | Albom va lug‘at mavzusi nomlangan ro‘yxatdan tanlanadi. |
| Ota-ona | Kirish, maxfiylik va ma’lumot o‘chirish mavjud. | Muqovadan bir bosishda kirish. Hisobot keladigan oqim uchun umumiy matn va vizual tizim. |

## Tekshiruv natijalari

- Jonli Chromium 390 px da muqova, darsga kirish, 24 mavzu, vazifalar, 249 so‘z va Google kirish tugmasi ochildi. Shu seansda Kids manzillaridan 4xx/5xx yoki JavaScript xatosi kuzatilmadi. Bitta laboratoriya yuklanishida LCP 2,76 s, CLS 0,005 chiqdi. Real foydalanuvchilarning Core Web Vitals qiymatlari o‘lchanmadi.
- Mahalliy redizaynda 22 unit test, TypeScript, build va 30 UI holati o‘tdi. Chromium’da 320, 390, 768 va 1440 px da oltita asosiy ekran va 390 px qorong‘i rejim tekshirildi. Axe och va qorong‘i rejimda yettita ekranda WCAG A/AA qoidalari bo‘yicha buzilish topmadi. To‘liq screen reader va fizik qurilma tekshiruvi qolgan.
- Mahalliy D1’da mehmon darsni tugatdi, 60 XP oldi va sandiqdan kartochka ochdi. Sahifa qayta yuklanganda navbatdagi dars va 60 XP saqlandi. Audit vaqtida redizayn mahalliy preview’da tekshirildi.

## Referenslarni qanday ishlatdik

- Aqlmix’da muqovadan ro‘yxatdan o‘tmay sinash va ota-onaga hisobot namunasini ko‘rsatish aniq. Kids’da mehmon darsi asosiy amal, ota-ona kirishi o‘z joyida. [Aqlmix](https://aqlmix.uz/)
- Duolingo’dagi qisqa dars va aniq keyingi qadam noldan boshlovchi tanlovini soddalashtiradi. Kids’ning navbatdagi darsi tepada, qiziqqan mavzuni erkin ochish mumkin. [Duolingo](https://blog.duolingo.com/new-duolingo-home-screen-design/)
- BrainQraft ochiq veb sahifasi ilova va reytingni ko‘rsatadi. Tasvirlarga urg‘u berish o‘yin mohiyatini tez bildiradi. Kids’da karta yig‘ish va shaxsiy progress ishlatildi. Gavin Nelson ishlaridagi kuchli bitta vizual markaz va ixcham navigatsiya muqovaga mos keldi. [BrainQraft](https://brainqraft.com/) · [Gavin Nelson](https://nelson.co/)
- Refero va Mobbin orqali rang, yozuv o‘lchami va real oqimlar uchun andoza ko‘rib chiqildi. ThinkUI, affectUI, Taste Skill, Impeccable va Unslop bo‘yicha mazmun takrorini olib tashlash, bitta asosiy amal va haqiqiy breakpoint tekshiruvi qo‘llandi. Inspora brauzerda yuklanish holatida qoldi. [Refero](https://styles.refero.design/) · [Mobbin](https://mobbin.com/) · [ThinkUI](https://thinkui.xyz/) · [affectUI](https://affectui.com/) · [Taste Skill](https://github.com/Leonxlnx/taste-skill) · [Impeccable](https://impeccable.style/) · [Unslop](https://github.com/heydamir/unslop)
- 60fps, Bencho, Motion, UX Pilot, HorizonX va Backgrounds Supply ko‘rib chiqildi. Tilchi’dagi harakatsiz yo‘nalishga javobning tez vizual holati va illyustratsiya teksturasi mos. Emil va Make Interfaces Feel Better’dagi ixcham fikr bildirish hamda Vercel’dagi fokus va klaviatura tavsiyalari tekshiruvda qo‘llandi. [60fps](https://60fps.design/) · [Bencho](https://bencho.dev/) · [Motion](https://motionin.design/) · [UX Pilot](https://uxpilot.ai/motion-graphics-software) · [HorizonX](https://horizonx.so/) · [Backgrounds Supply](https://backgrounds.supply/) · [Emil Kowalski](https://emilkowal.ski/) · [Make Interfaces Feel Better](https://github.com/jakubkrehel/make-interfaces-feel-better) · [Vercel Guidelines](https://github.com/vercel-labs/web-interface-guidelines)
- Neat, Phosphor, Lucide, Tabler, Iconoir, Hugeicons va Heroicons ko‘rib chiqildi. Tilchi’ning mavjud oilasida dars, ovoz va ota-ona uchun mazmunli belgilar bor. Yangi belgilar kerak bo‘lsa, [Remix Icon](https://remixicon.com/) ham tanlov.
