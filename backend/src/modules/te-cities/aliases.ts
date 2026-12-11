// Neighbourhood names people write in addresses that Trans Express files
// under a numbered Colombo zone. Shown under the zone in the checkout picker
// and searchable, so "Havelock City" finds Colombo 05.
// Keyed by Trans Express city id. Areas with their own Trans Express entry
// (Grandpass, Kotahena, Narahenpita, Slave Island, Panchikawatta) are left
// out so they are not offered twice.
export const TE_CITY_ALIASES: Record<number, string[]> = {
  864: ["Fort", "00100"],
  865: ["Union Place", "Kompannavidiya", "00200"],
  866: ["Kollupitiya", "Colpetty", "00300"],
  867: ["Bambalapitiya", "00400"],
  868: ["Havelock Town", "Havelock City", "Kirulapone North", "Park Road", "00500"],
  869: ["Wellawatte", "Pamankada", "Kirulapone", "00600"],
  870: ["Cinnamon Gardens", "Kurunduwatte", "Barnes Place", "00700"],
  871: ["Borella", "Kanatte", "00800"],
  872: ["Dematagoda", "00900"],
  873: ["Maradana", "Maligawatte", "Ashokarama", "01000"],
  874: ["Pettah", "01100"],
  875: ["Hulftsdorp", "Aluthkade", "01200"],
  876: ["Bloemendhal", "Kochchikade", "01300"],
  877: ["Grandpass North", "01400"],
  878: ["Mutwal", "Modara", "Mattakkuliya", "Madampitiya", "01500"],
}
