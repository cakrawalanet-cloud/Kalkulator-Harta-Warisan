export interface GlossaryTerm {
  term: string;
  arab: string;
  cat: 'harta' | 'ahli_waris' | 'kaidah';
  literal: string;
  meaning: string;
}

export const GLOSSARY_TERMS: GlossaryTerm[] = [
  {
    term: 'Faraid',
    arab: 'الفَرَائِض',
    cat: 'kaidah',
    literal: 'Ketentuan-ketentuan / bagian yang telah dipastikan (jamak dari faridhah).',
    meaning:
      "Ilmu fikih yang membahas tata cara pembagian harta warisan sesuai ketetapan Al-Qur'an, Sunnah, dan ijtihad ulama.",
  },
  {
    term: 'Tirkah',
    arab: 'التَّرِكَة',
    cat: 'harta',
    literal: 'Peninggalan atau sesuatu yang ditinggalkan.',
    meaning:
      'Seluruh harta benda (bergerak maupun tidak bergerak) dan hak milik yang ditinggalkan oleh pewaris setelah wafat.',
  },
  {
    term: 'Al-Muwarrits',
    arab: 'المُوَرِّث',
    cat: 'ahli_waris',
    literal: 'Orang yang mewariskan.',
    meaning: 'Pewaris, yaitu orang yang telah meninggal dunia dan meninggalkan harta peninggalan.',
  },
  {
    term: 'Al-Warits / Al-Waritsun',
    arab: 'الوَارِث / الوَارِثُوْن',
    cat: 'ahli_waris',
    literal: 'Orang yang mewarisi / para penerima waris.',
    meaning:
      'Ahli waris yang berhak menerima bagian harta warisan karena hubungan darah (nasab) atau pernikahan yang sah.',
  },
  {
    term: "Huquq Muta'alliqah bit-Tirkah",
    arab: 'حُقُوْقٌ مُتَعَلِّقَةٌ بِالتَّرِكَةِ',
    cat: 'harta',
    literal: 'Hak-hak yang berkaitan dengan harta peninggalan.',
    meaning:
      'Kewajiban yang wajib diselesaikan terlebih dahulu sebelum harta dibagi kepada ahli waris (biaya jenazah, utang, dan wasiat).',
  },
  {
    term: 'Tajhizul Janazah',
    arab: 'تَجْهِيْزُ الجَنَازَة',
    cat: 'harta',
    literal: 'Menyiapkan dan mengurus jenazah.',
    meaning:
      'Biaya pengurusan jenazah secara wajar (memandikan, mengafani, menyalatkan, hingga memakamkan) yang diambil dari harta peninggalan.',
  },
  {
    term: 'Duyun (Dayn)',
    arab: 'الدُّيُوْن (الدَّيْن)',
    cat: 'harta',
    literal: 'Utang-utang (tanggungan).',
    meaning:
      'Seluruh utang pewaris, baik kepada Allah (zakat, nazar, kafarat) maupun kepada sesama manusia, yang wajib dilunasi sebelum warisan dibagi.',
  },
  {
    term: 'Washiyyah',
    arab: 'الوَصِيَّة',
    cat: 'harta',
    literal: 'Pesan, amanat, atau pemberian setelah wafat.',
    meaning:
      'Pesan pemberian harta dari pewaris kepada pihak selain ahli waris; dibatasi maksimal 1/3 dari sisa harta setelah utang, kecuali disetujui semua ahli waris.',
  },
  {
    term: 'Fardh',
    arab: 'الفَرْض',
    cat: 'kaidah',
    literal: 'Ketetapan atau kadar bagian yang pasti.',
    meaning:
      'Bagian warisan dengan pecahan tertentu yang telah ditetapkan syariat (1/2, 1/4, 1/8, 2/3, 1/3, atau 1/6).',
  },
  {
    term: 'Ashabul Furudh',
    arab: 'أَصْحَابُ الفُرُوْض',
    cat: 'ahli_waris',
    literal: 'Para pemilik bagian yang telah ditentukan.',
    meaning:
      "Golongan ahli waris yang menerima bagian pecahan tetap (fardh) sesuai ketetapan Al-Qur'an dan Sunnah.",
  },
  {
    term: 'Ashabah',
    arab: 'العَصَبَة',
    cat: 'ahli_waris',
    literal: 'Penguat / kerabat dari garis ayah.',
    meaning:
      'Ahli waris yang mengambil seluruh sisa harta setelah bagian Ashabul Furudh dikeluarkan, atau seluruh harta jika tidak ada Ashabul Furudh.',
  },
  {
    term: 'Ashabah bin-Nafs',
    arab: 'عَصَبَةٌ بِالنَّفْس',
    cat: 'ahli_waris',
    literal: 'Ashabah dengan dirinya sendiri.',
    meaning:
      'Ahli waris laki-laki yang berhak mengambil sisa harta secara mandiri tanpa bergantung pada pihak lain (misal Anak Laki-laki, Ayah, Saudara Laki-laki Sekandung).',
  },
  {
    term: 'Ashabah bil-Ghair',
    arab: 'عَصَبَةٌ بِالغَيْر',
    cat: 'ahli_waris',
    literal: 'Ashabah karena adanya pihak lain.',
    meaning:
      'Ahli waris perempuan yang menjadi ashabah karena ditarik oleh saudara laki-lakinya yang sederajat (misal Anak Perempuan bersama Anak Laki-laki).',
  },
  {
    term: "Ashabah ma'al-Ghair",
    arab: 'عَصَبَةٌ مَعَ الغَيْر',
    cat: 'ahli_waris',
    literal: 'Ashabah bersama pihak lain.',
    meaning:
      'Saudari perempuan sekandung atau sebapak yang mengambil sisa harta ketika mewarisi bersama anak perempuan atau cucu perempuan.',
  },
  {
    term: "Furu' / Far'ul Warits",
    arab: 'الفُرُوْع / فَرْعُ الوَارِث',
    cat: 'ahli_waris',
    literal: 'Cabang-cabang / cabang ahli waris.',
    meaning:
      'Garis keturunan ke bawah dari pewaris, meliputi anak laki-laki, anak perempuan, serta cucu dari anak laki-laki.',
  },
  {
    term: 'Ushul',
    arab: 'الأُصُوْل',
    cat: 'ahli_waris',
    literal: 'Pokok-pokok / akar asal-usul.',
    meaning:
      'Garis leluhur ke atas dari pewaris, meliputi ayah, ibu, kakek shahih (ayah dari ayah), dan nenek shahihah.',
  },
  {
    term: 'Hawasyi',
    arab: 'الحَوَاشِي',
    cat: 'ahli_waris',
    literal: 'Sisi-sisi atau kerabat menyamping.',
    meaning:
      'Kerabat ke samping dari pewaris, seperti saudara/saudari (sekandung, sebapak, seibu), keponakan, dan paman.',
  },
  {
    term: 'Hijab & Mahjub',
    arab: 'الحَجْبُ وَالمَحْجُوْب',
    cat: 'kaidah',
    literal: 'Penghalangan (hijab) dan yang terhalang (mahjub).',
    meaning:
      'Terhalangnya hak waris seseorang (gugur seluruhnya atau berkurang bagiannya) karena adanya ahli waris lain yang lebih dekat derajatnya.',
  },
  {
    term: "Ashlul Mas'alah",
    arab: 'أَصْلُ المَسْأَلَة',
    cat: 'kaidah',
    literal: 'Pokok masalah / penyebut dasar.',
    meaning:
      'Bilangan bulat terkecil (KPK dari penyebut pecahan ahli waris) yang digunakan sebagai dasar pembagian agar setiap bagian bulat.',
  },
  {
    term: "'Adilah",
    arab: 'عَادِلَة',
    cat: 'kaidah',
    literal: 'Seimbang / adil / pas.',
    meaning:
      'Kondisi perhitungan ketika jumlah seluruh bagian Ashabul Furudh tepat sama dengan 1 harta utuh (tidak kurang dan tidak lebih).',
  },
  {
    term: "'Aul",
    arab: 'العَوْل',
    cat: 'kaidah',
    literal: 'Bertambah / naik / melampaui batas.',
    meaning:
      'Kaidah ketika jumlah pecahan Ashabul Furudh melebihi 1 harta utuh, sehingga Asal Masalah dinaikkan agar semua penerima dikurangi secara proporsional.',
  },
  {
    term: 'Radd',
    arab: 'الرَّدّ',
    cat: 'kaidah',
    literal: 'Mengembalikan.',
    meaning:
      'Pengembalian sisa harta kepada Ashabul Furudh nasab (selain suami/istri) secara proporsional ketika masih ada sisa dan tidak ada Ashabah.',
  },
  {
    term: 'Gharawain (Umariyatain)',
    arab: 'الغَرَّاوَيْن / العُمَرِيَّتَيْن',
    cat: 'kaidah',
    literal: 'Dua masalah yang cemerlang / dua ketetapan Umar.',
    meaning:
      'Kasus khusus (Pasangan + Ibu + Ayah) di mana Ibu mendapat 1/3 dari sisa harta setelah bagian pasangan, sehingga bagian Ayah tetap 2x bagian Ibu.',
  },
  {
    term: 'Musytarakah (Himariyah)',
    arab: 'المُشْتَرَكَة / الحِمَارِيَّة',
    cat: 'kaidah',
    literal: 'Yang berserikat / bersekutu.',
    meaning:
      "Kaidah khusus Mazhab Syafi'i ketika Suami (1/2), Ibu (1/6), 2+ Saudara Seibu (1/3), dan Saudara Sekandung berkumpul; Saudara Sekandung ikut berbagi rata dalam 1/3.",
  },
  {
    term: 'Akdariyah',
    arab: 'الأَكْدَرِيَّة',
    cat: 'kaidah',
    literal: 'Masalah yang mengeruhkan (keluar dari pola umum).',
    meaning:
      "Kasus khusus Mazhab Syafi'i (Suami + Ibu + Kakek + 1 Saudari Sekandung/Sebapak) yang diselesaikan dengan menggabung bagian Kakek & Saudari lalu dibagi 2:1 (Asal Masalah 27).",
  },
  {
    term: 'Al-Jadd wal-Ikhwah',
    arab: 'الجَدُّ وَالإِخْوَة',
    cat: 'kaidah',
    literal: 'Kakek dan saudara-saudara.',
    meaning:
      "Kaidah Mazhab Syafi'i bahwa Kakek tidak menghijab saudara sekandung/sebapak, melainkan Kakek memilih bagian terbaik antara Muqasamah (berbagi), 1/3 sisa, atau 1/6 harta.",
  },
];
