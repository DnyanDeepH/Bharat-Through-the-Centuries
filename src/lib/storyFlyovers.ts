export interface StoryFlyoverStop {
  id: string;
  eventId: string;
  yearCeiling: number;
  titleEn: string;
  titleHi: string;
  captionEn: string;
  captionHi: string;
  sourceCredit: string;
  sourceId: string;
  focusLng: number;
  focusLat: number;
  zoom2d: number;
  camera3dDist: number;
}

/**
 * Curated 8-stop cartographic Story Flyover synchronized seamlessly across
 * the 2D Natural Earth SVG Atlas and 3D Three.js Topographic Relief.
 * Every stop is anchored to a verified published event in src/data/events.json.
 */
export const STORY_FLYOVER_STOPS: StoryFlyoverStop[] = [
  {
    id: 'flyover-debal-711',
    eventId: 'sindh-debal-711',
    yearCeiling: 715,
    titleEn: 'I. Debal & Sindh (711–712 CE)',
    titleHi: 'I. देबल एवं सिंध (711–712 ई.)',
    captionEn:
      'The Umayyad frontier campaign captures the port of Debal and Brahmanabad along the lower Indus.',
    captionHi:
      'उमय्यद अभियान ने निचली सिंधु के बंदरगाह देबल और ब्राह्मणाबाद पर अधिकार किया।',
    sourceCredit: 'Al-Baladhuri, Futuh al-Buldan (c. 869 CE)',
    sourceId: 'al-baladhuri',
    focusLng: 68.1,
    focusLat: 24.8,
    zoom2d: 1.9,
    camera3dDist: 6.2,
  },
  {
    id: 'flyover-somnath-1026',
    eventId: 'somnath-1026',
    yearCeiling: 1030,
    titleEn: 'II. Kangra to Somnath (1009–1026 CE)',
    titleHi: 'II. कांगड़ा से सोमनाथ (1009–1026 ई.)',
    captionEn:
      'Ghaznavid columns cross the NW passes into Kangra (1009) and Saurashtra’s coastal Somnath shrine (1026).',
    captionHi:
      'गजनवी सेनाएँ उत्तर-पश्चिमी दर्रों से कांगड़ा (1009) और सौराष्ट्र के सोमनाथ मंदिर (1026) तक पहुँचीं।',
    sourceCredit: 'Al-Biruni, Indica (c. 1030 CE)',
    sourceId: 'al-biruni',
    focusLng: 70.4,
    focusLat: 21.1,
    zoom2d: 1.95,
    camera3dDist: 6.4,
  },
  {
    id: 'flyover-nalanda-1193',
    eventId: 'nalanda-odantapuri-1193',
    yearCeiling: 1205,
    titleEn: 'III. Nalanda & Magadha (c. 1193 CE)',
    titleHi: 'III. नालंदा एवं मगध (ल. 1193 ई.)',
    captionEn:
      'Bakhtiyar Khalji’s raid devastates fortified monastic universities across Bihar along the Gangetic road.',
    captionHi:
      'बख्तियार खिलजी के आक्रमण से बिहार के प्रमुख बौद्ध-हिंदू मठ एवं विश्वविद्यालय नष्ट हुए।',
    sourceCredit: 'Minhaj-i-Siraj, Tabaqat-i-Nasiri (1260 CE)',
    sourceId: 'minhaj-tabaqat',
    focusLng: 85.4,
    focusLat: 25.15,
    zoom2d: 2.0,
    camera3dDist: 6.0,
  },
  {
    id: 'flyover-south-1310',
    eventId: 'malik-kafur-south-1310',
    yearCeiling: 1315,
    titleEn: 'IV. Srirangam & Madurai (1310–1311 CE)',
    titleHi: 'IV. श्रीरंगम एवं मदुरै (1310–1311 ई.)',
    captionEn:
      'Malik Kafur’s rapid southern column reaches Chidambaram, Srirangam, and Pandya Madurai.',
    captionHi:
      'मलिक काफूर का दक्षिण अभियान चिदंबरम, श्रीरंगम और मदुरै के पांड्य मंदिर नगरों तक पहुँचा।',
    sourceCredit: 'Amir Khusrau, Khaza’in al-Futuh (1311 CE)',
    sourceId: 'amir-khusrau-khazain',
    focusLng: 78.69,
    focusLat: 11.1,
    zoom2d: 2.1,
    camera3dDist: 5.9,
  },
  {
    id: 'flyover-hampi-1565',
    eventId: 'vijayanagara-talikota-1565',
    yearCeiling: 1570,
    titleEn: 'V. Vijayanagara & Puri (1565–1568 CE)',
    titleHi: 'V. विजयनगर एवं पुरी (1565–1568 ई.)',
    captionEn:
      'Following Talikota (1565), Hampi is sacked and abandoned; in 1568 Bengal forces raid Puri Jagannath.',
    captionHi:
      'तालीकोटा (1565) के बाद हम्पी उजड़ा; 1568 में बंगाल सल्तनत की सेना पुरी जगन्नाथ तक पहुँची।',
    sourceCredit: 'Ferishta (c. 1611) · Eaton & Wagoner (2014)',
    sourceId: 'ferishta',
    focusLng: 76.46,
    focusLat: 15.34,
    zoom2d: 2.0,
    camera3dDist: 6.0,
  },
  {
    id: 'flyover-kashi-1669',
    eventId: 'aurangzeb-kashi-mathura-1669',
    yearCeiling: 1680,
    titleEn: 'VI. Kashi & Mathura (1669–1679 CE)',
    titleHi: 'VI. काशी एवं मथुरा (1669–1679 ई.)',
    captionEn:
      'Imperial akhbarat record Aurangzeb’s 1669 temple orders at Banaras and Mathura, followed by jizya in 1679.',
    captionHi:
      'राजकीय अख़बारात में औरंगज़ेब के 1669 के काशी व मथुरा आदेश और 1679 के जज़िया का उल्लेख है।',
    sourceCredit: 'Saqi Mustad Khan, Maasir-i-Alamgiri (1710 CE)',
    sourceId: 'maasir-i-alamgiri',
    focusLng: 82.97,
    focusLat: 25.31,
    zoom2d: 2.0,
    camera3dDist: 5.9,
  },
  {
    id: 'flyover-sringeri-1791',
    eventId: 'tipu-sringeri-contextual-1791',
    yearCeiling: 1795,
    titleEn: 'VII. Sringeri Balance Record (1791–1793 CE)',
    titleHi: 'VII. शृंगेरी संतुलन अभिलेख (1791–1793 ई.)',
    captionEn:
      'Paired with Malabar coercion (1784–90), Tipu’s Kannada letters fund Goddess Sharada’s restoration at Sringeri.',
    captionHi:
      'मालाबार अभियानों (1784–90) के साथ, टीपू के कन्नड़ पत्र शृंगेरी शारदा पीठ के पुनर्निर्माण अनुदान दर्शाते हैं।',
    sourceCredit: 'Sringeri Matha Sanads (ed. B. L. Rice, 1916)',
    sourceId: 'tipu-sringeri-letters',
    focusLng: 75.25,
    focusLat: 13.42,
    zoom2d: 2.1,
    camera3dDist: 5.8,
  },
  {
    id: 'flyover-modern-1990',
    eventId: 'kashmiri-pandit-exodus-1990',
    yearCeiling: 2025,
    titleEn: 'VIII. Partition to Kashmir (1947–1990 CE)',
    titleHi: 'VIII. विभाजन से कश्मीर (1947–1990 ई.)',
    captionEn:
      'Modern archival commissions document Partition displacement, 1950/1971 East Bengal flights, and the 1990 Kashmiri Pandit exodus.',
    captionHi:
      'आधुनिक आयोग विभाजन विस्थापन, 1950/1971 पूर्वी बंगाल पलायन और 1990 कश्मीरी पंडित पलायन दर्ज करते हैं।',
    sourceCredit: 'NHRC India & Relief Commissioner J&K (1990–1999)',
    sourceId: 'kashmir-1990-records',
    focusLng: 74.8,
    focusLat: 34.08,
    zoom2d: 2.0,
    camera3dDist: 6.2,
  },
];
