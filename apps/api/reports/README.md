# Darsga qaytish hisoboti

Loyiha ildizidan mahalliy D1 bazasida ishga tushiring.

```sh
pnpm --dir apps/api exec wrangler d1 execute DB --env dev --local --file=reports/returns.sql
```

Vakolatli operator production hisobotini olish uchun `--env dev --local` oʻrniga `--remote` ishlatadi. Soʻrov barcha `kids_progress` satrlarini oʻqiydi. Bazaga yozmaydi va yangi kuzatuv qoʻshmaydi. Natijani ichki tahlil uchun saqlang.

- `first_day` va `last_day` Toshkent vaqti bilan bugundan 13 va 8 kun avvalgi sanalar. Har bir kurs profilining shu olti kunda birinchi qayd etilgan tugallangan darsi tayanch kunni belgilaydi.
- `eligible` shu davrda kamida bir darsni tugatgan profillar soni. Har bir profil kurs boʻyicha bir marta sanaladi. Bitta bola ikki kursda yoki turli mehmon profillarida qatnashishi mumkin.
- `d1` va `d7` tayanch kundan roppa-rosa bir va yetti kun keyin ham dars tugatgan profillar soni. `d1_pct` va `d7_pct` shu sonlarning `eligible`ga nisbatan foizi. Bugungi kun toʻliq tugamaganligi uchun hisobga kirmaydi.
- 10 tadan kam profil boʻlsa kurs qatori chiqmaydi. Qaytgan yoki qaytmagan profillar soni 5 tadan kam boʻlsa tegishli son va foiz `NULL` boʻladi. Bu qiymatni nol deb talqin qilmang.

Hisobot faqat `profile.weeklyDays`dagi 14 kunlik tarixga tayanadi. Eski profillarda tarix boʻlmasligi mumkin. Roʻyxatdan oʻtgandan keyingi qaytish, 30 kunlik natija va sahifadan darsga oʻtish ulushini bu maʼlumotdan aniqlab boʻlmaydi.
