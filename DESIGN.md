# Tilchi Kids 2.0

## Bolaning yoʻli

Muqovada uchuvchi tulki bolani safarga chorlaydi. Bola tilni tanlaydi, salomlashishni tinglaydi va oʻyinga kiradi. Sayohat pasportini toʻldirish ixtiyoriy. Ism oʻrniga taxallus ishlatiladi. Qaytgan bola xaritada qaysi bekatda ekanini va keyin nima qilishini koʻradi. Bogʻ va albom avvalgi yutuqlarni saqlaydi.

## Koʻrinish

- Manba fayllar apps/web/src/styles.css va features/profile/themes.css. Asosiy boshqaruv uchun --brand va --brand-ink, muhim tanlov uchun --accent va --action-ink juftligini ishlating. --surface sahifa, --white mashq yuzasi, --ink matn uchun. Tungi rejimda bu qiymatlar oʻzgaradi.
- Nunito 400 va 700. Toʻrtta oʻlcham 14, 18, 24 va 44 px. Oʻzbekcha matn lotin yoki kirill yozuvida. Mashq soʻzlari asl tilida, lang belgisi bilan beriladi.
- Telefonda navigatsiya pastda, 1080 px dan boshlab tepada. Matn uzunlashsa qator oʻraladi. Asosiy amal kichik telefonda ham navigatsiya ortida qolmasin.
- Darsda bezaklar savoldan tashqarida. Har bosqich va tanlov rangdan tashqari shakl, belgi yoki matn bilan ajratiladi. Ovoz ishlamasa yozuv qoladi. Mikrofon ixtiyoriy. Sandiq harakatni kamaytirish sozlamasiga amal qiladi.
- Hisobotda mustaqil, yordamli va qayta eslangan javoblar alohida. Haftalik jadval Toshkent vaqti bilan oxirgi yetti kunni koʻrsatadi.

## Tekshiruv

pnpm test, pnpm typecheck, pnpm build va pnpm --dir apps/web lint:ui. Muqovaning rasm va tugma chegaralarini e2e/flight.spec.ts, navigatsiya va mashqlarni e2e katalogidagi sinovlar tekshiradi. Har ikki kursni 320, 390, 768 va 1440 px kenglikda koʻring. Shaxsiy qurilmada ovoz va mikrofonni alohida tekshiring.
