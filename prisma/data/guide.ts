/**
 * Travel guide for Bangladesh: destinations across all 8 divisions with their sights,
 * famous foods and where to eat them. Seeded by `seedGuide()`; safe to rerun because
 * it only adds places, sights and foods that are missing (matched by slug / English name).
 *
 * Cover photos: Wikimedia Commons (via Wikipedia page images).
 * Entry fees are left at 0 where they change often; check on arrival.
 */

type T = [string, string];
/** [name, description, type, entryFee, lat, lng] */
export type Sight = [T, T, string, number, number, number];
/** [name, description, price range, spots [name, address][]] */
export type Food = [T, T, string, [string, string][]];

export interface GuidePlace {
  slug: string;
  district: string;
  name: T;
  lat: number;
  lng: number;
  budget: number;
  featured?: boolean;
  cover?: string;
  summary: T;
  description: T;
  bestTime: T;
  sights: Sight[];
  foods: Food[];
}

const W = 'https://thumb.wikimedia.org/wikipedia/commons/thumb';
const U = 'https://upload.wikimedia.org/wikipedia/commons';

export const GUIDE: GuidePlace[] = [
  // ---------------------------------------------------------------- Chattogram division
  {
    slug: 'coxs-bazar', district: 'coxs-bazar', name: ["Cox's Bazar", 'কক্সবাজার'], lat: 21.4272, lng: 92.0058, budget: 4500, featured: true,
    summary: ['The longest natural sea beach in the world.', 'পৃথিবীর দীর্ঘতম প্রাকৃতিক সমুদ্রসৈকত।'],
    description: ['Beaches, Marine Drive, seafood and the temples of Ramu.', 'সৈকত, মেরিন ড্রাইভ, সামুদ্রিক খাবার আর রামুর বিহার।'],
    bestTime: ['November to March', 'নভেম্বর থেকে মার্চ'],
    sights: [],
    foods: [],
  },
  {
    slug: 'saint-martins-island', district: 'coxs-bazar', name: ["Saint Martin's Island", 'সেন্টমার্টিন দ্বীপ'], lat: 20.6237, lng: 92.3234, budget: 5000, featured: true,
    cover: `${U}/d/db/Saint_Martins_Island_with_boats_in_foreground.jpg`,
    summary: ['The only coral island of Bangladesh.', 'বাংলাদেশের একমাত্র প্রবাল দ্বীপ।'],
    description: ['Reached by ship from Teknaf or Cox\'s Bazar. Visits are limited in some months, so check the current rules first.', 'টেকনাফ বা কক্সবাজার থেকে জাহাজে যেতে হয়। কিছু মাসে ভ্রমণ সীমিত থাকে, তাই আগে নিয়ম দেখে নিন।'],
    bestTime: ['December to February', 'ডিসেম্বর থেকে ফেব্রুয়ারি'],
    sights: [
      [['West Beach', 'পশ্চিম সৈকত'], ['Coral rocks and the best sunset on the island.', 'প্রবাল পাথর আর দ্বীপের সেরা সূর্যাস্ত।'], 'BEACH', 0, 20.6265, 92.3155],
      [['Chera Dwip', 'ছেঁড়া দ্বীপ'], ['Small coral tip at the south end of the island.', 'দ্বীপের দক্ষিণ প্রান্তে ছোট প্রবাল অংশ।'], 'ISLAND', 0, 20.5936, 92.3311],
    ],
    foods: [
      [['Fresh sea fish fry', 'তাজা সামুদ্রিক মাছ ভাজা'], ['Pick a fish at the stall in the evening and have it fried on the spot.', 'সন্ধ্যায় দোকানে মাছ বেছে দিলে সঙ্গে সঙ্গে ভেজে দেয়।'], '200–800 BDT', [['Beach fish stalls', 'Jetty Ghat area']]],
      [['Coconut water', 'ডাবের পানি'], ['Island coconuts, sold everywhere.', 'দ্বীপের ডাব, সব জায়গায় পাওয়া যায়।'], '50–100 BDT', [['Beach vendors', 'All around the island']]],
    ],
  },
  {
    slug: 'bandarban', district: 'bandarban', name: ['Bandarban', 'বান্দরবান'], lat: 22.1953, lng: 92.2184, budget: 3800, featured: true,
    cover: `${W}/4/47/Nilgiri%2C_Bandarban%2C_Bangladesh.jpg/1280px-Nilgiri%2C_Bandarban%2C_Bangladesh.jpg`,
    summary: ['Green hills, clouds you can touch and waterfalls.', 'সবুজ পাহাড়, হাতের কাছে মেঘ আর ঝর্ণা।'],
    description: ['Nilgiri, Nilachol, Boga Lake and the golden temple.', 'নীলগিরি, নীলাচল, বগা লেক আর স্বর্ণমন্দির।'],
    bestTime: ['October to February', 'অক্টোবর থেকে ফেব্রুয়ারি'],
    sights: [
      [['Buddha Dhatu Jadi (Golden Temple)', 'বুদ্ধ ধাতু জাদি (স্বর্ণমন্দির)'], ['Golden Buddhist temple on a hill near town.', 'শহরের কাছে পাহাড়ের উপর সোনালি বৌদ্ধ মন্দির।'], 'RELIGIOUS', 0, 22.2268, 92.2049],
      [['Shoilo Propat', 'শৈলপ্রপাত'], ['Roadside waterfall with Bawm village stalls.', 'রাস্তার পাশের ঝর্ণা, পাশে বম পাড়ার দোকান।'], 'WATERFALL', 0, 22.1497, 92.2117],
      [['Meghla Tourist Complex', 'মেঘলা পর্যটন কমপ্লেক্স'], ['Lake, hanging bridges and a cable car.', 'লেক, ঝুলন্ত সেতু আর ক্যাবল কার।'], 'PARK', 0, 22.1767, 92.2196],
    ],
    foods: [
      [['Bamboo shoot curry', 'বাঁশ কোড়ল'], ['Young bamboo shoots cooked the hill way.', 'পাহাড়ি রীতিতে রান্না কচি বাঁশ।'], '150–300 BDT', [['Hill restaurants', 'Bandarban town']]],
    ],
  },
  {
    slug: 'rangamati', district: 'rangamati', name: ['Rangamati', 'রাঙ্গামাটি'], lat: 22.6533, lng: 92.1789, budget: 3300,
    cover: `${W}/8/86/Kaptai_Lake_in_Karnafuly%2C_Rangamati.jpg/1280px-Kaptai_Lake_in_Karnafuly%2C_Rangamati.jpg`,
    summary: ['A lake town with hanging bridges and boat rides.', 'ঝুলন্ত সেতু আর নৌকা ভ্রমণের হ্রদ শহর।'],
    description: ['Take a boat on Kaptai Lake to Shuvolong and visit Rajban Vihara.', 'কাপ্তাই হ্রদে নৌকায় শুভলং যান, রাজবন বিহার ঘুরে আসুন।'],
    bestTime: ['July to November', 'জুলাই থেকে নভেম্বর'],
    sights: [
      [['Hanging Bridge', 'ঝুলন্ত সেতু'], ['The symbol of Rangamati, over Kaptai Lake.', 'কাপ্তাই হ্রদের উপর রাঙ্গামাটির প্রতীক।'], 'VIEWPOINT', 20, 22.6393, 92.1937],
      [['Kaptai Lake', 'কাপ্তাই হ্রদ'], ['The largest man made lake in Bangladesh.', 'বাংলাদেশের সবচেয়ে বড় কৃত্রিম হ্রদ।'], 'VIEWPOINT', 0, 22.6497, 92.1990],
      [['Shuvolong Waterfall', 'শুভলং ঝর্ণা'], ['Waterfall reached by boat, fullest in the rains.', 'নৌকায় যেতে হয়, বর্ষায় সবচেয়ে পূর্ণ।'], 'WATERFALL', 0, 22.7108, 92.2266],
      [['Rajban Vihara', 'রাজবন বিহার'], ['Large Buddhist monastery on the lake shore.', 'হ্রদের তীরে বড় বৌদ্ধ বিহার।'], 'RELIGIOUS', 0, 22.6623, 92.1982],
    ],
    foods: [
      [['Kaptai Lake fish', 'কাপ্তাই হ্রদের মাছ'], ['Fresh lake fish curry with rice.', 'ভাতের সাথে হ্রদের তাজা মাছের ঝোল।'], '150–400 BDT', [['Local restaurants', 'Reserve Bazar, Rangamati']]],
    ],
  },
  {
    slug: 'sajek-valley', district: 'rangamati', name: ['Sajek Valley', 'সাজেক ভ্যালি'], lat: 23.382, lng: 92.293, budget: 4200, featured: true,
    cover: `${W}/e/e9/Sajek_Valley_2_%28cropped%29.jpg/1280px-Sajek_Valley_2_%28cropped%29.jpg`,
    summary: ['A hilltop village above a sea of clouds.', 'মেঘের সাগরের উপরে পাহাড়চূড়ার গ্রাম।'],
    description: ['Reached by jeep (chander gari) from Khagrachari with an army escort. Watch sunrise over the clouds and walk to Konglak.', 'খাগড়াছড়ি থেকে চাঁদের গাড়িতে সেনা এসকর্টসহ যেতে হয়। মেঘের উপর সূর্যোদয় দেখুন, কংলাক পাড়ায় হাঁটুন।'],
    bestTime: ['June to November for clouds', 'মেঘের জন্য জুন থেকে নভেম্বর'],
    sights: [
      [['Ruilui Para', 'রুইলুই পাড়া'], ['The main village with cottages and the helipad view.', 'কটেজ আর হেলিপ্যাড ভিউসহ মূল গ্রাম।'], 'HILL', 0, 23.3818, 92.2933],
      [['Sajek Helipad', 'সাজেক হেলিপ্যাড'], ['The best place for sunrise over the clouds.', 'মেঘের উপর সূর্যোদয় দেখার সেরা জায়গা।'], 'VIEWPOINT', 0, 23.3808, 92.2926],
      [['Konglak Hill', 'কংলাক পাহাড়'], ['The highest point of Sajek, a short hike from Ruilui.', 'সাজেকের সবচেয়ে উঁচু জায়গা, রুইলুই থেকে অল্প হাঁটা।'], 'HILL', 0, 23.3929, 92.3011],
    ],
    foods: [
      [['Bamboo chicken', 'ব্যাম্বু চিকেন'], ['Chicken cooked inside bamboo over fire. Order a few hours ahead.', 'বাঁশের ভেতরে আগুনে রান্না মুরগি। কয়েক ঘণ্টা আগে অর্ডার দিন।'], '400–800 BDT', [['Cottage restaurants', 'Ruilui Para, Sajek']]],
    ],
  },
  {
    slug: 'khagrachari', district: 'khagrachari', name: ['Khagrachari', 'খাগড়াছড়ি'], lat: 23.1193, lng: 91.9847, budget: 3000,
    cover: `${W}/f/f4/Midway_to_Konglak_Hill%2C_Khagrachari%2C_Bangladesh.jpg/1280px-Midway_to_Konglak_Hill%2C_Khagrachari%2C_Bangladesh.jpg`,
    summary: ['Caves, waterfalls and the gateway to Sajek.', 'গুহা, ঝর্ণা আর সাজেকের প্রবেশদ্বার।'],
    description: ['Walk through Alutila cave with a torch and bathe at Risang waterfall.', 'মশাল হাতে আলুটিলা গুহা পার হোন, রিসাং ঝর্ণায় ভিজুন।'],
    bestTime: ['July to December', 'জুলাই থেকে ডিসেম্বর'],
    sights: [
      [['Alutila Cave', 'আলুটিলা গুহা'], ['A dark natural tunnel through the hill.', 'পাহাড়ের ভেতর দিয়ে অন্ধকার প্রাকৃতিক সুড়ঙ্গ।'], 'HILL', 0, 23.1056, 91.9372],
      [['Risang Waterfall', 'রিসাং ঝর্ণা'], ['A sloping waterfall you can slide down.', 'ঢালু ঝর্ণা, পিছলে নামা যায়।'], 'WATERFALL', 0, 23.0959, 91.923],
      [['Debotar Pukur', 'দেবতার পুকুর'], ['A sacred lake on a hilltop.', 'পাহাড়চূড়ায় পবিত্র হ্রদ।'], 'HILL', 0, 23.0607, 91.9539],
    ],
    foods: [],
  },
  {
    slug: 'chattogram', district: 'chattogram', name: ['Chattogram', 'চট্টগ্রাম'], lat: 22.3569, lng: 91.7832, budget: 3500,
    cover: `${W}/9/9b/Sunset_at_Patenga_beach.jpg/1280px-Sunset_at_Patenga_beach.jpg`,
    summary: ['Port city of hills, lakes and mezban beef.', 'পাহাড়, লেক আর মেজবানের বন্দর নগরী।'],
    description: ['Sunset at Patenga, a boat on Foy\'s Lake and a mezban lunch.', 'পতেঙ্গায় সূর্যাস্ত, ফয়েস লেকে নৌকা আর দুপুরে মেজবান।'],
    bestTime: ['November to February', 'নভেম্বর থেকে ফেব্রুয়ারি'],
    sights: [
      [['Patenga Beach', 'পতেঙ্গা সৈকত'], ['Sea beach at the mouth of the Karnaphuli.', 'কর্ণফুলীর মোহনায় সমুদ্রসৈকত।'], 'BEACH', 0, 22.235, 91.7925],
      [["Foy's Lake", 'ফয়েস লেক'], ['Lake between hills with boats and an amusement park.', 'পাহাড়ের মাঝে লেক, নৌকা আর বিনোদন পার্ক।'], 'PARK', 0, 22.3711, 91.7917],
      [['Ethnological Museum', 'জাতিতাত্ত্বিক জাদুঘর'], ['Life and crafts of the peoples of Bangladesh.', 'বাংলাদেশের নানা জাতিগোষ্ঠীর জীবন ও কারুশিল্প।'], 'HISTORIC', 0, 22.3487, 91.818],
      [['Bayezid Bostami Shrine', 'বায়েজিদ বোস্তামীর মাজার'], ['Hilltop shrine with a pond of old turtles.', 'পুরোনো কচ্ছপের পুকুরসহ পাহাড়ের উপর মাজার।'], 'RELIGIOUS', 0, 22.3884, 91.8236],
      [['Chattogram War Cemetery', 'চট্টগ্রাম ওয়ার সিমেট্রি'], ['Quiet World War II cemetery.', 'দ্বিতীয় বিশ্বযুদ্ধের শান্ত সমাধিক্ষেত্র।'], 'HISTORIC', 0, 22.3593, 91.8259],
    ],
    foods: [
      [['Mezban beef', 'মেজবানি মাংস'], ['Spicy beef cooked for feasts, the pride of Chattogram.', 'ভোজের জন্য রান্না ঝাল গরুর মাংস, চট্টগ্রামের গর্ব।'], '250–450 BDT', [['Mezban restaurants', 'GEC and Jamal Khan, Chattogram']]],
      [['Kala bhuna', 'কালা ভুনা'], ['Beef slow cooked until almost black.', 'প্রায় কালো হওয়া পর্যন্ত ধীরে ভুনা গরুর মাংস।'], '300–500 BDT', [['Local restaurants', 'Chawkbazar, Chattogram']]],
    ],
  },
  {
    slug: 'sitakunda', district: 'chattogram', name: ['Sitakunda', 'সীতাকুণ্ড'], lat: 22.62, lng: 91.662, budget: 2800,
    cover: `${W}/f/fb/View_from_the_Chandranath_Hill_%2828653837867%29.jpg/1280px-View_from_the_Chandranath_Hill_%2828653837867%29.jpg`,
    summary: ['Hill temples, sea grass beach and waterfalls.', 'পাহাড়চূড়ার মন্দির, ঘাসের সৈকত আর ঝর্ণা।'],
    description: ['Climb Chandranath at dawn, then walk the green Guliakhali beach.', 'ভোরে চন্দ্রনাথে উঠুন, তারপর সবুজ গুলিয়াখালী সৈকতে হাঁটুন।'],
    bestTime: ['June to October for waterfalls', 'ঝর্ণার জন্য জুন থেকে অক্টোবর'],
    sights: [
      [['Chandranath Hill', 'চন্দ্রনাথ পাহাড়'], ['A temple at the top of a long stair climb.', 'দীর্ঘ সিঁড়ি বেয়ে চূড়ায় মন্দির।'], 'HILL', 0, 22.63, 91.69],
      [['Guliakhali Sea Beach', 'গুলিয়াখালী সৈকত'], ['Beach covered with green grass and channels.', 'সবুজ ঘাস আর খালে ঢাকা সৈকত।'], 'BEACH', 0, 22.638, 91.628],
      [['Khoiyachora Waterfall', 'খৈয়াছড়া ঝর্ণা'], ['A nine step waterfall in Mirsharai.', 'মীরসরাইয়ের নয় ধাপের ঝর্ণা।'], 'WATERFALL', 0, 22.775, 91.598],
      [['Sitakunda Eco Park', 'সীতাকুণ্ড ইকো পার্ক'], ['Forest park with two small waterfalls.', 'দুটি ছোট ঝর্ণাসহ বন উদ্যান।'], 'PARK', 0, 22.6146, 91.68],
    ],
    foods: [],
  },
  {
    slug: 'cumilla', district: 'cumilla', name: ['Cumilla', 'কুমিল্লা'], lat: 23.4607, lng: 91.1809, budget: 2500,
    cover: `${W}/9/92/Shalbon_budha_bihar2.jpg/1280px-Shalbon_budha_bihar2.jpg`,
    summary: ['Ancient Buddhist ruins of Mainamati and famous rasmalai.', 'ময়নামতির প্রাচীন বৌদ্ধ নিদর্শন আর বিখ্যাত রসমালাই।'],
    description: ['See Shalban Vihara and the museum, then eat rasmalai in town.', 'শালবন বিহার আর জাদুঘর দেখে শহরে রসমালাই খান।'],
    bestTime: ['October to March', 'অক্টোবর থেকে মার্চ'],
    sights: [
      [['Shalban Vihara', 'শালবন বিহার'], ['Eighth century Buddhist monastery ruins.', 'অষ্টম শতকের বৌদ্ধ বিহারের ধ্বংসাবশেষ।'], 'HISTORIC', 0, 23.4268, 91.1373],
      [['Mainamati Museum', 'ময়নামতি জাদুঘর'], ['Finds from the Mainamati sites.', 'ময়নামতির প্রত্নস্থলের নিদর্শন।'], 'HISTORIC', 0, 23.429, 91.137],
      [['Mainamati War Cemetery', 'ময়নামতি ওয়ার সিমেট্রি'], ['World War II cemetery on the Dhaka road.', 'ঢাকা রোডে দ্বিতীয় বিশ্বযুদ্ধের সমাধিক্ষেত্র।'], 'HISTORIC', 0, 23.459, 91.121],
      [['Dharmasagar', 'ধর্মসাগর'], ['Large old pond in the heart of town.', 'শহরের মাঝখানে বিশাল পুরোনো দিঘি।'], 'PARK', 0, 23.463, 91.181],
    ],
    foods: [
      [['Cumilla rasmalai', 'কুমিল্লার রসমালাই'], ['Soft sweets in thick sweetened milk.', 'ঘন মিষ্টি দুধে নরম মিষ্টি।'], '300–450 BDT per kg', [['Sweet shops', 'Monoharpur, Cumilla']]],
    ],
  },
  {
    slug: 'nijhum-dwip', district: 'noakhali', name: ['Nijhum Dwip', 'নিঝুম দ্বীপ'], lat: 22.045, lng: 91.005, budget: 3200,
    cover: `${W}/2/21/Nijhum_Dwip.jpg/1280px-Nijhum_Dwip.jpg`,
    summary: ['A quiet island of spotted deer and mangroves.', 'চিত্রা হরিণ আর ম্যানগ্রোভের নিরিবিলি দ্বীপ।'],
    description: ['Go by launch to Hatiya, then cross to the island. See deer at dawn in Chowdhury Khal.', 'লঞ্চে হাতিয়া, তারপর দ্বীপে পার হোন। ভোরে চৌধুরী খালে হরিণ দেখুন।'],
    bestTime: ['November to February', 'নভেম্বর থেকে ফেব্রুয়ারি'],
    sights: [
      [['Namar Bazar Beach', 'নামার বাজার সৈকত'], ['Long empty beach for sunset.', 'সূর্যাস্তের জন্য দীর্ঘ নির্জন সৈকত।'], 'BEACH', 0, 22.033, 91.01],
      [['Chowdhury Khal', 'চৌধুরী খাল'], ['Mangrove channel where deer come out at dawn.', 'ম্যানগ্রোভ খাল, ভোরে হরিণ বের হয়।'], 'PARK', 0, 22.055, 91.02],
    ],
    foods: [
      [['Buffalo milk curd', 'মহিষের দই'], ['Thick curd from the buffaloes of the chars.', 'চরের মহিষের দুধের ঘন দই।'], '150–250 BDT', [['Local shops', 'Namar Bazar and Hatiya']]],
    ],
  },
  {
    slug: 'chandpur', district: 'chandpur', name: ['Chandpur', 'চাঁদপুর'], lat: 23.2332, lng: 90.6712, budget: 2500,
    summary: ['The city of hilsa where the Padma meets the Meghna.', 'পদ্মা-মেঘনার মিলনস্থলে ইলিশের শহর।'],
    description: ['Watch the rivers meet at Boro Station and eat hilsa at the ghat.', 'বড় স্টেশনে নদীর মিলন দেখুন, ঘাটে ইলিশ খান।'],
    bestTime: ['August to October for hilsa', 'ইলিশের জন্য আগস্ট থেকে অক্টোবর'],
    sights: [
      [['Boro Station Molhead', 'বড় স্টেশন মোলহেড'], ['Point where the Padma and Meghna meet.', 'যেখানে পদ্মা আর মেঘনা মিলেছে।'], 'VIEWPOINT', 0, 23.239, 90.642],
      [['Rupsa Zamindar Bari', 'রূপসা জমিদার বাড়ি'], ['Old landlord house in Faridganj.', 'ফরিদগঞ্জের পুরোনো জমিদার বাড়ি।'], 'HISTORIC', 0, 23.12, 90.75],
    ],
    foods: [
      [['Chandpur hilsa', 'চাঁদপুরের ইলিশ'], ['Fresh river hilsa fried or in mustard curry.', 'তাজা নদীর ইলিশ ভাজা বা সরিষা ঝোলে।'], '300–900 BDT', [['Fish ghat hotels', 'Boro Station, Chandpur']]],
    ],
  },

  // ---------------------------------------------------------------- Dhaka division
  {
    slug: 'old-dhaka', district: 'dhaka', name: ['Old Dhaka', 'পুরান ঢাকা'], lat: 23.7104, lng: 90.4074, budget: 3000,
    cover: `${W}/1/16/Ahsan_Manzil-Front_View.jpg/1280px-Ahsan_Manzil-Front_View.jpg`,
    summary: ['Mughal forts, a pink palace and the best biryani.', 'মোগল দুর্গ, গোলাপি প্রাসাদ আর সেরা বিরিয়ানি।'],
    description: ['Lalbagh Fort, Ahsan Manzil, Star Mosque, a boat at Sadarghat and kacchi for lunch.', 'লালবাগ কেল্লা, আহসান মঞ্জিল, তারা মসজিদ, সদরঘাটে নৌকা আর দুপুরে কাচ্চি।'],
    bestTime: ['November to February', 'নভেম্বর থেকে ফেব্রুয়ারি'],
    sights: [
      [['Lalbagh Fort', 'লালবাগ কেল্লা'], ['Unfinished 17th century Mughal fort with gardens.', 'সতেরো শতকের অসমাপ্ত মোগল দুর্গ আর বাগান।'], 'HISTORIC', 0, 23.7189, 90.3882],
      [['Ahsan Manzil', 'আহসান মঞ্জিল'], ['Pink palace of the Nawabs of Dhaka, now a museum.', 'ঢাকার নবাবদের গোলাপি প্রাসাদ, এখন জাদুঘর।'], 'HISTORIC', 0, 23.7086, 90.406],
      [['Star Mosque', 'তারা মসজিদ'], ['Mosque decorated with star shaped tiles.', 'তারা নকশার টাইলে সাজানো মসজিদ।'], 'RELIGIOUS', 0, 23.7155, 90.4012],
      [['Sadarghat', 'সদরঘাট'], ['Busy river port on the Buriganga. Take a small boat.', 'বুড়িগঙ্গার ব্যস্ত নদীবন্দর। ছোট নৌকায় চড়ুন।'], 'VIEWPOINT', 0, 23.7058, 90.4106],
      [['Dhakeshwari Temple', 'ঢাকেশ্বরী মন্দির'], ['The national temple of Bangladesh.', 'বাংলাদেশের জাতীয় মন্দির।'], 'RELIGIOUS', 0, 23.723, 90.3878],
    ],
    foods: [
      [['Kacchi biryani', 'কাচ্চি বিরিয়ানি'], ['Mutton and rice cooked together in a sealed pot.', 'মুখবন্ধ হাঁড়িতে একসাথে রান্না খাসি আর চাল।'], '250–450 BDT', [['Biryani houses', 'Nazira Bazar and Bangshal']]],
      [['Bakarkhani', 'বাকরখানি'], ['Crisp layered bread for tea time.', 'চায়ের সাথে মচমচে স্তরের রুটি।'], '10–20 BDT each', [['Bakeries', 'Lalbagh and Chankharpul']]],
      [['Beef chaap and sutli kebab', 'গরুর চাপ আর সুতলি কাবাব'], ['Grilled meat with naan, best in the evening.', 'নানের সাথে গ্রিল করা মাংস, সন্ধ্যায় সেরা।'], '150–350 BDT', [['Kebab stalls', 'Chawkbazar and Nazira Bazar']]],
    ],
  },
  {
    slug: 'sonargaon', district: 'narayanganj', name: ['Sonargaon', 'সোনারগাঁও'], lat: 23.6466, lng: 90.6006, budget: 2200,
    cover: `${W}/9/96/%E0%A6%B8%E0%A7%8B%E0%A6%A8%E0%A6%BE%E0%A6%B0%E0%A6%97%E0%A6%BE%E0%A6%81%E0%A6%93_%E0%A6%AA%E0%A6%BE%E0%A6%A8%E0%A6%BE%E0%A6%AE_%E0%A6%A8%E0%A6%97%E0%A6%B0_%E0%A6%AA%E0%A7%81%E0%A6%B0%E0%A6%BE%E0%A6%A4%E0%A6%A8_%E0%A6%B8%E0%A7%8D%E0%A6%A5%E0%A6%BE%E0%A6%AA%E0%A6%A8%E0%A6%BE-2.jpg/1280px-%E0%A6%B8%E0%A7%8B%E0%A6%A8%E0%A6%BE%E0%A6%B0%E0%A6%97%E0%A6%BE%E0%A6%81%E0%A6%93_%E0%A6%AA%E0%A6%BE%E0%A6%A8%E0%A6%BE%E0%A6%AE_%E0%A6%A8%E0%A6%97%E0%A6%B0_%E0%A6%AA%E0%A7%81%E0%A6%B0%E0%A6%BE%E0%A6%A4%E0%A6%A8_%E0%A6%B8%E0%A7%8D%E0%A6%A5%E0%A6%BE%E0%A6%AA%E0%A6%A8%E0%A6%BE-2.jpg`,
    summary: ['The old capital of Bengal, a day trip from Dhaka.', 'বাংলার প্রাচীন রাজধানী, ঢাকা থেকে এক দিনের ভ্রমণ।'],
    description: ['Walk the abandoned merchant street of Panam Nagar and the folk art museum.', 'পানাম নগরের পরিত্যক্ত বণিক সড়ক আর লোকশিল্প জাদুঘর ঘুরে দেখুন।'],
    bestTime: ['November to February', 'নভেম্বর থেকে ফেব্রুয়ারি'],
    sights: [
      [['Panam Nagar', 'পানাম নগর'], ['Street of 19th century merchant houses.', 'উনিশ শতকের বণিকদের বাড়ির সারি।'], 'HISTORIC', 0, 23.6486, 90.5975],
      [['Folk Art and Crafts Museum', 'লোক ও কারুশিল্প জাদুঘর'], ['Crafts of Bengal in the Sardar Bari palace.', 'সরদার বাড়িতে বাংলার কারুশিল্প।'], 'HISTORIC', 0, 23.6464, 90.6018],
      [['Goaldi Mosque', 'গোয়ালদী মসজিদ'], ['Single dome mosque from the Sultanate era.', 'সুলতানি আমলের এক গম্বুজ মসজিদ।'], 'RELIGIOUS', 0, 23.6436, 90.6128],
    ],
    foods: [],
  },
  {
    slug: 'nikli-haor', district: 'kishoreganj', name: ['Nikli Haor', 'নিকলী হাওর'], lat: 24.3236, lng: 90.9406, budget: 2400,
    cover: `${W}/e/ec/Nikli_haor-_under_water_field.jpg/1280px-Nikli_haor-_under_water_field.jpg`,
    summary: ['A sea of water in the monsoon, with a road through it.', 'বর্ষায় পানির সাগর, মাঝ দিয়ে চলে গেছে সড়ক।'],
    description: ['Take a boat on the haor and drive the Itna Mithamoin road.', 'হাওরে নৌকায় ঘুরুন আর ইটনা-মিঠামইন সড়ক ধরে যান।'],
    bestTime: ['July to October', 'জুলাই থেকে অক্টোবর'],
    sights: [
      [['Nikli Beribadh', 'নিকলী বেড়িবাঁধ'], ['Embankment with boats for hire.', 'নৌকা ভাড়ার ঘাটসহ বেড়িবাঁধ।'], 'VIEWPOINT', 0, 24.3236, 90.9406],
      [['Itna Mithamoin Road', 'ইটনা-মিঠামইন সড়ক'], ['Road that runs through the middle of the haor.', 'হাওরের মাঝ দিয়ে যাওয়া সড়ক।'], 'VIEWPOINT', 0, 24.47, 91.03],
      [['Sholakia Eidgah', 'শোলাকিয়া ঈদগাহ'], ['Home of the largest Eid prayer in the country.', 'দেশের সবচেয়ে বড় ঈদ জামাতের মাঠ।'], 'RELIGIOUS', 0, 24.438, 90.78],
    ],
    foods: [
      [['Haor fish curry', 'হাওরের মাছের ঝোল'], ['Freshwater fish straight from the haor.', 'হাওর থেকে ধরা মিঠাপানির মাছ।'], '150–400 BDT', [['Local hotels', 'Nikli Bazar']]],
    ],
  },
  {
    slug: 'bhawal', district: 'gazipur', name: ['Bhawal National Park', 'ভাওয়াল জাতীয় উদ্যান'], lat: 24.12, lng: 90.395, budget: 2000,
    cover: `${W}/2/25/A_Road_of_Bhawal_Nationa_Park%2C_Gazipur.jpg/1280px-A_Road_of_Bhawal_Nationa_Park%2C_Gazipur.jpg`,
    summary: ['Sal forest picnic spot near Dhaka.', 'ঢাকার কাছে শাল বনের পিকনিক স্পট।'],
    description: ['Walk the sal forest trails and rest by the lake.', 'শাল বনের পথে হাঁটুন, লেকের পাশে বিশ্রাম নিন।'],
    bestTime: ['November to February', 'নভেম্বর থেকে ফেব্রুয়ারি'],
    sights: [
      [['Bhawal forest trails', 'ভাওয়াল বনের পথ'], ['Shaded walking paths through sal trees.', 'শাল গাছের ছায়ায় হাঁটার পথ।'], 'PARK', 0, 24.12, 90.395],
    ],
    foods: [],
  },

  // ---------------------------------------------------------------- Sylhet division
  {
    slug: 'sylhet', district: 'sylhet', name: ['Sylhet', 'সিলেট'], lat: 24.8949, lng: 91.8687, budget: 3500, featured: true,
    cover: `${W}/f/f6/%E0%A6%AA%E0%A6%BE%E0%A6%A8%E0%A6%BF%E0%A6%A4%E0%A7%87_%E0%A6%A8%E0%A6%BF%E0%A6%AE%E0%A6%9C%E0%A7%8D%E0%A6%9C%E0%A6%BF%E0%A6%A4_%E0%A6%B0%E0%A6%BE%E0%A6%A4%E0%A6%BE%E0%A6%B0%E0%A6%97%E0%A7%81%E0%A6%B2_%E0%A6%9C%E0%A6%B2%E0%A6%BE%E0%A6%AC%E0%A6%A8%E0%A7%87%E0%A6%B0_%E0%A6%97%E0%A6%BE%E0%A6%9B.jpg/1280px-%E0%A6%AA%E0%A6%BE%E0%A6%A8%E0%A6%BF%E0%A6%A4%E0%A7%87_%E0%A6%A8%E0%A6%BF%E0%A6%AE%E0%A6%9C%E0%A7%8D%E0%A6%9C%E0%A6%BF%E0%A6%A4_%E0%A6%B0%E0%A6%BE%E0%A6%A4%E0%A6%BE%E0%A6%B0%E0%A6%97%E0%A7%81%E0%A6%B2_%E0%A6%9C%E0%A6%B2%E0%A6%BE%E0%A6%AC%E0%A6%A8%E0%A7%87%E0%A6%B0_%E0%A6%97%E0%A6%BE%E0%A6%9B.jpg`,
    summary: ['Swamp forest, stone rivers and tea gardens.', 'জলাবন, পাথরের নদী আর চা বাগান।'],
    description: ['Ratargul by boat, the white stones of Bholaganj and the shrine of Shah Jalal.', 'নৌকায় রাতারগুল, ভোলাগঞ্জের সাদা পাথর আর শাহজালালের মাজার।'],
    bestTime: ['June to October', 'জুন থেকে অক্টোবর'],
    sights: [
      [['Shah Jalal Shrine', 'হযরত শাহজালালের মাজার'], ['The most visited shrine in the country.', 'দেশের সবচেয়ে বেশি মানুষের যাওয়া মাজার।'], 'RELIGIOUS', 0, 24.9006, 91.8706],
      [['Bholaganj Sada Pathor', 'ভোলাগঞ্জ সাদা পাথর'], ['Clear water over white stones at the border.', 'সীমান্তে সাদা পাথরের উপর স্বচ্ছ পানি।'], 'VIEWPOINT', 0, 25.235, 91.84],
      [['Bichanakandi', 'বিছানাকান্দি'], ['Stone bed river under the Meghalaya hills.', 'মেঘালয়ের পাহাড়ের নিচে পাথরের বিছানা।'], 'VIEWPOINT', 0, 25.18, 91.88],
      [['Malnichhara Tea Estate', 'মালনীছড়া চা বাগান'], ['The oldest tea garden of the subcontinent.', 'উপমহাদেশের সবচেয়ে পুরোনো চা বাগান।'], 'PARK', 0, 24.921, 91.878],
    ],
    foods: [
      [['Shatkora beef', 'সাতকরা গরুর মাংস'], ['Beef curry with the bitter citrus shatkora.', 'টক সাতকরা দিয়ে রান্না গরুর মাংস।'], '250–450 BDT', [['Local restaurants', 'Zindabazar, Sylhet']]],
      [['Akhni pulao', 'আখনি পোলাও'], ['Sylheti spiced rice with meat.', 'মাংস দিয়ে সিলেটি মসলাদার পোলাও।'], '150–300 BDT', [['Local restaurants', 'Zindabazar and Amberkhana']]],
    ],
  },
  {
    slug: 'jaflong', district: 'sylhet', name: ['Jaflong', 'জাফলং'], lat: 25.1636, lng: 92.0175, budget: 3000, featured: true,
    cover: `${U}/6/66/Boat_in_river%2C_Bangladesh.jpg`,
    summary: ['Stone river under the hills of Meghalaya.', 'মেঘালয়ের পাহাড়ের নিচে পাথুরে নদী।'],
    description: ['See the Dawki bridge from the Piyain, visit a Khasia village and the green water of Lalakhal.', 'পিয়াইন থেকে ডাউকি সেতু দেখুন, খাসিয়া পুঞ্জি আর লালাখালের সবুজ পানি ঘুরে আসুন।'],
    bestTime: ['June to October', 'জুন থেকে অক্টোবর'],
    sights: [
      [['Piyain River', 'পিয়াইন নদী'], ['Clear river with stones and boats.', 'পাথর আর নৌকায় ভরা স্বচ্ছ নদী।'], 'VIEWPOINT', 0, 25.165, 92.015],
      [['Zero Point', 'জিরো পয়েন্ট'], ['View of the Dawki suspension bridge.', 'ডাউকি ঝুলন্ত সেতুর দৃশ্য।'], 'VIEWPOINT', 0, 25.17, 92.017],
      [['Khasia Punji', 'খাসিয়া পুঞ্জি'], ['Betel leaf village of the Khasia people.', 'খাসিয়াদের পানের গ্রাম।'], 'OTHER', 0, 25.159, 92.023],
      [['Lalakhal', 'লালাখাল'], ['River with turquoise water, best by boat.', 'নীলচে সবুজ পানির নদী, নৌকায় সেরা।'], 'VIEWPOINT', 0, 25.12, 92.13],
    ],
    foods: [],
  },
  {
    slug: 'sreemangal', district: 'moulvibazar', name: ['Sreemangal', 'শ্রীমঙ্গল'], lat: 24.3065, lng: 91.7296, budget: 3200, featured: true,
    cover: `${W}/1/1e/Sreemangal_tea_garden_2017-08-20.jpg/1280px-Sreemangal_tea_garden_2017-08-20.jpg`,
    summary: ['The tea capital, with rain forest and lakes.', 'চায়ের রাজধানী, রেইন ফরেস্ট আর হাওর।'],
    description: ['Walk the tea estates, try seven layer tea, explore Lawachara and Madhabkunda.', 'চা বাগানে হাঁটুন, সাত রঙের চা খান, লাউয়াছড়া আর মাধবকুণ্ড ঘুরে আসুন।'],
    bestTime: ['June to October', 'জুন থেকে অক্টোবর'],
    sights: [
      [['Madhabkunda Waterfall', 'মাধবকুণ্ড জলপ্রপাত'], ['One of the tallest waterfalls in Bangladesh.', 'বাংলাদেশের সবচেয়ে উঁচু জলপ্রপাতগুলোর একটি।'], 'WATERFALL', 0, 24.6377, 92.2209],
      [['Baikka Beel', 'বাইক্কা বিল'], ['Wetland sanctuary for winter birds.', 'শীতের পাখির জলাভূমি অভয়াশ্রম।'], 'PARK', 0, 24.346, 91.685],
      [['Tea gardens', 'চা বাগান'], ['Endless rows of tea around town.', 'শহর ঘিরে অসংখ্য চা গাছের সারি।'], 'PARK', 0, 24.29, 91.74],
    ],
    foods: [],
  },
  {
    slug: 'tanguar-haor', district: 'sunamganj', name: ['Tanguar Haor', 'টাঙ্গুয়ার হাওর'], lat: 25.15, lng: 91.07, budget: 4000,
    cover: `${W}/6/62/Tanguar_Haor_1.jpg/1280px-Tanguar_Haor_1.jpg`,
    summary: ['A vast wetland you explore by houseboat.', 'বিশাল জলাভূমি, ঘুরতে হয় হাউসবোটে।'],
    description: ['Stay a night on a houseboat, swim at the watchtower and see Niladri Lake.', 'এক রাত হাউসবোটে থাকুন, ওয়াচটাওয়ারে সাঁতার কাটুন, নীলাদ্রি লেক দেখুন।'],
    bestTime: ['July to October', 'জুলাই থেকে অক্টোবর'],
    sights: [
      [['Watchtower', 'ওয়াচটাওয়ার'], ['Swamp trees and clear water for a swim.', 'জলাবনের গাছ আর সাঁতারের স্বচ্ছ পানি।'], 'VIEWPOINT', 0, 25.13, 91.07],
      [['Niladri Lake', 'নীলাদ্রি লেক'], ['Blue lake of an old limestone quarry.', 'পুরোনো চুনাপাথর খনির নীল লেক।'], 'VIEWPOINT', 0, 25.169, 91.15],
      [['Barikkatila', 'বারিক্কা টিলা'], ['Hill view over the Jadukata river.', 'যাদুকাটা নদীর উপর টিলার দৃশ্য।'], 'HILL', 0, 25.15, 91.21],
      [['Shimul Bagan', 'শিমুল বাগান'], ['Silk cotton garden that turns red in February.', 'ফেব্রুয়ারিতে লাল হয়ে ওঠা শিমুল বাগান।'], 'PARK', 0, 25.16, 91.23],
    ],
    foods: [
      [['Haor fish on the boat', 'নৌকায় হাওরের মাছ'], ['Houseboat cooks make fresh fish curry.', 'হাউসবোটের রাঁধুনিরা তাজা মাছ রান্না করেন।'], 'Included in boat packages', [['Houseboats', 'Tahirpur ghat, Sunamganj']]],
    ],
  },

  // ---------------------------------------------------------------- Khulna division
  {
    slug: 'sundarbans', district: 'khulna', name: ['Sundarbans', 'সুন্দরবন'], lat: 22.0, lng: 89.5, budget: 6000, featured: true,
    cover: `${W}/6/6b/Save_the_sundarbans_20.jpg/1280px-Save_the_sundarbans_20.jpg`,
    summary: ['The largest mangrove forest and home of the Royal Bengal tiger.', 'সবচেয়ে বড় ম্যানগ্রোভ বন, রয়েল বেঙ্গল টাইগারের আবাস।'],
    description: ['Book a 2 to 3 day guided boat tour from Khulna or Mongla.', 'খুলনা বা মংলা থেকে ২–৩ দিনের গাইডসহ নৌকা ভ্রমণ বুক করুন।'],
    bestTime: ['November to February', 'নভেম্বর থেকে ফেব্রুয়ারি'],
    sights: [
      [['Kotka', 'কটকা'], ['Deer, a watchtower and a forest beach.', 'হরিণ, ওয়াচটাওয়ার আর বনের সৈকত।'], 'PARK', 0, 21.85, 89.78],
      [['Harbaria', 'হারবাড়িয়া'], ['Wooden walkway into the mangroves.', 'ম্যানগ্রোভের ভেতর কাঠের হাঁটাপথ।'], 'PARK', 0, 22.35, 89.63],
      [['Hiron Point', 'হিরণ পয়েন্ট'], ['Sanctuary at the southern tip of the forest.', 'বনের দক্ষিণ প্রান্তের অভয়াশ্রম।'], 'PARK', 0, 21.82, 89.48],
    ],
    foods: [
      [['Sundarbans honey', 'সুন্দরবনের মধু'], ['Wild honey from the mangrove flowers.', 'ম্যানগ্রোভ ফুলের বুনো মধু।'], '800–1500 BDT per kg', [['Honey sellers', 'Mongla and Khulna']]],
    ],
  },
  {
    slug: 'bagerhat', district: 'bagerhat', name: ['Bagerhat', 'বাগেরহাট'], lat: 22.6748, lng: 89.7417, budget: 2500,
    cover: `${W}/4/4f/Sixty_Dome_Mosque%2CBagerhat.jpg/1280px-Sixty_Dome_Mosque%2CBagerhat.jpg`,
    summary: ['The mosque city of Khan Jahan Ali, a World Heritage Site.', 'খান জাহান আলীর মসজিদের শহর, বিশ্ব ঐতিহ্য।'],
    description: ['See the Sixty Dome Mosque and the shrine of Khan Jahan Ali.', 'ষাট গম্বুজ মসজিদ আর খান জাহান আলীর মাজার দেখুন।'],
    bestTime: ['November to February', 'নভেম্বর থেকে ফেব্রুয়ারি'],
    sights: [
      [['Sixty Dome Mosque', 'ষাট গম্বুজ মসজিদ'], ['15th century mosque with 77 domes.', '৭৭টি গম্বুজের পনেরো শতকের মসজিদ।'], 'RELIGIOUS', 0, 22.6744, 89.7419],
      [['Khan Jahan Ali Shrine', 'খান জাহান আলীর মাজার'], ['Tomb beside a pond with crocodiles.', 'কুমিরের দিঘির পাশে মাজার।'], 'RELIGIOUS', 0, 22.6628, 89.7684],
      [['Nine Dome Mosque', 'নয় গম্বুজ মসজিদ'], ['Small mosque by the Thakur Dighi.', 'ঠাকুর দিঘির পাশে ছোট মসজিদ।'], 'RELIGIOUS', 0, 22.664, 89.764],
    ],
    foods: [
      [['Chui jhal meat', 'চুইঝাল মাংস'], ['Meat cooked with the hot chui vine stem.', 'ঝাল চুই লতা দিয়ে রান্না মাংস।'], '250–450 BDT', [['Local restaurants', 'Khulna and Bagerhat']]],
    ],
  },
  {
    slug: 'kushtia', district: 'kushtia', name: ['Kushtia', 'কুষ্টিয়া'], lat: 23.9013, lng: 89.12, budget: 2400,
    cover: `${U}/1/19/Fakir_Lalon_Shah.jpg`,
    summary: ['Land of Lalon songs and Tagore\'s Kuthibari.', 'লালনের গান আর রবীন্দ্রনাথের কুঠিবাড়ির দেশ।'],
    description: ['Hear baul songs at the Lalon shrine and visit Shilaidaha.', 'লালনের আখড়ায় বাউল গান শুনুন, শিলাইদহ ঘুরে আসুন।'],
    bestTime: ['October to March (Lalon festival in October)', 'অক্টোবর থেকে মার্চ (অক্টোবরে লালন উৎসব)'],
    sights: [
      [['Lalon Shah Shrine', 'লালন শাহের মাজার'], ['Akhra of the mystic poet at Cheuriya.', 'ছেঁউড়িয়ায় মরমী কবির আখড়া।'], 'RELIGIOUS', 0, 23.899, 89.146],
      [['Rabindra Kuthibari', 'রবীন্দ্র কুঠিবাড়ি'], ['Tagore\'s house at Shilaidaha.', 'শিলাইদহে রবীন্দ্রনাথের বাড়ি।'], 'HISTORIC', 0, 23.922, 89.22],
      [['Hardinge Bridge', 'হার্ডিঞ্জ ব্রিজ'], ['Old railway bridge over the Padma at Paksey.', 'পাকশীতে পদ্মার উপর পুরোনো রেলসেতু।'], 'VIEWPOINT', 0, 24.057, 89.027],
    ],
    foods: [
      [['Tilkhaja', 'তিলের খাজা'], ['Sesame and sugar sweet Kushtia is known for.', 'কুষ্টিয়ার বিখ্যাত তিল আর চিনির মিষ্টি।'], '150–300 BDT per kg', [['Sweet shops', 'Kushtia town']]],
    ],
  },

  // ---------------------------------------------------------------- Barishal division
  {
    slug: 'kuakata', district: 'patuakhali', name: ['Kuakata', 'কুয়াকাটা'], lat: 21.8167, lng: 90.1214, budget: 3000, featured: true,
    cover: `${W}/1/13/Sunset%21_Their_best_moment_together.jpg/1280px-Sunset%21_Their_best_moment_together.jpg`,
    summary: ['See both sunrise and sunset over the sea.', 'সমুদ্রে সূর্যোদয় আর সূর্যাস্ত দুটোই দেখুন।'],
    description: ['Rakhine villages, a Buddhist temple and mangrove forest by the sea.', 'রাখাইন পল্লী, বৌদ্ধ মন্দির আর সাগরপাড়ের ম্যানগ্রোভ বন।'],
    bestTime: ['October to March', 'অক্টোবর থেকে মার্চ'],
    sights: [
      [['Kuakata Sea Beach', 'কুয়াকাটা সৈকত'], ['18 km beach facing south.', 'দক্ষিণমুখী ১৮ কিমি সৈকত।'], 'BEACH', 0, 21.815, 90.119],
      [['Fatrar Char', 'ফাতরার চর'], ['Mangrove forest across the channel by boat.', 'নৌকায় খাল পার হয়ে ম্যানগ্রোভ বন।'], 'PARK', 0, 21.83, 90.06],
      [['Misripara Buddhist Temple', 'মিশ্রিপাড়া বৌদ্ধ মন্দির'], ['Temple with a large Buddha statue.', 'বড় বুদ্ধমূর্তিসহ মন্দির।'], 'RELIGIOUS', 0, 21.864, 90.188],
      [['Gangamati Forest', 'গঙ্গামতির বন'], ['Best spot for sunrise.', 'সূর্যোদয়ের সেরা জায়গা।'], 'VIEWPOINT', 0, 21.827, 90.183],
    ],
    foods: [
      [['Crab fry', 'কাঁকড়া ফ্রাই'], ['Fried crab from the beach stalls.', 'সৈকতের দোকানের ভাজা কাঁকড়া।'], '150–400 BDT', [['Beach stalls', 'Kuakata zero point']]],
    ],
  },
  {
    slug: 'barishal', district: 'barishal', name: ['Barishal', 'বরিশাল'], lat: 22.701, lng: 90.3535, budget: 2600,
    cover: `${W}/7/78/Barisal_Launch_Terninal.jpg/1280px-Barisal_Launch_Terninal.jpg`,
    summary: ['Rivers, floating markets and the launch trip from Dhaka.', 'নদী, ভাসমান হাট আর ঢাকা থেকে লঞ্চ ভ্রমণ।'],
    description: ['Come by overnight launch, see the floating guava market and Durga Sagar.', 'রাতের লঞ্চে আসুন, ভাসমান পেয়ারার হাট আর দুর্গাসাগর দেখুন।'],
    bestTime: ['July to September for the guava market', 'পেয়ারার হাটের জন্য জুলাই থেকে সেপ্টেম্বর'],
    sights: [
      [['Floating guava market', 'ভাসমান পেয়ারার হাট'], ['Boats full of guava at Bhimruli.', 'ভীমরুলিতে পেয়ারাভর্তি নৌকা।'], 'MARKET', 0, 22.7, 90.16],
      [['Durga Sagar', 'দুর্গাসাগর'], ['Huge old pond with an island in the middle.', 'মাঝে দ্বীপসহ বিশাল পুরোনো দিঘি।'], 'PARK', 0, 22.763, 90.254],
      [['Guthia Mosque', 'গুঠিয়া মসজিদ'], ['Large modern mosque complex with gardens.', 'বাগানসহ বড় আধুনিক মসজিদ কমপ্লেক্স।'], 'RELIGIOUS', 0, 22.83, 90.23],
      [['Bibir Pukur', 'বিবির পুকুর'], ['Pond in the city centre for an evening walk.', 'সন্ধ্যায় হাঁটার জন্য শহরের মাঝের পুকুর।'], 'PARK', 0, 22.7016, 90.37],
    ],
    foods: [
      [['Fresh guava', 'তাজা পেয়ারা'], ['Buy straight from the boats.', 'সরাসরি নৌকা থেকে কিনুন।'], '30–60 BDT per kg', [['Floating market', 'Bhimruli, Jhalokati']]],
    ],
  },

  // ---------------------------------------------------------------- Rajshahi division
  {
    slug: 'rajshahi', district: 'rajshahi', name: ['Rajshahi', 'রাজশাহী'], lat: 24.3745, lng: 88.6042, budget: 2600,
    cover: `${W}/6/66/Rajshahi_city_%283%29.jpg/1280px-Rajshahi_city_%283%29.jpg`,
    summary: ['Clean city on the Padma, mangoes and old temples.', 'পদ্মাপাড়ের পরিচ্ছন্ন শহর, আম আর প্রাচীন মন্দির।'],
    description: ['Evening by the Padma, Varendra Museum, Puthia temples and day trips to Natore and Chapainawabganj.', 'সন্ধ্যায় পদ্মাপাড়, বরেন্দ্র জাদুঘর, পুঠিয়ার মন্দির আর নাটোর ও চাঁপাইনবাবগঞ্জে দিনভ্রমণ।'],
    bestTime: ['May to July for mangoes, November to February for weather', 'আমের জন্য মে থেকে জুলাই, আবহাওয়ার জন্য নভেম্বর থেকে ফেব্রুয়ারি'],
    sights: [
      [['Padma riverside (T-Badh)', 'পদ্মাপাড় (টি-বাঁধ)'], ['Sunset walk by the river.', 'নদীর পাড়ে সূর্যাস্তে হাঁটা।'], 'VIEWPOINT', 0, 24.361, 88.601],
      [['Varendra Research Museum', 'বরেন্দ্র গবেষণা জাদুঘর'], ['The oldest museum of Bangladesh.', 'বাংলাদেশের সবচেয়ে পুরোনো জাদুঘর।'], 'HISTORIC', 0, 24.364, 88.595],
      [['Puthia Temple Complex', 'পুঠিয়া মন্দির কমপ্লেক্স'], ['Terracotta temples around a palace.', 'রাজবাড়ি ঘিরে পোড়ামাটির মন্দির।'], 'RELIGIOUS', 0, 24.363, 88.84],
      [['Bagha Mosque', 'বাঘা মসজিদ'], ['16th century mosque with terracotta.', 'পোড়ামাটির কাজের ষোলো শতকের মসজিদ।'], 'RELIGIOUS', 0, 24.195, 88.837],
      [['Natore Rajbari', 'নাটোর রাজবাড়ি'], ['Palace of Rani Bhabani with ponds.', 'দিঘিসহ রানী ভবানীর রাজবাড়ি।'], 'HISTORIC', 0, 24.4206, 88.9768],
      [['Choto Sona Mosque', 'ছোট সোনা মসজিদ'], ['Sultanate era stone mosque in Chapainawabganj.', 'চাঁপাইনবাবগঞ্জে সুলতানি আমলের পাথরের মসজিদ।'], 'RELIGIOUS', 0, 24.8325, 88.1478],
    ],
    foods: [
      [['Mango', 'আম'], ['Himsagar, Langra and Fazli from the orchards.', 'বাগানের হিমসাগর, ল্যাংড়া আর ফজলি।'], '80–200 BDT per kg', [['Mango market', 'Kansat, Chapainawabganj'], ['Mango market', 'Baneshwar, Rajshahi']]],
      [['Kalai roti', 'কালাই রুটি'], ['Lentil flour flatbread with chilli and onion mash.', 'মরিচ-পেঁয়াজ ভর্তার সাথে কালাই রুটি।'], '30–100 BDT', [['Roadside stalls', 'Rajshahi and Chapainawabganj']]],
      [['Natore kachagolla', 'নাটোরের কাঁচাগোল্লা'], ['Soft sweet made from fresh cottage cheese.', 'তাজা ছানার নরম মিষ্টি।'], '500–700 BDT per kg', [['Sweet shops', 'Natore town']]],
    ],
  },
  {
    slug: 'mahasthangarh', district: 'bogura', name: ['Mahasthangarh', 'মহাস্থানগড়'], lat: 24.9611, lng: 89.3436, budget: 2300,
    cover: `${W}/0/06/BD_Mahasthangarh1_without_people.jpg/1280px-BD_Mahasthangarh1_without_people.jpg`,
    summary: ['The oldest city site in Bangladesh, near Bogura.', 'বগুড়ার কাছে বাংলাদেশের সবচেয়ে পুরোনো নগরের নিদর্শন।'],
    description: ['Walk the ancient walls, see the museum and eat Bogura curd.', 'প্রাচীন প্রাচীরে হাঁটুন, জাদুঘর দেখুন আর বগুড়ার দই খান।'],
    bestTime: ['November to February', 'নভেম্বর থেকে ফেব্রুয়ারি'],
    sights: [
      [['Mahasthangarh citadel', 'মহাস্থানগড় দুর্গনগরী'], ['Walls of the ancient city of Pundranagar.', 'প্রাচীন পুণ্ড্রনগরের প্রাচীর।'], 'HISTORIC', 0, 24.9611, 89.3436],
      [['Mahasthan Museum', 'মহাস্থান জাদুঘর'], ['Finds from the citadel.', 'দুর্গনগরীর প্রত্নবস্তু।'], 'HISTORIC', 0, 24.968, 89.344],
      [["Behula's Bashor Ghor", 'বেহুলার বাসর ঘর'], ['Brick mound linked with the legend of Behula.', 'বেহুলার কাহিনির সাথে জড়িত ইটের ঢিবি।'], 'HISTORIC', 0, 24.945, 89.355],
    ],
    foods: [
      [['Bogura doi', 'বগুড়ার দই'], ['Sweet curd set in clay pots.', 'মাটির হাঁড়িতে জমানো মিষ্টি দই।'], '200–350 BDT per pot', [['Sweet shops', 'Satmatha, Bogura']]],
      [['Kotkoti', 'কটকটি'], ['Crunchy fried sweet sold at Mahasthan.', 'মহাস্থানে বিক্রি হওয়া মচমচে ভাজা মিষ্টি।'], '150–250 BDT per kg', [['Stalls', 'Mahasthan shrine area']]],
    ],
  },
  {
    slug: 'paharpur', district: 'naogaon', name: ['Paharpur', 'পাহাড়পুর'], lat: 25.0313, lng: 88.9769, budget: 2200,
    cover: `${W}/4/42/Paharpur_Buddhist_Bihar.jpg/1280px-Paharpur_Buddhist_Bihar.jpg`,
    summary: ['Somapura Mahavihara, a World Heritage Buddhist monastery.', 'সোমপুর মহাবিহার, বিশ্ব ঐতিহ্যের বৌদ্ধ বিহার।'],
    description: ['One of the largest monasteries south of the Himalayas.', 'হিমালয়ের দক্ষিণে সবচেয়ে বড় বিহারগুলোর একটি।'],
    bestTime: ['November to February', 'নভেম্বর থেকে ফেব্রুয়ারি'],
    sights: [
      [['Somapura Mahavihara', 'সোমপুর মহাবিহার'], ['8th century monastery with a central temple.', 'কেন্দ্রীয় মন্দিরসহ অষ্টম শতকের বিহার।'], 'HISTORIC', 0, 25.0313, 88.9769],
      [['Paharpur Museum', 'পাহাড়পুর জাদুঘর'], ['Terracotta plaques and statues from the site.', 'বিহারের পোড়ামাটির ফলক আর মূর্তি।'], 'HISTORIC', 0, 25.03, 88.976],
    ],
    foods: [],
  },

  // ---------------------------------------------------------------- Rangpur division
  {
    slug: 'dinajpur', district: 'dinajpur', name: ['Dinajpur', 'দিনাজপুর'], lat: 25.6279, lng: 88.6332, budget: 2400,
    cover: `${W}/0/06/Kantaji_Temple_Dinajpur_Bangladesh_%2812%29.JPG/1280px-Kantaji_Temple_Dinajpur_Bangladesh_%2812%29.JPG`,
    summary: ['Kantaji temple, Ramsagar and the best litchi.', 'কান্তজীর মন্দির, রামসাগর আর সেরা লিচু।'],
    description: ['See the terracotta of Kantaji and rest at Ramsagar.', 'কান্তজীর পোড়ামাটির কাজ দেখুন, রামসাগরে বিশ্রাম নিন।'],
    bestTime: ['November to February, May to June for litchi', 'নভেম্বর থেকে ফেব্রুয়ারি, লিচুর জন্য মে-জুন'],
    sights: [
      [['Kantaji Temple', 'কান্তজীর মন্দির'], ['18th century temple covered in terracotta.', 'পোড়ামাটিতে মোড়া আঠারো শতকের মন্দির।'], 'RELIGIOUS', 0, 25.79, 88.667],
      [['Ramsagar', 'রামসাগর'], ['Huge man made lake in a national park.', 'জাতীয় উদ্যানে বিশাল কৃত্রিম দিঘি।'], 'PARK', 0, 25.553, 88.626],
      [['Dinajpur Rajbari', 'দিনাজপুর রাজবাড়ি'], ['Palace of the Dinajpur Rajas.', 'দিনাজপুরের রাজাদের প্রাসাদ।'], 'HISTORIC', 0, 25.64, 88.65],
    ],
    foods: [
      [['Dinajpur litchi', 'দিনাজপুরের লিচু'], ['Bombai and China 3 litchi, very sweet.', 'বোম্বাই আর চায়না-৩ লিচু, খুব মিষ্টি।'], '300–600 BDT per 100', [['Litchi market', 'Dinajpur town']]],
      [['Kataribhog polao', 'কাটারিভোগ পোলাও'], ['Fragrant local rice cooked as polao.', 'সুগন্ধি স্থানীয় চালের পোলাও।'], '150–300 BDT', [['Local restaurants', 'Dinajpur town']]],
    ],
  },
  {
    slug: 'rangpur', district: 'rangpur', name: ['Rangpur', 'রংপুর'], lat: 25.7439, lng: 89.2752, budget: 2300,
    cover: `${U}/b/bb/Tajhat_Palace_Rangpur_city.jpg`,
    summary: ['Tajhat Palace and the home of Begum Rokeya.', 'তাজহাট জমিদার বাড়ি আর বেগম রোকেয়ার জন্মভূমি।'],
    description: ['Visit Tajhat Palace museum and Pairaband.', 'তাজহাট জাদুঘর আর পায়রাবন্দ ঘুরে আসুন।'],
    bestTime: ['November to February', 'নভেম্বর থেকে ফেব্রুয়ারি'],
    sights: [
      [['Tajhat Palace', 'তাজহাট জমিদার বাড়ি'], ['White marble palace, now a museum.', 'সাদা মার্বেলের প্রাসাদ, এখন জাদুঘর।'], 'HISTORIC', 0, 25.718, 89.26],
      [['Begum Rokeya Memorial', 'বেগম রোকেয়া স্মৃতিকেন্দ্র'], ['Birthplace of Begum Rokeya at Pairaband.', 'পায়রাবন্দে বেগম রোকেয়ার জন্মস্থান।'], 'HISTORIC', 0, 25.62, 89.25],
    ],
    foods: [
      [['Haribhanga mango', 'হাড়িভাঙ্গা আম'], ['Fibreless mango from Mithapukur.', 'মিঠাপুকুরের আঁশহীন আম।'], '80–150 BDT per kg', [['Mango market', 'Mithapukur, Rangpur']]],
      [['Shidol bhorta', 'শিদল ভর্তা'], ['Fermented fish mash of the north.', 'উত্তরের গাঁজানো মাছের ভর্তা।'], '50–150 BDT', [['Local hotels', 'Rangpur town']]],
    ],
  },
  {
    slug: 'tetulia', district: 'panchagarh', name: ['Tetulia', 'তেঁতুলিয়া'], lat: 26.487, lng: 88.354, budget: 2600,
    cover: `${W}/9/9e/Kanchenjunga_view_from_Bangladesh.jpg/1280px-Kanchenjunga_view_from_Bangladesh.jpg`,
    summary: ['See Kanchenjunga from Bangladesh.', 'বাংলাদেশ থেকে কাঞ্চনজঙ্ঘা দেখুন।'],
    description: ['On clear mornings the Himalayas show up over the tea gardens.', 'পরিষ্কার সকালে চা বাগানের উপর হিমালয় দেখা যায়।'],
    bestTime: ['October to November for mountain views', 'পাহাড় দেখার জন্য অক্টোবর-নভেম্বর'],
    sights: [
      [['Tetulia Dak Bungalow', 'তেঁতুলিয়া ডাকবাংলো'], ['Viewpoint over the Mahananda river towards Kanchenjunga.', 'মহানন্দা পেরিয়ে কাঞ্চনজঙ্ঘার দিকে ভিউপয়েন্ট।'], 'VIEWPOINT', 0, 26.487, 88.354],
      [['Banglabandha Zero Point', 'বাংলাবান্ধা জিরো পয়েন্ট'], ['The northernmost point of Bangladesh.', 'বাংলাদেশের সবচেয়ে উত্তরের বিন্দু।'], 'VIEWPOINT', 0, 26.629, 88.421],
      [['Tetulia tea gardens', 'তেঁতুলিয়ার চা বাগান'], ['Flat land tea gardens of the north.', 'উত্তরের সমতলের চা বাগান।'], 'PARK', 0, 26.47, 88.4],
    ],
    foods: [],
  },

  // ---------------------------------------------------------------- Mymensingh division
  {
    slug: 'mymensingh', district: 'mymensingh', name: ['Mymensingh', 'ময়মনসিংহ'], lat: 24.7471, lng: 90.4203, budget: 2300,
    cover: `${W}/2/23/Shashi_Lodge_best_view.jpg/1280px-Shashi_Lodge_best_view.jpg`,
    summary: ['Brahmaputra riverside, Shashi Lodge and Muktagacha monda.', 'ব্রহ্মপুত্রের পাড়, শশী লজ আর মুক্তাগাছার মণ্ডা।'],
    description: ['Walk the riverside park, see Shashi Lodge and the Zainul Abedin museum.', 'নদীপাড়ের পার্কে হাঁটুন, শশী লজ আর জয়নুল আবেদিন সংগ্রহশালা দেখুন।'],
    bestTime: ['October to February', 'অক্টোবর থেকে ফেব্রুয়ারি'],
    sights: [
      [['Shashi Lodge', 'শশী লজ'], ['Zamindar palace with a marble fountain.', 'মার্বেলের ফোয়ারাসহ জমিদার প্রাসাদ।'], 'HISTORIC', 0, 24.756, 90.406],
      [['Brahmaputra riverside park', 'ব্রহ্মপুত্র পাড়ের পার্ক'], ['Riverside walk and boat rides.', 'নদীর পাড়ে হাঁটা আর নৌকা ভ্রমণ।'], 'PARK', 0, 24.761, 90.408],
      [['Zainul Abedin Museum', 'জয়নুল আবেদিন সংগ্রহশালা'], ['Works of the great painter.', 'মহান শিল্পীর চিত্রকর্ম।'], 'HISTORIC', 0, 24.762, 90.406],
      [['Muktagacha Zamindar Bari', 'মুক্তাগাছা জমিদার বাড়ি'], ['Old palace complex west of the city.', 'শহরের পশ্চিমে পুরোনো জমিদার বাড়ি।'], 'HISTORIC', 0, 24.765, 90.26],
    ],
    foods: [
      [['Muktagacha monda', 'মুক্তাগাছার মণ্ডা'], ['Soft milk sweet made for over 150 years.', '১৫০ বছরের বেশি ধরে তৈরি নরম দুধের মিষ্টি।'], '40–60 BDT each', [['Sweet shops', 'Muktagacha town']]],
    ],
  },
  {
    slug: 'birishiri', district: 'netrokona', name: ['Birishiri', 'বিরিশিরি'], lat: 25.13, lng: 90.65, budget: 2500,
    summary: ['China clay hills and a blue green lake.', 'চীনামাটির পাহাড় আর নীলচে সবুজ লেক।'],
    description: ['See the clay hills of Bijoypur and cross the Someshwari river.', 'বিজয়পুরের চীনামাটির পাহাড় দেখুন, সোমেশ্বরী নদী পার হোন।'],
    bestTime: ['October to March', 'অক্টোবর থেকে মার্চ'],
    sights: [
      [['Bijoypur China Clay Hills', 'বিজয়পুর চীনামাটির পাহাড়'], ['White clay hills with a blue green lake.', 'নীলচে সবুজ লেকসহ সাদা মাটির পাহাড়।'], 'HILL', 0, 25.16, 90.69],
      [['Someshwari River', 'সোমেশ্বরী নদী'], ['Clear river with sand banks.', 'বালুচরসহ স্বচ্ছ নদী।'], 'VIEWPOINT', 0, 25.134, 90.65],
      [['Ranikhong Church', 'রানীখং গির্জা'], ['Hilltop mission church by the river.', 'নদীর পাশে টিলার উপর মিশন গির্জা।'], 'RELIGIOUS', 0, 25.151, 90.66],
    ],
    foods: [
      [['Balish mishti', 'বালিশ মিষ্টি'], ['Pillow shaped sweet Netrokona is known for.', 'নেত্রকোনার বিখ্যাত বালিশের আকারের মিষ্টি।'], '100–300 BDT each', [['Sweet shops', 'Netrokona town']]],
    ],
  },
];
