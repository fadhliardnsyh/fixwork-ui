export type NationalHoliday = { date: string; name: string }

// Verified national holidays from the annual SKB 3 Menteri. Cuti bersama is intentionally excluded.
// 2025 (including the August amendment): https://www.kemenkopmk.go.id/sites/default/files/artikel/2025-08/SKB%20Perubahan%20Libur%20Nasional%20dan%20Cuti%20Bersama%20Tahun%202025.pdf
// 2026: https://www2.kemenkopmk.go.id/sites/default/files/pengumuman/2025-09/SKB%20Libur%20Nasional%20dan%20Cuti%20Bersama%20Tahun%202026.pdf
// 2027: https://data-jdih.menpan.go.id/dokumen/2026skb002.pdf
export const nationalHolidaysByYear: Record<number, readonly NationalHoliday[]> = {
  2025: [
    { date: '2025-01-01', name: 'Tahun Baru 2025 Masehi' },
    { date: '2025-01-27', name: 'Isra Mikraj Nabi Muhammad S.A.W.' },
    { date: '2025-01-29', name: 'Tahun Baru Imlek 2576 Kongzili' },
    { date: '2025-03-29', name: 'Hari Suci Nyepi (Tahun Baru Saka 1947)' },
    { date: '2025-03-31', name: 'Idul Fitri 1446 Hijriah' },
    { date: '2025-04-01', name: 'Idul Fitri 1446 Hijriah' },
    { date: '2025-04-18', name: 'Wafat Yesus Kristus' },
    { date: '2025-04-20', name: 'Kebangkitan Yesus Kristus (Paskah)' },
    { date: '2025-05-01', name: 'Hari Buruh Internasional' },
    { date: '2025-05-12', name: 'Hari Raya Waisak 2569 BE' },
    { date: '2025-05-29', name: 'Kenaikan Yesus Kristus' },
    { date: '2025-06-01', name: 'Hari Lahir Pancasila' },
    { date: '2025-06-06', name: 'Idul Adha 1446 Hijriah' },
    { date: '2025-06-27', name: '1 Muharam Tahun Baru Islam 1447 Hijriah' },
    { date: '2025-08-17', name: 'Proklamasi Kemerdekaan' },
    { date: '2025-09-05', name: 'Maulid Nabi Muhammad S.A.W.' },
    { date: '2025-12-25', name: 'Kelahiran Yesus Kristus' },
  ],
  2026: [
    { date: '2026-01-01', name: 'Tahun Baru 2026 Masehi' },
    { date: '2026-01-16', name: 'Isra Mikraj Nabi Muhammad S.A.W.' },
    { date: '2026-02-17', name: 'Tahun Baru Imlek 2577 Kongzili' },
    { date: '2026-03-19', name: 'Hari Suci Nyepi (Tahun Baru Saka 1948)' },
    { date: '2026-03-21', name: 'Idul Fitri 1447 Hijriah' },
    { date: '2026-03-22', name: 'Idul Fitri 1447 Hijriah' },
    { date: '2026-04-03', name: 'Wafat Yesus Kristus' },
    { date: '2026-04-05', name: 'Kebangkitan Yesus Kristus (Paskah)' },
    { date: '2026-05-01', name: 'Hari Buruh Internasional' },
    { date: '2026-05-14', name: 'Kenaikan Yesus Kristus' },
    { date: '2026-05-27', name: 'Idul Adha 1447 Hijriah' },
    { date: '2026-05-31', name: 'Hari Raya Waisak 2570 BE' },
    { date: '2026-06-01', name: 'Hari Lahir Pancasila' },
    { date: '2026-06-16', name: '1 Muharam Tahun Baru Islam 1448 Hijriah' },
    { date: '2026-08-17', name: 'Proklamasi Kemerdekaan' },
    { date: '2026-08-25', name: 'Maulid Nabi Muhammad S.A.W.' },
    { date: '2026-12-25', name: 'Kelahiran Yesus Kristus' },
  ],
  2027: [
    { date: '2027-01-01', name: 'Tahun Baru 2027 Masehi' },
    { date: '2027-01-05', name: 'Isra Mikraj Nabi Muhammad S.A.W. 1448 Hijriah' },
    { date: '2027-02-06', name: 'Tahun Baru Imlek 2578 Kongzili' },
    { date: '2027-03-08', name: 'Hari Suci Nyepi (Tahun Baru Saka 1949)' },
    { date: '2027-03-10', name: 'Idul Fitri 1448 Hijriah' },
    { date: '2027-03-11', name: 'Idul Fitri 1448 Hijriah' },
    { date: '2027-03-26', name: 'Wafat Yesus Kristus' },
    { date: '2027-03-28', name: 'Kebangkitan Yesus Kristus (Paskah)' },
    { date: '2027-05-01', name: 'Hari Buruh Internasional' },
    { date: '2027-05-06', name: 'Kenaikan Yesus Kristus' },
    { date: '2027-05-17', name: 'Idul Adha 1448 Hijriah' },
    { date: '2027-05-20', name: 'Hari Raya Waisak 2571 BE' },
    { date: '2027-06-01', name: 'Hari Lahir Pancasila' },
    { date: '2027-06-06', name: '1 Muharam Tahun Baru Islam 1449 Hijriah' },
    { date: '2027-08-15', name: 'Maulid Nabi Muhammad S.A.W.' },
    { date: '2027-08-17', name: 'Proklamasi Kemerdekaan' },
    { date: '2027-12-25', name: 'Kelahiran Yesus Kristus' },
    { date: '2027-12-26', name: 'Isra Mikraj Nabi Muhammad S.A.W. 1449 Hijriah' },
  ],
}

export const getNationalHolidaysForDate = (date: string) => nationalHolidaysByYear[Number(date.slice(0, 4))]?.filter((holiday) => holiday.date === date) ?? []
export const hasNationalHolidayYear = (year: number) => Object.prototype.hasOwnProperty.call(nationalHolidaysByYear, year)
