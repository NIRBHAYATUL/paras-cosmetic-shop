import type { CategoryId, Product } from "../types";

type RawSeed = [
  name: string,
  brand: string,
  category: CategoryId,
  unit: string,
  salesPrice: number,
  purchasePrice: number,
  stock: number,
  lowThreshold: number,
  opts?: {
    fastMoving?: boolean;
    allowHalf?: boolean;
    expiryDays?: number;
    aliases?: string[];
  }
];

function futureYmd(daysFromNow: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

const RAW_CATALOGUE: RawSeed[] = [
  // ================= KIRANA (26) =================
  ["Aashirvaad Atta 5kg", "Aashirvaad", "Kirana", "pack", 245, 210, 8, 3, { expiryDays: 68, aliases: ["atta", "aata", "gehu atta", "5 kilo atta", "आटा"] }],
  ["Aashirvaad Atta 1kg", "Aashirvaad", "Kirana", "kg", 52, 43, 18, 5, { fastMoving: true, expiryDays: 62, aliases: ["atta", "aata", "1kg atta", "आटा"] }],
  ["Khula Atta", "Local Chakki", "Kirana", "kg", 36, 30, 42, 10, { allowHalf: true, aliases: ["khula atta", "gehu aata", "loose atta"] }],
  ["Arwa Chawal", "Local Mill", "Kirana", "kg", 48, 39, 55, 12, { allowHalf: true, aliases: ["chawal", "rice", "arwa", "चावल"] }],
  ["Usna Chawal", "Local Mill", "Kirana", "kg", 44, 36, 48, 12, { allowHalf: true, aliases: ["usna chawal", "parboiled rice", "चावल"] }],
  ["India Gate Basmati 1kg", "India Gate", "Kirana", "kg", 118, 96, 12, 4, { expiryDays: 140, aliases: ["basmati", "pulao chawal"] }],
  ["Toor Dal (Arhar)", "Loose", "Kirana", "kg", 155, 128, 22, 6, { allowHalf: true, aliases: ["arhar dal", "toor dal", "rahar dal", "दाल"] }],
  ["Masoor Dal", "Loose", "Kirana", "kg", 102, 84, 19, 6, { allowHalf: true, aliases: ["masoor dal", "lal dal", "दाल"] }],
  ["Moong Dal", "Loose", "Kirana", "kg", 125, 102, 14, 5, { allowHalf: true, aliases: ["moong dal", "pila dal"] }],
  ["Chana Dal", "Loose", "Kirana", "kg", 96, 78, 16, 5, { allowHalf: true, aliases: ["chana dal"] }],
  ["Cheeni (Sugar)", "Loose", "Kirana", "kg", 46, 40, 38, 10, { fastMoving: true, allowHalf: true, aliases: ["cheeni", "chini", "sugar", "shakkar", "चीनी"] }],
  ["Tata Salt 1kg", "Tata", "Kirana", "pack", 28, 23, 28, 8, { fastMoving: true, aliases: ["namak", "salt", "tata namak", "नमक"] }],
  ["Sendha Namak 500g", "Local", "Kirana", "pack", 30, 22, 9, 4, { aliases: ["sendha namak", "vrat namak"] }],
  ["Chana Sattu 500g", "Bihari Fresh", "Kirana", "pack", 65, 50, 15, 5, { expiryDays: 42, aliases: ["sattu", "chana sattu", "सत्तू"] }],
  ["Besan 500g", "Rajdhani", "Kirana", "pack", 58, 46, 14, 5, { expiryDays: 55, aliases: ["besan", "बेसन"] }],
  ["Maida 500g", "Loose", "Kirana", "pack", 26, 20, 17, 5, { expiryDays: 40, aliases: ["maida", "मैदा"] }],
  ["Suji 500g", "Loose", "Kirana", "pack", 28, 22, 15, 5, { expiryDays: 45, aliases: ["suji", "rava", "सूजी"] }],
  ["Chuda (Poha) 500g", "Local", "Kirana", "pack", 32, 25, 16, 5, { allowHalf: true, aliases: ["chuda", "chura", "poha", "चूड़ा"] }],
  ["Murmura (Lai)", "Local", "Kirana", "pack", 22, 16, 12, 4, { aliases: ["murmura", "lai", "mudhi"] }],
  ["Kala Chana", "Loose", "Kirana", "kg", 86, 70, 18, 5, { allowHalf: true, aliases: ["chana", "kala chana"] }],
  ["Kabuli Chana", "Loose", "Kirana", "kg", 145, 118, 7, 3, { allowHalf: true, aliases: ["kabuli chana", "chhole"] }],
  ["Rajma", "Loose", "Kirana", "kg", 150, 122, 6, 3, { allowHalf: true, aliases: ["rajma"] }],
  ["Nutrela Soya Chunks 200g", "Nutrela", "Kirana", "pack", 52, 41, 13, 4, { expiryDays: 90, aliases: ["soyabean", "soya badi", "nutrela"] }],
  ["Gud (Jaggery) 1kg", "Desi", "Kirana", "kg", 62, 48, 11, 4, { allowHalf: true, aliases: ["gud", "gur", "meetha", "गुड़"] }],
  ["Lijjat Papad 200g", "Lijjat", "Kirana", "pack", 75, 60, 8, 3, { expiryDays: 19, aliases: ["papad", "lijjat"] }],
  ["Sabudana 500g", "Loose", "Kirana", "pack", 48, 38, 9, 3, { expiryDays: 110, aliases: ["sabudana"] }],

  // ================= CHAI & SNACKS (22) =================
  ["Red Label Chai 250g", "Brooke Bond", "Chai", "pack", 145, 122, 11, 4, { expiryDays: 180, aliases: ["red label", "chai patti", "चाय"] }],
  ["Tata Tea Gold 250g", "Tata Tea", "Chai", "pack", 160, 134, 9, 3, { expiryDays: 180, aliases: ["tata tea", "chai"] }],
  ["Taaza Chai 100g", "Brooke Bond", "Chai", "pack", 35, 28, 22, 6, { expiryDays: 150, aliases: ["taaza", "chai 35", "चाय पत्ती"] }],
  ["Chai Patti ₹10 Packet", "Tata Tea", "Chai", "pack", 10, 8, 45, 12, { fastMoving: true, expiryDays: 120, aliases: ["chai patti 10", "das wali chai", "choti chai", "चाय"] }],
  ["Nescafe ₹2 Sachet", "Nescafe", "Chai", "pack", 2, 1.5, 80, 20, { aliases: ["coffee", "nescafe", "2 wali coffee"] }],
  ["Nescafe ₹10 Sachet", "Nescafe", "Chai", "pack", 10, 8, 26, 8, { aliases: ["coffee 10", "nescafe 10"] }],
  ["Parle-G ₹5 Biscuit", "Parle", "Chai", "pack", 5, 4, 65, 18, { fastMoving: true, expiryDays: 100, aliases: ["parle g", "parleg", "5 wala biscuit", "बिस्कुट"] }],
  ["Parle-G ₹10 Biscuit", "Parle", "Chai", "pack", 10, 8, 48, 12, { fastMoving: true, expiryDays: 110, aliases: ["parle g 10", "das wala parle"] }],
  ["Tiger Glucose ₹10", "Britannia", "Chai", "pack", 10, 8, 28, 8, { expiryDays: 95, aliases: ["tiger biscuit", "glucose"] }],
  ["Marie Gold ₹10", "Britannia", "Chai", "pack", 10, 8, 24, 7, { expiryDays: 90, aliases: ["marie", "marie gold"] }],
  ["Good Day Butter ₹10", "Britannia", "Chai", "pack", 10, 8, 30, 8, { expiryDays: 88, aliases: ["good day", "butter biscuit"] }],
  ["Monaco Salted ₹10", "Parle", "Chai", "pack", 10, 8, 20, 6, { expiryDays: 75, aliases: ["monaco", "namkeen biscuit"] }],
  ["Krackjack ₹10", "Parle", "Chai", "pack", 10, 8, 19, 6, { expiryDays: 80, aliases: ["krackjack"] }],
  ["Maggi Noodles ₹14", "Nestle", "Chai", "pack", 14, 11.5, 40, 12, { fastMoving: true, expiryDays: 120, aliases: ["maggi", "maggie", "मैगी", "noodles"] }],
  ["Maggi Noodles ₹7", "Nestle", "Chai", "pack", 7, 5.5, 34, 10, { expiryDays: 115, aliases: ["choti maggi", "maggi 7"] }],
  ["Yippee Noodles ₹14", "Sunfeast", "Chai", "pack", 14, 11, 18, 6, { expiryDays: 110, aliases: ["yippee"] }],
  ["Lays Classic ₹10", "Lays", "Chai", "pack", 10, 8, 26, 8, { expiryDays: 45, aliases: ["lays", "chips", "चिप्स"] }],
  ["Lays Magic Masala ₹20", "Lays", "Chai", "pack", 20, 16, 15, 5, { expiryDays: 45, aliases: ["blue lays", "lays 20"] }],
  ["Kurkure Masala Munch ₹10", "Kurkure", "Chai", "pack", 10, 8, 32, 8, { expiryDays: 55, aliases: ["kurkure", "कुरकुरे"] }],
  ["Haldiram Bhujia ₹10", "Haldiram", "Chai", "pack", 10, 8, 28, 8, { expiryDays: 70, aliases: ["bhujia", "namkeen", "भुजिया"] }],
  ["Haldiram Mixture ₹10", "Haldiram", "Chai", "pack", 10, 8, 22, 6, { expiryDays: 65, aliases: ["mixture", "dalmoth"] }],
  ["Britannia Rusk Toast", "Britannia", "Chai", "pack", 20, 15, 14, 4, { expiryDays: 16, aliases: ["rusk", "toast", "papa toast"] }],

  // ================= COLD DRINK (14) =================
  ["Thums Up 250ml", "Coca-Cola", "Cold drink", "bottle", 20, 16, 24, 8, { expiryDays: 95, aliases: ["thums up", "thumps up", "kala drink"] }],
  ["Thums Up 750ml", "Coca-Cola", "Cold drink", "bottle", 40, 33, 14, 5, { expiryDays: 95, aliases: ["badi thums up", "thums up 40"] }],
  ["Coca-Cola 250ml", "Coca-Cola", "Cold drink", "bottle", 20, 16, 18, 6, { expiryDays: 100, aliases: ["coke", "coca cola"] }],
  ["Sprite 250ml", "Coca-Cola", "Cold drink", "bottle", 20, 16, 22, 6, { expiryDays: 95, aliases: ["sprite", "safed cold drink"] }],
  ["Sprite 750ml", "Coca-Cola", "Cold drink", "bottle", 40, 33, 12, 4, { expiryDays: 95, aliases: ["badi sprite"] }],
  ["Fanta Orange 250ml", "Coca-Cola", "Cold drink", "bottle", 20, 16, 14, 5, { expiryDays: 90, aliases: ["fanta", "orange drink"] }],
  ["Limca 250ml", "Coca-Cola", "Cold drink", "bottle", 20, 16, 11, 4, { expiryDays: 90, aliases: ["limca"] }],
  ["Maaza Mango 150ml", "Coca-Cola", "Cold drink", "pack", 10, 8, 30, 10, { expiryDays: 75, aliases: ["maaza", "aam juice", "frooti"] }],
  ["Maaza Mango 600ml", "Coca-Cola", "Cold drink", "bottle", 40, 32, 10, 4, { expiryDays: 75, aliases: ["badi maaza"] }],
  ["Frooti 125ml Tetra", "Parle Agro", "Cold drink", "pack", 10, 8, 28, 8, { expiryDays: 80, aliases: ["frooti", "fruti"] }],
  ["Sting Energy 250ml", "PepsiCo", "Cold drink", "bottle", 20, 16, 16, 5, { expiryDays: 120, aliases: ["sting", "lal bottle"] }],
  ["Bisleri Paani 1L", "Bisleri", "Cold drink", "bottle", 20, 13, 30, 10, { expiryDays: 180, aliases: ["paani", "water bottle", "bisleri", "पानी"] }],
  ["Glucon-D Regular 100g", "Heinz", "Cold drink", "pack", 40, 32, 8, 3, { expiryDays: 200, aliases: ["glucond", "glucose powder"] }],
  ["Rasna ₹5 Pack", "Rasna", "Cold drink", "pack", 5, 3.8, 36, 10, { expiryDays: 150, aliases: ["rasna", "sharbat"] }],

  // ================= MASALA & OIL (22) =================
  ["Fortune Sarso Tel 1L", "Fortune", "Masala", "bottle", 155, 132, 16, 5, { fastMoving: true, expiryDays: 160, aliases: ["sarso tel", "mustard oil", "fortune oil", "तेल", "सरसों तेल"] }],
  ["Fortune Sarso Tel 500ml", "Fortune", "Masala", "bottle", 80, 68, 19, 6, { expiryDays: 160, aliases: ["aadha litre tel", "500ml oil"] }],
  ["Saloni Sarso Tel 1L", "Saloni", "Masala", "bottle", 148, 126, 12, 4, { expiryDays: 150, aliases: ["saloni tel"] }],
  ["Fortune Refined Oil 1L", "Fortune", "Masala", "pouch", 132, 114, 14, 5, { expiryDays: 170, aliases: ["refined", "refined oil", "रिफाइंड"] }],
  ["Fortune Refined Oil 500ml", "Fortune", "Masala", "pouch", 68, 58, 13, 4, { expiryDays: 165, aliases: ["aadha refined"] }],
  ["Dalda Vanaspati 500g", "Dalda", "Masala", "pack", 78, 64, 7, 3, { expiryDays: 140, aliases: ["dalda", "vanaspati"] }],
  ["Amul Cow Ghee 200ml", "Amul", "Masala", "jar", 145, 122, 5, 2, { expiryDays: 19, aliases: ["ghee", "amul ghee", "घी"] }],
  ["MDH Haldi Powder 100g", "MDH", "Masala", "pack", 36, 28, 18, 6, { expiryDays: 190, aliases: ["haldi", "turmeric", "हल्दी"] }],
  ["Everest Haldi ₹10", "Everest", "Masala", "pack", 10, 7.5, 34, 10, { expiryDays: 170, aliases: ["choti haldi", "haldi 10"] }],
  ["MDH Lal Mirch 100g", "MDH", "Masala", "pack", 48, 38, 15, 5, { expiryDays: 185, aliases: ["mirch", "lal mirch", "chilli", "मिर्च"] }],
  ["Everest Mirch ₹10", "Everest", "Masala", "pack", 10, 7.5, 30, 10, { expiryDays: 160, aliases: ["choti mirch", "mirch 10"] }],
  ["MDH Dhania Powder 100g", "MDH", "Masala", "pack", 34, 26, 16, 5, { expiryDays: 180, aliases: ["dhania", "coriander", "धनिया"] }],
  ["Sabut Jeera 100g", "Loose", "Masala", "pack", 52, 41, 14, 5, { allowHalf: true, aliases: ["jeera", "jira", "cumin", "जीरा"] }],
  ["Everest Garam Masala ₹10", "Everest", "Masala", "pack", 10, 7.5, 38, 10, { expiryDays: 180, aliases: ["garam masala", "गरम मसाला"] }],
  ["MDH Garam Masala 50g", "MDH", "Masala", "pack", 46, 36, 12, 4, { expiryDays: 180, aliases: ["mdh garam masala"] }],
  ["Everest Sabji Masala ₹10", "Everest", "Masala", "pack", 10, 7.5, 35, 10, { expiryDays: 170, aliases: ["sabji masala", "सब्जी मसाला"] }],
  ["Everest Chicken Masala ₹10", "Everest", "Masala", "pack", 10, 7.5, 29, 8, { expiryDays: 170, aliases: ["chicken masala"] }],
  ["Everest Meat Masala ₹10", "Everest", "Masala", "pack", 10, 7.5, 26, 8, { expiryDays: 170, aliases: ["meat masala", "mutton masala"] }],
  ["Catch Hing 25g", "Catch", "Masala", "box", 62, 48, 8, 3, { expiryDays: 220, aliases: ["hing", "asafoetida", "हींग"] }],
  ["Rai (Mustard Seed) 100g", "Loose", "Masala", "pack", 20, 15, 15, 5, { aliases: ["rai", "sarson dana"] }],
  ["Ajwain 100g", "Loose", "Masala", "pack", 40, 31, 9, 3, { aliases: ["ajwain", "jawan"] }],
  ["Kali Mirch 50g", "Loose", "Masala", "pack", 48, 38, 7, 3, { aliases: ["kali mirch", "golki"] }],

  // ================= SABUN & SAFAI (18) =================
  ["Lifebuoy Soap 125g", "Lifebuoy", "Sabun", "pcs", 32, 26, 26, 8, { fastMoving: true, aliases: ["lifebuoy", "lal sabun", "sabun", "साबुन"] }],
  ["Lux Rose Soap 100g", "Lux", "Sabun", "pcs", 35, 28, 22, 6, { aliases: ["lux", "lux sabun"] }],
  ["Dettol Soap 75g", "Dettol", "Sabun", "pcs", 38, 30, 18, 6, { aliases: ["dettol sabun", "dettol"] }],
  ["Santoor Soap 100g", "Santoor", "Sabun", "pcs", 32, 25, 20, 6, { aliases: ["santoor"] }],
  ["Pears Pure Soap 75g", "Pears", "Sabun", "pcs", 45, 36, 9, 3, { aliases: ["pears"] }],
  ["Dove Soap 100g", "Dove", "Sabun", "pcs", 55, 44, 10, 4, { aliases: ["dove"] }],
  ["Rin Detergent Bar ₹10", "Rin", "Sabun", "pcs", 10, 8, 42, 12, { fastMoving: true, aliases: ["rin", "rin sabun", "kapda sabun"] }],
  ["Ghadi Detergent Bar ₹10", "Ghadi", "Sabun", "pcs", 10, 8, 40, 12, { aliases: ["ghadi", "ghari", "ghadi bar"] }],
  ["Vim Dishwash Bar ₹10", "Vim", "Sabun", "pcs", 10, 8, 36, 10, { aliases: ["vim", "bartan sabun"] }],
  ["Ghadi Detergent 500g", "Ghadi", "Sabun", "pack", 42, 34, 19, 6, { aliases: ["ghadi powder", "ghari surf"] }],
  ["Surf Excel ₹10 Pack", "Surf Excel", "Sabun", "pack", 10, 8, 46, 12, { fastMoving: true, aliases: ["surf", "surf excel", "detergent", "सर्फ"] }],
  ["Surf Excel Easy Wash 500g", "Surf Excel", "Sabun", "pack", 76, 62, 11, 4, { aliases: ["bada surf", "surf 500"] }],
  ["Tide Plus 500g", "Tide", "Sabun", "pack", 68, 55, 10, 4, { aliases: ["tide"] }],
  ["Nirma Detergent 500g", "Nirma", "Sabun", "pack", 36, 29, 15, 5, { aliases: ["nirma"] }],
  ["Harpic Toilet Cleaner 200ml", "Harpic", "Sabun", "bottle", 46, 37, 8, 3, { expiryDays: 260, aliases: ["harpic", "toilet cleaner"] }],
  ["White Phenyl 1L", "Doctor", "Sabun", "bottle", 55, 38, 12, 4, { aliases: ["phenyl", "finail", "फिनाइल"] }],
  ["Scotch-Brite Scrub Pad", "3M", "Sabun", "pcs", 15, 11, 24, 6, { aliases: ["juna", "scrub", "bartan juna"] }],
  ["Steel Scrubber", "Local", "Sabun", "pcs", 12, 8, 20, 6, { aliases: ["tar juna", "steel juna"] }],

  // ================= PERSONAL CARE (20) =================
  ["Colgate Strong Teeth 100g", "Colgate", "Personal", "tube", 62, 50, 18, 5, { expiryDays: 210, aliases: ["colgate", "paste", "toothpaste", "कोलगेट"] }],
  ["Colgate ₹20 Tube", "Colgate", "Personal", "tube", 20, 16, 26, 8, { expiryDays: 190, aliases: ["chota colgate", "colgate 20"] }],
  ["Pepsodent 80g", "Pepsodent", "Personal", "tube", 48, 38, 11, 4, { expiryDays: 200, aliases: ["pepsodent"] }],
  ["Dabur Red Paste 100g", "Dabur", "Personal", "tube", 65, 52, 12, 4, { expiryDays: 195, aliases: ["dabur red", "lal dantmanjan"] }],
  ["Closeup 80g", "Closeup", "Personal", "tube", 52, 41, 10, 4, { expiryDays: 185, aliases: ["closeup"] }],
  ["Colgate Zigzag Brush", "Colgate", "Personal", "pcs", 25, 18, 22, 6, { aliases: ["brush", "toothbrush", "ब्रश"] }],
  ["Clinic Plus ₹1 Sachet", "Clinic Plus", "Personal", "pack", 1, 0.75, 120, 30, { fastMoving: true, aliases: ["shampoo", "clinic plus", "1 wala shampoo", "शैम्पू"] }],
  ["Clinic Plus ₹2 Sachet", "Clinic Plus", "Personal", "pack", 2, 1.5, 90, 24, { aliases: ["clinic plus 2"] }],
  ["Sunsilk Black ₹2 Sachet", "Sunsilk", "Personal", "pack", 2, 1.5, 75, 20, { aliases: ["sunsilk"] }],
  ["Head & Shoulders ₹3 Sachet", "P&G", "Personal", "pack", 3, 2.2, 60, 18, { aliases: ["head shoulder"] }],
  ["Clinic Plus Bottle 175ml", "Clinic Plus", "Personal", "bottle", 105, 84, 6, 3, { expiryDays: 240, aliases: ["shampoo bottle"] }],
  ["Parachute Coconut Oil 100ml", "Parachute", "Personal", "bottle", 52, 42, 17, 5, { expiryDays: 250, aliases: ["parachute", "nariyal tel", "coconut oil"] }],
  ["Parachute Oil 200ml", "Parachute", "Personal", "bottle", 98, 79, 9, 3, { expiryDays: 250, aliases: ["bada parachute"] }],
  ["Navratna Cool Oil 100ml", "Emami", "Personal", "bottle", 88, 70, 10, 4, { expiryDays: 220, aliases: ["navratna", "thanda tel"] }],
  ["Dabur Amla Oil 100ml", "Dabur", "Personal", "bottle", 58, 46, 11, 4, { expiryDays: 220, aliases: ["amla tel", "dabur amla"] }],
  ["Bajaj Almond Drops 50ml", "Bajaj", "Personal", "bottle", 42, 33, 12, 4, { expiryDays: 200, aliases: ["bajaj almond", "badam tel"] }],
  ["Whisper Ultra 6 Pads", "Whisper", "Personal", "pack", 48, 38, 16, 5, { expiryDays: 300, aliases: ["whisper", "pad", "sanitary pad"] }],
  ["Stayfree Secure 7 Pads", "Stayfree", "Personal", "pack", 42, 33, 14, 5, { expiryDays: 300, aliases: ["stayfree", "pad"] }],
  ["Boroline Tube 20g", "Boroline", "Personal", "tube", 42, 34, 11, 4, { expiryDays: 14, aliases: ["boroline"] }],
  ["Vicks VapoRub 25g", "Vicks", "Personal", "box", 65, 52, 9, 3, { expiryDays: 260, aliases: ["vicks", "bam"] }],

  // ================= BABY CARE (12) =================
  ["Pampers Diaper Small 1pc", "Pampers", "Baby", "pcs", 14, 10.5, 36, 10, { aliases: ["pampers", "diaper", "bacha diaper"] }],
  ["Pampers Diaper Medium 5pc", "Pampers", "Baby", "pack", 85, 68, 7, 3, { aliases: ["pampers medium"] }],
  ["MamyPoko Pants L 4pc", "MamyPoko", "Baby", "pack", 78, 62, 6, 3, { aliases: ["mamypoko"] }],
  ["Johnson Baby Soap 75g", "Johnson's", "Baby", "pcs", 62, 49, 10, 4, { expiryDays: 230, aliases: ["baby soap", "johnson sabun"] }],
  ["Johnson Baby Powder 100g", "Johnson's", "Baby", "bottle", 92, 74, 8, 3, { expiryDays: 240, aliases: ["baby powder", "johnson powder"] }],
  ["Johnson Baby Oil 100ml", "Johnson's", "Baby", "bottle", 118, 95, 6, 2, { expiryDays: 240, aliases: ["baby oil"] }],
  ["Johnson Baby Lotion 100ml", "Johnson's", "Baby", "bottle", 115, 92, 5, 2, { expiryDays: 210, aliases: ["baby lotion"] }],
  ["Himalaya Baby Soap 75g", "Himalaya", "Baby", "pcs", 52, 41, 11, 4, { expiryDays: 240, aliases: ["himalaya baby soap"] }],
  ["Himalaya Baby Wipes 24pc", "Himalaya", "Baby", "pack", 68, 52, 7, 3, { expiryDays: 180, aliases: ["wipes", "baby wipes"] }],
  ["Cerelac Wheat 300g", "Nestle", "Baby", "pack", 268, 224, 4, 2, { expiryDays: 12, aliases: ["cerelac", "bacha khana"] }],
  ["Woodward Gripe Water", "Woodward's", "Baby", "bottle", 75, 58, 5, 2, { expiryDays: 160, aliases: ["gripe water"] }],
  ["Baby Milk Bottle", "MeeMee", "Baby", "pcs", 95, 70, 5, 2, { aliases: ["feeder", "doodh bottle"] }],

  // ================= POOJA & HOME (12) =================
  ["Cycle Agarbatti ₹10", "Cycle", "Pooja", "pack", 10, 7.5, 48, 12, { fastMoving: true, aliases: ["agarbatti", "incense", "अगरबत्ती"] }],
  ["Mangaldeep Agarbatti ₹20", "Mangaldeep", "Pooja", "pack", 20, 15, 28, 8, { aliases: ["mangaldeep"] }],
  ["Zed Black Dhoop Stick", "Zed Black", "Pooja", "box", 25, 18, 16, 5, { aliases: ["dhoop", "dhoopbatti"] }],
  ["Ship Maachis (Matchbox)", "Ship", "Pooja", "pcs", 2, 1.3, 140, 35, { fastMoving: true, aliases: ["maachis", "matchbox", "माचिस"] }],
  ["Homelite Maachis Bundle", "Homelite", "Pooja", "pack", 18, 13, 14, 4, { aliases: ["maachis bundle"] }],
  ["Kapur (Camphor) 50g", "Local", "Pooja", "pack", 45, 32, 12, 4, { aliases: ["kapur", "camphor", "कपूर"] }],
  ["Cotton Batti Pack", "Local", "Pooja", "pack", 15, 10, 22, 6, { aliases: ["batti", "rui batti"] }],
  ["Mitti Diya (Set of 12)", "Local", "Pooja", "pack", 30, 18, 9, 3, { aliases: ["diya", "deepak"] }],
  ["Roli Kumkum Pack", "Local", "Pooja", "pack", 10, 6, 20, 6, { aliases: ["roli", "kumkum"] }],
  ["Goodknight Coil Pack", "Goodknight", "Pooja", "box", 35, 27, 19, 6, { aliases: ["coil", "machhar coil", "goodknight", "कॉइल"] }],
  ["All Out Liquid Refill", "All Out", "Pooja", "bottle", 82, 66, 7, 3, { expiryDays: 300, aliases: ["all out", "refill"] }],
  ["Kala HIT Spray 200ml", "HIT", "Pooja", "can", 115, 92, 4, 2, { expiryDays: 280, aliases: ["hit", "spray", "machhar spray"] }],

  // ================= COSMETIC (20) =================
  ["Glow & Lovely 25g", "HUL", "Cosmetic", "tube", 68, 54, 15, 5, { expiryDays: 200, aliases: ["fair lovely", "glow lovely", "cream"] }],
  ["Glow & Lovely ₹10 Sachet", "HUL", "Cosmetic", "pack", 10, 8, 36, 10, { expiryDays: 180, aliases: ["chota cream", "fair lovely 10"] }],
  ["Pond's Cold Cream 30g", "Pond's", "Cosmetic", "jar", 62, 49, 10, 4, { expiryDays: 180, aliases: ["ponds cream", "cold cream"] }],
  ["Pond's Powder 50g", "Pond's", "Cosmetic", "bottle", 48, 38, 12, 4, { expiryDays: 220, aliases: ["ponds powder", "powder"] }],
  ["Vaseline Jelly ₹10", "Vaseline", "Cosmetic", "box", 10, 8, 28, 8, { expiryDays: 240, aliases: ["vaseline", "jelly"] }],
  ["Vaseline Lotion 100ml", "Vaseline", "Cosmetic", "bottle", 95, 76, 6, 3, { expiryDays: 180, aliases: ["body lotion"] }],
  ["Lakme Eyeconic Kajal", "Lakme", "Cosmetic", "pcs", 145, 112, 5, 2, { expiryDays: 260, aliases: ["kajal", "lakme kajal"] }],
  ["Desi Surma Kajal Stick", "Local", "Cosmetic", "pcs", 20, 12, 18, 5, { aliases: ["sasta kajal", "surma"] }],
  ["Bindi Patta (Red)", "Fashion", "Cosmetic", "pack", 15, 8, 32, 8, { aliases: ["bindi", "tikuli", "बिंदी"] }],
  ["Fancy Stone Bindi", "Fashion", "Cosmetic", "pack", 30, 18, 18, 5, { aliases: ["stone bindi", "fancy tikuli"] }],
  ["Sindoor Liquid Red", "Elle 18", "Cosmetic", "bottle", 45, 32, 14, 4, { aliases: ["sindoor", "liquid sindoor"] }],
  ["Nail Polish (Red/Pink)", "Elle 18", "Cosmetic", "bottle", 35, 22, 24, 6, { aliases: ["nail polish", "neil polish"] }],
  ["Matte Lipstick", "Local", "Cosmetic", "pcs", 60, 38, 12, 4, { aliases: ["lipstick"] }],
  ["Kaveri Mehendi Cone", "Kaveri", "Cosmetic", "pcs", 12, 8, 26, 8, { expiryDays: 9, aliases: ["mehendi", "mehndi", "cone"] }],
  ["Dabur Gulabari 120ml", "Dabur", "Cosmetic", "bottle", 42, 33, 10, 3, { expiryDays: 240, aliases: ["gulab jal", "rose water"] }],
  ["Garnier Neem Face Wash", "Garnier", "Cosmetic", "tube", 75, 58, 7, 3, { expiryDays: 200, aliases: ["face wash"] }],
  ["Glass Chudi Set (12pc)", "Local", "Cosmetic", "set", 65, 42, 11, 4, { aliases: ["chudi", "bangles", "चूड़ी"] }],
  ["Hair Rubber Band Pack", "Local", "Cosmetic", "pack", 15, 9, 24, 6, { aliases: ["rubber band", "clutcher"] }],
  ["Kanghi (Hair Comb)", "Local", "Cosmetic", "pcs", 20, 12, 16, 5, { aliases: ["kanghi", "comb"] }],
  ["Chhota Sheesha (Mirror)", "Local", "Cosmetic", "pcs", 35, 22, 8, 3, { aliases: ["sheesha", "mirror", "aina"] }],

  // ================= OTHER (14) =================
  ["Classmate Copy 172pg", "Classmate", "Other", "pcs", 55, 43, 18, 6, { aliases: ["copy", "notebook", "कॉपी"] }],
  ["Rough Copy 100pg", "Local", "Other", "pcs", 28, 20, 26, 8, { aliases: ["rough copy", "sasti copy"] }],
  ["Cello Gripper Pen Blue", "Cello", "Other", "pcs", 10, 7.5, 45, 12, { aliases: ["pen", "kalam", "blue pen"] }],
  ["Use & Throw Pen", "Local", "Other", "pcs", 5, 3.5, 60, 15, { aliases: ["5 wala pen"] }],
  ["Nataraj Pencil", "Nataraj", "Other", "pcs", 5, 3.5, 40, 10, { aliases: ["pencil"] }],
  ["Eraser (Rubber)", "Apsara", "Other", "pcs", 5, 3, 35, 10, { aliases: ["eraser", "rubber"] }],
  ["Sharpener", "Apsara", "Other", "pcs", 5, 3, 30, 8, { aliases: ["sharpener", "cutter"] }],
  ["Eveready AA Cell", "Eveready", "Other", "pcs", 18, 14, 24, 8, { aliases: ["cell", "battery", "aa cell"] }],
  ["Eveready AAA Cell", "Eveready", "Other", "pcs", 18, 14, 18, 6, { aliases: ["remote cell", "aaa cell"] }],
  ["LED Bulb 9W", "Philips", "Other", "pcs", 95, 72, 9, 3, { aliases: ["bulb", "led bulb", "9w bulb"] }],
  ["Mombatti (Candle) Pack", "Local", "Other", "pack", 25, 17, 14, 4, { aliases: ["mombatti", "candle"] }],
  ["Phool Jhadu", "Local", "Other", "pcs", 75, 52, 6, 3, { aliases: ["jhadu", "broom"] }],
  ["Nylon Rassi 10m", "Local", "Other", "bundle", 30, 20, 8, 3, { aliases: ["rassi", "rope"] }],
  ["Gas Lighter Steel", "Local", "Other", "pcs", 65, 45, 4, 2, { aliases: ["lighter", "gas lighter"] }],
];

// Build 180 structured products cleanly with deterministic IDs & demo opening counts
export function buildInitialCatalogue(): Product[] {
  return RAW_CATALOGUE.map((row, idx) => {
    const [name, brand, category, unit, salesPrice, purchasePrice, stock, lowThreshold, opts] = row;
    const id = `p${String(idx + 1).padStart(3, "0")}`;
    // Give realistic opening/received values so Ginti immediately tells a believable story
    const receivedToday = idx % 17 === 0 ? 6 : idx % 29 === 0 ? 12 : 0;
    const soldHint = opts?.fastMoving ? 4 : idx % 9 === 0 ? 2 : 0;
    const openingStock = Math.max(0, stock + soldHint - receivedToday);

    return {
      id,
      name,
      brand,
      category,
      unit,
      salesPrice,
      purchasePrice,
      stock,
      openingStock,
      receivedToday,
      lowThreshold,
      expiryDate: opts?.expiryDays ? futureYmd(opts.expiryDays) : undefined,
      isDemoPhoto: true,
      fastMoving: Boolean(opts?.fastMoving),
      allowHalf: Boolean(opts?.allowHalf),
      aliases: opts?.aliases ?? [],
    };
  });
}

// Sanity check helper (exact count = 180)
export const CATALOGUE_COUNT = RAW_CATALOGUE.length;
