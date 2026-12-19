export type MiniaturePlateKey =
  | 'hero_bharat'
  | 'early_medieval'
  | 'sultanate_monastic'
  | 'mughal_riverfront'
  | 'colonial_company'
  | 'partition_memory';

export interface MiniaturePlateMeta {
  key: MiniaturePlateKey;
  src: string;
  figureNumber: string;
  titleEn: string;
  titleHi: string;
  captionEn: string;
  captionHi: string;
  schoolNote: string;
  fallbackGradient: string;
}

export const MINIATURE_PLATES: Record<MiniaturePlateKey, MiniaturePlateMeta> = {
  hero_bharat: {
    key: 'hero_bharat',
    src: '/src/assets/images/hero_bharat_miniature_1795945730676.jpg',
    figureNumber: 'Folio I',
    titleEn: 'Undivided Bharat: Sacred Rivers & Architectural Horizons',
    titleHi: 'अविभाजित भारत: पावन नदियाँ एवं स्थापत्य क्षितिज',
    captionEn:
      'Illuminated panoramic folio depicting the Himavat ranges, Sapta-Sindhu and Ganga basins, and classical Nagara and Dravida temple traditions.',
    captionHi:
      'हिमवत पर्वतमाला, सप्त-सिंधु एवं गंगा घाटी तथा शास्त्रीय नागर व द्रविड़ मंदिर परंपराओं का लघुचित्र।',
    schoolNote: 'Classical Pahari & Rajput manuscript illumination style',
    fallbackGradient: 'from-[#EFE6D5] via-[#DFCFAE] to-[#C8B28E]',
  },
  early_medieval: {
    key: 'early_medieval',
    src: '/src/assets/images/plate_early_medieval_1795945731134.jpg',
    figureNumber: 'Plate II',
    titleEn: 'Western Coastal Sanctuary & Early Medieval Horizons (700–1192 CE)',
    titleHi: 'पश्चिमी तटीय देवालय एवं प्रारंभिक मध्यकालीन क्षितिज (700–1192 ई.)',
    captionEn:
      'Classical Nagara sandstone architecture along the western coast (Prabhas Patan & Saurashtra), illuminated in mineral ochre and lapis lazuli.',
    captionHi:
      'सौराष्ट्र व प्रभास पाटन की शास्त्रीय नागर पाषाण वास्तुकला का खनिज रंगों में लघुचित्र।',
    schoolNote: 'Western Indian & Rajput folio tradition',
    fallbackGradient: 'from-[#F1E2CA] via-[#D8B480] to-[#9B724A]',
  },
  sultanate_monastic: {
    key: 'sultanate_monastic',
    src: '/src/assets/images/plate_sultanate_monastic_1795945732823.jpg',
    figureNumber: 'Plate III',
    titleEn: 'Monastic Universities, Palm-Leaf Archives & Himalayan Courtyards (1192–1526 CE)',
    titleHi: 'महाविहार, ताड़पत्र पांडुलिपियाँ एवं हिमालयी प्रांगण (1192–1526 ई.)',
    captionEn:
      'Study of eastern monastic courtyards (Nalanda, Vikramshila) and Kashmiri stone arcades preserving pothi manuscript scholarship.',
    captionHi:
      'नालंदा, विक्रमशिला के शिक्षण प्रांगण एवं कश्मीरी पाषाण वास्तुकला में पांडुलिपि परंपरा।',
    schoolNote: 'Pahari & northern manuscript illumination style',
    fallbackGradient: 'from-[#EDE6DA] via-[#CFC3B0] to-[#9C8D79]',
  },
  mughal_riverfront: {
    key: 'mughal_riverfront',
    src: '/src/assets/images/plate_mughal_riverfront_1795945734460.jpg',
    figureNumber: 'Plate IV',
    titleEn: 'Sacred Riverfront Ghats & Imperial Chronicles (1510–1761 CE)',
    titleHi: 'पावन नदी घाट एवं राजकीय अभिलेख (1510–1761 ई.)',
    captionEn:
      'Twilight study of Gangetic riverfront ghats (Kashi & Mathura) framed in mineral terracotta, lapis indigo, and antique gold leaf.',
    captionHi:
      'काशी व मथुरा के संध्याकालीन घाटों एवं शास्त्रीय शिखरों का स्वर्ण-सज्जित लघुचित्र।',
    schoolNote: 'Rajasthani-Mughal court folio style',
    fallbackGradient: 'from-[#E8DFD1] via-[#C3AF93] to-[#7D6854]',
  },
  colonial_company: {
    key: 'colonial_company',
    src: '/src/assets/images/plate_colonial_company_1795945736012.jpg',
    figureNumber: 'Plate V',
    titleEn: 'Agrarian Plains, Artisans & Colonial Administration (1757–1947 CE)',
    titleHi: 'कृषि मैदान, शिल्पकार एवं औपनिवेशिक प्रशासन (1757–1947 ई.)',
    captionEn:
      'Company-School documentary folio of Bengal river ports, handloom weavers, and agrarian plains under East India Company and Crown rule.',
    captionHi:
      'ईस्ट इंडिया कंपनी व ब्रिटिश क्राउन काल के बंगाल नदी बंदरगाहों, बुनकरों व ग्रामीण मैदानों का दस्तावेज़ी चित्रण।',
    schoolNote: '18th–19th century Company-School watercolor & gouache',
    fallbackGradient: 'from-[#ECE7DD] via-[#CFC7B7] to-[#968E7E]',
  },
  partition_memory: {
    key: 'partition_memory',
    src: '/src/assets/images/plate_partition_memory_1795945733908.jpg',
    figureNumber: 'Plate VI',
    titleEn: 'Partition Horizons, Displacement & Cultural Continuity (1946–Present)',
    titleHi: 'विभाजन क्षितिज, विस्थापन एवं सांस्कृतिक निरंतरता (1946–वर्तमान)',
    captionEn:
      'Modern Bengal-School inspired miniature depicting river-crossing migrations at dusk alongside a lit stone shrine of cultural remembrance.',
    captionHi:
      'गोधूलि वेला में नदी पार करते विस्थापित परिवार एवं सांस्कृतिक स्मृति के प्रतीक प्रज्वलित देवालय दीप।',
    schoolNote: 'Bengal School & Pahari archival miniature style',
    fallbackGradient: 'from-[#E3DFD8] via-[#B4ABA1] to-[#6E6760]',
  },
};

const ERA_TO_PLATE: Record<string, MiniaturePlateKey> = {
  'early-arab-ghaznavid': 'early_medieval',
  'delhi-regional-sultanates': 'sultanate_monastic',
  'portuguese-goa': 'mughal_riverfront',
  'mughal-empire': 'mughal_riverfront',
  'late-mughal-afghan': 'mughal_riverfront',
  'british-eic': 'colonial_company',
  'british-crown': 'colonial_company',
  'partition-post-independence': 'partition_memory',
  'contemporary-period': 'partition_memory',
};

export function getPlateForEra(eraId: string): MiniaturePlateMeta {
  const key = ERA_TO_PLATE[eraId] ?? 'hero_bharat';
  return MINIATURE_PLATES[key];
}

export function getPlateByKey(key: MiniaturePlateKey): MiniaturePlateMeta {
  return MINIATURE_PLATES[key];
}
