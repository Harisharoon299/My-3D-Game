import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';
import { mulberry32 } from './textures.js';

/**
 * Karachi street life: local people who walk the sidewalks, run chai stalls and
 * rehris, play gully cricket, fly patangs, direct traffic, pray, take selfies at
 * Sea View and Mazar-e-Quaid, and talk to each other in Urdu. Only the people
 * near the player are drawn and animated, so the crowd stays cheap on phones.
 */

const PI = Math.PI;
const HIP_Y = 0.9;

const SKIN = [0xc68e63, 0xb97b52, 0xd39d72, 0xa96f48, 0x8d5a3a, 0xdcae86, 0xbf8256];
const KAMEEZ = [0xf2efe6, 0xe8e2d2, 0x9fc3d9, 0xc9d8b6, 0xe6c9a8, 0xd9b8c4, 0xb7c4d6, 0xf0d9a8, 0x8fb3a0, 0xd6d0c4];
const TROUSERS = [0x2f3d52, 0x3b3f45, 0x4a5a6a, 0x5c5346, 0x27313d, 0x6e6656];
const FEMALE = [0xd94f70, 0xe8792b, 0x2f8f8a, 0xf0b429, 0x7a4fa0, 0xc0392b, 0x2e86c1, 0x1f8a5b, 0xe6e0d0];
const CHADOR = [0x1c1c1e, 0x2a3a5a, 0x5a2a3a, 0x3a2a1a, 0x24242a, 0x6b5b4b];
const SHOES = [0x2a2420, 0x3a2c22, 0x1f2124, 0x6b4a2f, 0x4a4038];

// ---------------------------------------------------------------------------
// Urdu speech lines (Urdu script + Roman Urdu so every phone can read them)
// ---------------------------------------------------------------------------
const TALKS = {
  chai: [
    { ur: 'یار، دو چائے اور ایک پراٹھا لگا دو!', ro: 'Yaar, do chai aur ek paratha laga do!' },
    { ur: 'بھائی چینی کم ہے، چائے کڑک لگے گی!', ro: 'Bhai cheeni kam hai, chai kadak lage gi!' },
    { ur: 'کراچی کی چائے کا کوئی مقابلہ نہیں!', ro: 'Karachi ki chai ka koi muqabla nahi!' },
    { ur: 'سنا ہے برنس روڈ پر نیا ہوٹل کھلا ہے۔', ro: 'Suna hai Burns Road par naya hotel khula hai.' },
    { ur: 'کل چلو، نہاری کھاتے ہیں!', ro: 'Kal chalo, nihari khate hain!' },
    { ur: 'چلو، میں ٹریٹ کرتا ہوں!', ro: 'Chalo, main treat karta hoon!' },
  ],
  sabzi: [
    { ur: 'لیجیے بھائی، تازہ آم، ایک کلو صرف تین سو!', ro: 'Lijiye bhai, taaza aam, ek kilo sirf teen sau!' },
    { ur: 'ارے تین سو؟ دو سو میں دو!', ro: 'Arre teen sau? Do sau mein do!' },
    { ur: 'نقصان میں جاؤں گا بھائی، ڈھائی سو آخری!', ro: 'Nuqsan mein jaunga bhai, dhai sau aakhri!' },
    { ur: 'چلو ٹھیک ہے، تول دو۔', ro: 'Chalo theek hai, tol do.' },
    { ur: 'یہ آم ملتان کے ہیں، کھا کے دیکھیں!', ro: 'Yeh aam Multan ke hain, kha ke dekhein!' },
    { ur: 'بس دو کلو رکھ دیں، گھر پر سب خوش ہوں گے۔', ro: 'Bas do kilo rakh dein, ghar par sab khush honge.' },
  ],
  cricket: [
    { ur: 'آؤ، ایک اور بال!', ro: 'Aao, ek aur ball!' },
    { ur: 'چھکا! چھکا! شاہین کا بھائی ہے!', ro: 'Chakka! Chakka! Shaheen ka bhai hai!' },
    { ur: 'آؤ ری، گلی کرکٹ شروع!', ro: 'Aao re, gali cricket shuru!' },
    { ur: 'یہ والی بال پھینک، میں چھکا لگاؤں گا!', ro: 'Yeh wali ball phenk, main chakka lagaunga!' },
    { ur: 'آؤ اب تم بیٹنگ کرو، میں بولنگ کرتا ہوں۔', ro: 'Aao ab tum batting karo, main bowling karta hoon.' },
    { ur: 'کھڑکی والے نے بال مانگ لی ہے، سنبھل کے مارنا!', ro: 'Khirki wale ne ball maang li hai, sambhal ke maarna!' },
  ],
  expr: [
    { ur: 'امپریس مارکیٹ بہت پرانی ہے، سن اٹھارہ سو اناسی کی!', ro: 'Empress Market bohat purani hai, 1889 ki!' },
    { ur: 'یہاں ہر چیز ملتی ہے، سستے میں بھی!', ro: 'Yahan har cheez milti hai, saste mein bhi!' },
    { ur: 'بھائی، یہ قیمت تو بہت زیادہ ہے، کم کرو!', ro: 'Bhai, yeh qeemat to bohat zyada hai, kam karo!' },
    { ur: 'چلو کراچی کا کھانا کھاتے ہیں، بھوک لگ گئی!', ro: 'Chalo Karachi ka khana khate hain, bhook lag gayi!' },
    { ur: 'امپریس مارکیٹ کے گھڑی والے مینار کو دیکھو!', ro: 'Empress Market ke ghari wale minar ko dekho!' },
    { ur: 'اجمال ہے، پیسے بچا کے لے جاؤں گا!', ro: 'Aaj maal hai, paise bacha ke le jaunga!' },
  ],
  sea: [
    { ur: 'او یار، ساحل سمندر کی سیر!', ro: 'O yaar, Sahel Samundar ki sair!' },
    { ur: 'ایک سیلفی اور لے لوں!', ro: 'Ek selfie aur le loon!' },
    { ur: 'کلفٹن کی ہوا بہت اچھی ہے!', ro: 'Clifton ki hawa bohat achi hai!' },
    { ur: 'گولا گنڈا کھاؤ گے؟ کھٹا میٹھا!', ro: 'Gola ganda khaoge? Khatta meetha!' },
    { ur: 'پتنگ دیکھو، کتنی اونچی جا رہی ہے!', ro: 'Patang dekho, kitni oonchi ja rahi hai!' },
    { ur: 'شام کو یہاں بہت رش ہوتا ہے۔', ro: 'Shaam ko yahan bohat rush hota hai.' },
  ],
  mazar: [
    { ur: 'مزار قائد دیکھ کر دل خوش ہو گیا۔', ro: 'Mazar-e-Quaid dekh kar dil khush ho gaya.' },
    { ur: 'قائد اعظم ہمارے عظیم رہنما تھے۔', ro: 'Quaid-e-Azam hamare azeem rehnuma the.' },
    { ur: 'یہاں سفید سنگ مرمر بہت خوبصورت لگتا ہے!', ro: 'Yahan safed sang-e-marmar bohat khoobsurat lagta hai!' },
    { ur: 'چلو اندر چل کے فاتحہ پڑھتے ہیں۔', ro: 'Chalo andar chal ke Fatiha parhte hain.' },
    { ur: 'ایک تصویر یہاں بھی لے لیتے ہیں۔', ro: 'Ek tasveer yahan bhi le lete hain.' },
    { ur: 'کراچی آئے تو مزار ضرور دیکھیں۔', ro: 'Karachi aaye to Mazar zaroor dekhein.' },
  ],
  talwar: [
    { ur: 'تین تلواروں کے آگے سیلفی تو بنتی ہے!', ro: 'Teen Talwaron ke aage selfie to banti hai!' },
    { ur: 'کلفٹن کا یہ نشان پورے کراچی میں مشہور ہے۔', ro: 'Clifton ka yeh nishan poore Karachi mein mashhoor hai.' },
    { ur: 'چلو آگے ساحل سمندر چلتے ہیں!', ro: 'Chalo aage Sahel Samundar chalte hain!' },
    { ur: 'یہاں شام کو روشنیاں بہت اچھی لگتی ہیں۔', ro: 'Yahan shaam ko roshniyan bohat achi lagti hain.' },
  ],
  plaza: [
    { ur: 'حبیب بینک پلازہ کراچی کی سب سے اونچی عمارت تھی۔', ro: 'Habib Bank Plaza Karachi ki sab se oonchi imarat thi.' },
    { ur: 'دفتر کا وقت ہو گیا، جلدی کرو!', ro: 'Daftar ka waqt ho gaya, jaldi karo!' },
    { ur: 'شارع فیصل پر ٹریفک بہت ہے آج۔', ro: 'Shahrah-e-Faisal par traffic bohat hai aaj.' },
    { ur: 'چلو بس اسٹاپ سے بس پکڑتے ہیں۔', ro: 'Chalo bus stop se bus pakarte hain!' },
  ],
  shop: [
    { ur: 'بھائی، یہ ٹوپی کتنے کی ہے؟', ro: 'Bhai, yeh topi kitne ki hai?' },
    { ur: 'آخری قیمت بتاؤ، نہیں تو آگے دیکھ لوں گا۔', ro: 'Aakhri qeemat batao, nahi to aage dekh loonga.' },
    { ur: 'یہ مال بالکل نیا ہے، قیمت پکی!', ro: 'Yeh maal bilkul naya hai, qeemat pakki!' },
    { ur: 'چلو دو سو میں دے دو، اللہ کا واسطہ!', ro: 'Chalo do sau mein de do, Allah ka wasta!' },
  ],
  family: [
    { ur: 'امی، آج کھانے میں کیا بنایا ہے؟', ro: 'Ammi, aaj khane mein kya banaya hai?' },
    { ur: 'آج بریانی بنی ہے، ہاتھ دھو کے آؤ!', ro: 'Aaj biryani bani hai, haath dho ke aao!' },
    { ur: 'بھائی، باہر ٹریفک بہت ہے، جلد گھر آنا!', ro: 'Bhai, bahar traffic bohat hai, jaldi ghar aana!' },
    { ur: 'ابو، مغرب کی اذان ہونے والی ہے، چائے پلا دو!', ro: 'Abbu, Maghrib ki azan hone wali hai, chai pila do!' },
    { ur: 'امی، میں نماز کے لیے مسجد جا رہا ہوں۔', ro: 'Ammi, main namaz ke liye masjid ja raha hoon.' },
    { ur: 'جاؤ بیٹا، اللہ حافظ!', ro: 'Jao beta, Allah Hafiz!' },
  ],
};

const SOLO = {
  chaiwala: [
    { ur: 'گرم گرم چائے! پی لیں بھائی!', ro: 'Garam garam chai! Pee lein bhai!' },
    { ur: 'چائے پی لیں، دم ہے!', ro: 'Chai pee lein, dum hai!' },
    { ur: 'پراٹھا بھی تازہ بنا ہے!', ro: 'Paratha bhi taaza bana hai!' },
  ],
  gola: [
    { ur: 'گولا گنڈا! کھٹا میٹھا گولا گنڈا!', ro: 'Gola ganda! Khatta meetha gola ganda!' },
    { ur: 'برف والا گولا، ٹھنڈا ٹھنڈا!', ro: 'Barf wala gola, thanda thanda!' },
  ],
  sabziwala: [
    { ur: 'تازہ پھل، سستے داموں!', ro: 'Taaza phal, saste damon!' },
    { ur: 'آم، کیلے، سیب، سب کچھ موجود ہے!', ro: 'Aam, kele, seb, sab kuch maujood hai!' },
  ],
  rickshaw: [
    { ur: 'صدر! کلفٹن! اندر آ جائیں!', ro: 'Saddar! Clifton! Andar aa jayen!' },
    { ur: 'میٹر سے چلوں گا بھائی، جھگڑا نہیں!', ro: 'Meter se chalunga bhai, jhagra nahi!' },
    { ur: 'تیل مہنگا ہو گیا ہے، کرایہ تو بڑھے گا!', ro: 'Tail mehnga ho gaya hai, kiraya to barhe ga!' },
  ],
  police: [
    { ur: 'گاڑی آہستہ! آہستہ!', ro: 'Gaari aahista! Aahista!' },
    { ur: 'سیٹ بیلٹ لگائیں! ہیلمٹ پہنیں!', ro: 'Seat belt lagayen! Helmet pehnein!' },
    { ur: 'بھائی، لائن میں آؤ!', ro: 'Bhai, line mein aao!' },
  ],
  cleaner: [
    { ur: 'کراچی صاف رکھیں، کوڑا ڈبے میں ڈالیں!', ro: 'Karachi saaf rakhein, koora dabbe mein dalen!' },
    { ur: 'صبح صبح گلی صاف کرنی ہے!', ro: 'Subah subah gali saaf karni hai!' },
  ],
  kite: [
    { ur: 'اوپر سے کاٹ دو، کاٹ دو!', ro: 'Oopar se kaat do, kaat do!' },
    { ur: 'دیکھو میری پتنگ کتنی اونچی ہے!', ro: 'Dekho meri patang kitni oonchi hai!' },
    { ur: 'بو کٹا! بو کٹا!', ro: 'Bo kata! Bo kata!' },
  ],
  selfie: [
    { ur: 'ایک اور سیلفی!', ro: 'Ek aur selfie!' },
    { ur: 'کیمرہ ادھر کرو، سب مسکراؤ!', ro: 'Camera idhar karo, sab muskurao!' },
  ],
  eat: [
    { ur: 'واہ! کراچی کی بریانی کا جواب نہیں!', ro: 'Wah! Karachi ki biryani ka jawab nahi!' },
    { ur: 'نہاری کے ساتھ نان بھی لے آنا!', ro: 'Nihari ke saath naan bhi le aana!' },
  ],
  cricket: [
    { ur: 'آؤ، ایک اور بال!', ro: 'Aao, ek aur ball!' },
    { ur: 'چھکا! چھکا!', ro: 'Chakka! Chakka!' },
    { ur: 'آؤ ری، گلی کرکٹ شروع!', ro: 'Aao re, gali cricket shuru!' },
  ],
  namaz: [
    { ur: 'اللہ کے حضور سر جھکا دو۔', ro: 'Allah ke huzoor sar jhuka do.' },
    { ur: 'نماز کا وقت ہو گیا ہے۔', ro: 'Namaz ka waqt ho gaya hai.' },
    { ur: 'صف سیدھی کرو بھائی!', ro: 'Saf seedhi karo bhai!' },
  ],
  imam: [
    { ur: 'اللہ اکبر! نماز کے لیے آ جائیں۔', ro: 'Allahu Akbar! Namaz ke liye aa jayen.' },
    { ur: 'صف سیدھی کریں، کندھے سے کندھا ملا لیں۔', ro: 'Saf seedhi karein, kandhe se kandha mila lein.' },
    { ur: 'آؤ بھائی، جماعت کا ثواب زیادہ ہے۔', ro: 'Aao bhai, jamaat ka sawab zyada hai.' },
  ],
  family: [
    { ur: 'گھر میں سب خیریت سے ہیں، الحمدللہ!', ro: 'Ghar mein sab khairiyat se hain, Alhamdulillah!' },
    { ur: 'چائے پینے آ جاؤ، گرم گرم ہے!', ro: 'Chai peene aa jao, garam garam hai!' },
    { ur: 'باہر بارش ہو رہی ہے، چھتری لے جانا!', ro: 'Bahar barish ho rahi hai, chhatri le jana!' },
    { ur: 'آج جمعہ ہے، مسجد جلدی جاؤں گا۔', ro: 'Aaj Jumma hai, masjid jaldi jaunga.' },
  ],
  shopkeeper: [
    { ur: 'آئیے بھائی، کیا چاہیے؟', ro: 'Aaiye bhai, kya chahiye?' },
    { ur: 'سب سامان تازہ آیا ہے!', ro: 'Sab samaan taaza aaya hai!' },
  ],
  walker: [
    { ur: 'کلفٹن جانا ہے، بس ملے تو!', ro: 'Clifton jana hai, bus mile to!' },
    { ur: 'آج گرمی بہت ہے!', ro: 'Aaj garmi bohat hai!' },
    { ur: 'شہر میں ٹریفک بہت ہے!', ro: 'Sheher mein traffic bohat hai!' },
    { ur: 'چائے پینے چلو!', ro: 'Chai peene chalo!' },
    { ur: 'ٹرین لیٹ ہے آج!', ro: 'Train late hai aaj!' },
    { ur: 'یہ کراچی ہے، یہاں سب چلتا ہے!', ro: 'Yeh Karachi hai, yahan sab chalta hai!' },
    { ur: 'بس نمبر ون کہاں سے ملے گی؟', ro: 'Bus number one kahan se mile gi?' },
    { ur: 'بھائی، سیدھا چلتے جاؤ!', ro: 'Bhai, seedha chalte jao!' },
  ],
};

// ---------------------------------------------------------------------------
// Geometry helpers
// ---------------------------------------------------------------------------
const _posV = new THREE.Vector3();
const _sclV = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _mat = new THREE.Matrix4();
const _col = new THREE.Color();

function tint(geo, color, opts = {}) {
  _col.set(color);
  const n = geo.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    arr[i * 3] = _col.r;
    arr[i * 3 + 1] = _col.g;
    arr[i * 3 + 2] = _col.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  if (opts.pos || opts.rot || opts.scale) {
    _euler.set(opts.rot?.[0] || 0, opts.rot?.[1] || 0, opts.rot?.[2] || 0, 'XYZ');
    _quat.setFromEuler(_euler);
    _mat.compose(
      _posV.set(opts.pos?.[0] || 0, opts.pos?.[1] || 0, opts.pos?.[2] || 0),
      _quat,
      _sclV.set(opts.scale?.[0] ?? 1, opts.scale?.[1] ?? 1, opts.scale?.[2] ?? 1)
    );
    geo.applyMatrix4(_mat);
  }
  return geo;
}

function capsule(r, len, seg, radial, pos, color) {
  return tint(new THREE.CapsuleGeometry(r, len, seg, radial), color, { pos });
}
function ball(r, pos, color, scale, ws = 9, hs = 7, thetaLen = PI) {
  const g = new THREE.SphereGeometry(r, ws, hs, 0, PI * 2, 0, thetaLen);
  return tint(g, color, { pos, scale });
}
function tube(rt, rb, h, pos, color, rot, seg = 8) {
  return tint(new THREE.CylinderGeometry(rt, rb, h, seg), color, { pos, rot });
}
function slab(w, h, d, pos, color, rot) {
  return tint(new THREE.BoxGeometry(w, h, d), color, { pos, rot });
}
function merge(parts) {
  if (parts.length === 1) {
    parts[0].computeBoundingSphere();
    return parts[0];
  }
  const g = mergeGeometries(parts, false);
  if (!g) throw new Error('[npcs] geometry merge failed');
  parts.forEach((p) => p.dispose());
  g.computeBoundingSphere();
  return g;
}

// ---------------------------------------------------------------------------
// Humanoid builder: one merged torso, two arms, two legs (vertex colours)
// ---------------------------------------------------------------------------
function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

function buildArm(top, skin, shortSleeve) {
  const parts = [];
  if (shortSleeve) {
    parts.push(ball(0.066, [0, -0.06, 0], top, [1.0, 1.25, 1.0], 8, 6));
    parts.push(capsule(0.042, 0.36, 3, 6, [0, -0.31, 0], skin));
  } else {
    parts.push(capsule(0.052, 0.42, 4, 7, [0, -0.27, 0], top));
  }
  parts.push(ball(0.043, [0, -0.63, 0], skin, [1, 1.1, 1], 8, 6));
  return merge(parts);
}

function buildLeg(style, bottom, shoe) {
  const parts = [];
  if (style === 'shalwar') {
    parts.push(tube(0.09, 0.112, 0.58, [0, -0.34, 0], bottom, null, 8));
    parts.push(tube(0.052, 0.068, 0.16, [0, -0.71, 0], bottom, null, 8));
  } else {
    parts.push(tube(0.076, 0.06, 0.78, [0, -0.42, 0], bottom, null, 8));
  }
  parts.push(ball(0.062, [0, -0.862, 0.048], shoe, [0.85, 0.52, 1.6], 8, 6));
  return merge(parts);
}

/**
 * Builds a full set of humanoid meshes. armsAttached merges the arms into the
 * torso (cheaper for walkers); role NPCs keep separate arms for gestures.
 */
function buildHumanoid(seed, outfit, armsAttached) {
  const rng = mulberry32(seed);
  const skin = pick(rng, SKIN);
  const shoe = pick(rng, SHOES);
  const hair = rng() < 0.86 ? 0x1b1917 : 0x3b2e24;

  let top, bottom, style, cap = null, dupatta = null, chador = false, vest = null, beard = false, shortSleeve = false;
  const female = outfit === 'feminine';
  switch (outfit) {
    case 'feminine':
      top = pick(rng, FEMALE);
      bottom = top;
      style = 'shalwar';
      dupatta = rng() < 0.75 ? pick(rng, FEMALE) : null;
      shortSleeve = rng() < 0.4;
      break;
    case 'burqa':
      top = pick(rng, CHADOR);
      bottom = top;
      style = 'shalwar';
      chador = true;
      break;
    case 'police':
      top = 0xf1f0ea;
      bottom = 0x1f2c4a;
      style = 'trouser';
      cap = 0x1f2c4a;
      vest = 0xd7e04c;
      shortSleeve = true;
      break;
    case 'worker':
      top = 0xef8a22;
      bottom = 0x38404a;
      style = 'trouser';
      cap = 0xef8a22;
      vest = 0xf3c531;
      shortSleeve = true;
      break;
    case 'chaiwala':
      top = 0xf1ede1;
      bottom = 0xe7e1d3;
      style = 'shalwar';
      cap = 0xf7f4ec;
      break;
    case 'elder':
      top = 0xf3f1ea;
      bottom = 0xefece3;
      style = 'shalwar';
      cap = 0xf8f6f0;
      beard = true;
      break;
    case 'pants':
      top = pick(rng, KAMEEZ);
      bottom = pick(rng, TROUSERS);
      style = 'trouser';
      cap = rng() < 0.22 ? 0x2c3a30 : null;
      shortSleeve = rng() < 0.5;
      break;
    default:
      top = pick(rng, KAMEEZ);
      bottom = rng() < 0.6 ? pick(rng, KAMEEZ) : pick(rng, TROUSERS);
      style = 'shalwar';
      cap = rng() < 0.45 ? (rng() < 0.55 ? 0xf4f0e4 : 0x2c3a30) : null;
      break;
  }

  // --- torso (authored relative to the hip joint) ---
  const torso = [];
  if (style === 'shalwar') {
    if (female) torso.push(tube(0.15, 0.2, 1.04, [0, 0.23, 0], top, null, 10));
    else torso.push(tube(0.175, 0.215, 0.98, [0, 0.26, 0], top, null, 10));
  } else {
    torso.push(tube(0.18, 0.165, 0.72, [0, 0.34, 0], top, null, 10));
  }
  torso.push(ball(0.18, [0, 0.65, 0], top, [1.22, 0.55, 0.74], 10, 7));
  if (vest) {
    const vr = 1.02;
    torso.push(tube(0.19 * vr, 0.18 * vr, 0.42, [0, 0.37, 0], vest, null, 10));
    torso.push(tube(0.193 * vr, 0.192 * vr, 0.055, [0, 0.45, 0], 0xe4ebee, null, 10));
    torso.push(tube(0.192 * vr, 0.19 * vr, 0.045, [0, 0.3, 0], 0xe4ebee, null, 10));
  }
  torso.push(tube(0.05, 0.056, 0.11, [0, 0.77, 0], skin, null, 7)); // neck
  const headY = 0.825;
  torso.push(ball(0.105, [0, headY, 0], skin, [0.93, 1.12, 1], 10, 8));
  if (chador) {
    torso.push(ball(0.122, [0, headY + 0.005, -0.012], top, [1.0, 1.1, 1.04], 10, 8));
    torso.push(tube(0.095, 0.25, 0.36, [0, 0.52, -0.02], top, null, 10));
    torso.push(ball(0.076, [0, headY + 0.01, 0.085], skin, [1.0, 1.12, 0.5], 8, 6));
  } else {
    torso.push(ball(0.107, [0, headY + 0.016, -0.012], hair, [0.99, 0.88, 1.02], 10, 8, PI * 0.62));
    if (dupatta) {
      torso.push(ball(0.125, [0, headY + 0.015, -0.028], dupatta, [1.02, 1.04, 1.0], 10, 8, PI * 0.72));
      torso.push(tube(0.09, 0.24, 0.3, [0, 0.57, -0.02], dupatta, null, 10));
      torso.push(ball(0.09, [0, headY + 0.03, 0.04], skin, [0.95, 1.05, 0.92], 8, 6));
    }
    if (beard) torso.push(ball(0.075, [0, headY - 0.068, 0.062], 0xe9e6de, [1, 1.25, 0.6], 8, 6));
    if (cap) {
      torso.push(tube(0.093, 0.102, 0.075, [0, headY + 0.102, 0], cap, null, 10));
      if (outfit === 'police' || outfit === 'worker') {
        torso.push(slab(0.18, 0.022, 0.12, [0, headY + 0.075, 0.105], 0x141a2a));
      }
    }
  }

  // --- arms ---
  const armL = buildArm(top, skin, shortSleeve);
  const armR = buildArm(top, skin, shortSleeve);
  if (armsAttached) {
    torso.push(armL.clone().translate(-0.25, 0.6, 0));
    torso.push(armR.clone().translate(0.25, 0.6, 0));
    armL.dispose();
    armR.dispose();
  }

  const legL = buildLeg(style, bottom, shoe);
  const legR = buildLeg(style, bottom, shoe);

  return {
    torso: merge(torso),
    armL: armsAttached ? null : armL,
    armR: armsAttached ? null : armR,
    legL,
    legR,
  };
}

// ---------------------------------------------------------------------------
// Hand props (authored relative to the right arm: hand sits near y = -0.64)
// ---------------------------------------------------------------------------
function buildProp(role) {
  const parts = [];
  if (role === 'cricketBat') {
    parts.push(tube(0.018, 0.026, 0.3, [0, -0.62, 0.02], 0x3a2a1c, null, 6));
    parts.push(slab(0.085, 0.46, 0.04, [0, -0.98, 0.02], 0xd8b06e));
    parts.push(slab(0.1, 0.07, 0.05, [0, -0.74, 0.02], 0x2f3b6b));
  } else if (role === 'broom') {
    parts.push(tube(0.017, 0.02, 1.32, [0, -0.86, 0], 0x6b4a2c, null, 6));
    parts.push(slab(0.3, 0.17, 0.1, [0, -1.53, 0.03], 0xc79f58));
    parts.push(slab(0.32, 0.04, 0.12, [0, -1.44, 0.03], 0x8f2f24));
  } else if (role === 'paddle') {
    parts.push(tube(0.02, 0.022, 0.46, [0, -0.62, 0.02], 0x2a2d30, null, 6));
    parts.push(tube(0.16, 0.16, 0.025, [0, -0.86, 0.06], 0xc9382c, [PI / 2, 0, 0], 14));
    parts.push(tube(0.1, 0.1, 0.03, [0, -0.86, 0.068], 0xf2eee2, [PI / 2, 0, 0], 14));
  } else if (role === 'chaiGlass') {
    parts.push(tube(0.04, 0.03, 0.085, [0, -0.68, 0.06], 0xe9e2d2, null, 8));
    parts.push(tube(0.031, 0.027, 0.03, [0, -0.675, 0.06], 0xb9743a, null, 8));
  } else if (role === 'selfie') {
    parts.push(tube(0.01, 0.012, 0.46, [0, -0.8, 0.07], 0x22262a, [0.25, 0, 0], 6));
    parts.push(slab(0.08, 0.145, 0.018, [0, -1.03, 0.115], 0x15171a));
    parts.push(slab(0.062, 0.11, 0.008, [0, -1.03, 0.127], 0x74a9ff));
  } else if (role === 'plate') {
    parts.push(tube(0.12, 0.1, 0.028, [0, -0.68, 0.09], 0xe8e4da, null, 12));
    parts.push(ball(0.085, [0, -0.655, 0.09], 0xd88a2c, [1, 0.45, 1], 8, 6));
    parts.push(ball(0.03, [0, -0.64, 0.11], 0xf4f0e6, [1, 0.8, 1], 6, 4));
  }
  if (!parts.length) return null;
  return merge(parts);
}

function buildKite(color) {
  const parts = [];
  parts.push(slab(0.52, 0.62, 0.015, [0, 0, 0], color, [0, 0, PI / 4]));
  parts.push(slab(0.1, 0.24, 0.02, [0, -0.52, 0], color, [0, 0, 0]));
  parts.push(slab(0.22, 0.035, 0.012, [0, 0, 0.02], 0xf3efe2));
  parts.push(slab(0.035, 0.7, 0.012, [0, 0, 0.02], 0xf3efe2));
  return merge(parts);
}

// ---------------------------------------------------------------------------
// Speech bubbles (pool of sprites whose canvas is redrawn only on new lines)
// ---------------------------------------------------------------------------
const BUBBLE_W = 512;
const BUBBLE_H = 256;
const URDU_FONT = '"Noto Nastaliq Urdu", "Jameel Noori Nastaleeq", "Urdu Typesetting", "Geeza Pro", "Noto Naskh Arabic", Tahoma, serif';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function fitFont(ctx, text, maxW, start, family, weight = '400') {
  let size = start;
  while (size > 16) {
    ctx.font = `${weight} ${size}px ${family}`;
    if (ctx.measureText(text).width <= maxW) break;
    size -= 2;
  }
  return size;
}

function drawBubble(ctx, ur, ro) {
  ctx.clearRect(0, 0, BUBBLE_W, BUBBLE_H);
  // bubble body
  roundRect(ctx, 14, 10, 484, 188, 34);
  ctx.fillStyle = 'rgba(255, 251, 240, 0.96)';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(38, 28, 16, 0.9)';
  ctx.stroke();
  // tail
  ctx.beginPath();
  ctx.moveTo(232, 194);
  ctx.lineTo(280, 194);
  ctx.lineTo(256, 240);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255, 251, 240, 0.96)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(38, 28, 16, 0.9)';
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 251, 240, 0.96)';
  ctx.fillRect(234, 186, 44, 9);

  // Urdu line (Urdu script, right to left)
  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const urSize = fitFont(ctx, ur, 430, 46, URDU_FONT);
  ctx.font = `400 ${urSize}px ${URDU_FONT}`;
  ctx.fillStyle = '#1c2a3a';
  ctx.fillText(ur, 256, 88);
  ctx.restore();

  // Roman Urdu line
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.direction = 'ltr';
  const roSize = fitFont(ctx, ro, 440, 23, 'system-ui, "Segoe UI", Roboto, Arial, sans-serif', '700');
  ctx.font = `700 ${roSize}px system-ui, "Segoe UI", Roboto, Arial, sans-serif`;
  ctx.fillStyle = '#7a4a18';
  ctx.fillText(ro, 256, 172);
}

class SpeechBubbles {
  constructor(scene, poolSize = 4) {
    this.pool = [];
    this.scene = scene;
    for (let i = 0; i < poolSize; i++) {
      const canvas = document.createElement('canvas');
      canvas.width = BUBBLE_W;
      canvas.height = BUBBLE_H;
      const ctx = canvas.getContext('2d');
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false });
      const sprite = new THREE.Sprite(mat);
      sprite.scale.set(2.5, 1.25, 1);
      sprite.visible = false;
      sprite.renderOrder = 30;
      scene.add(sprite);
      this.pool.push({ canvas, ctx, tex, sprite, timer: 0, total: 1, npc: null });
    }
  }

  say(npc, line, duration) {
    // reuse the bubble that is free, or the one closest to finishing
    let slot = null;
    for (const b of this.pool) {
      if (b.timer <= 0) { slot = b; break; }
      if (!slot || b.timer < slot.timer) slot = b;
    }
    if (!slot) return false;
    drawBubble(slot.ctx, line.ur, line.ro);
    slot.tex.needsUpdate = true;
    slot.timer = duration;
    slot.total = duration;
    slot.npc = npc;
    slot.sprite.visible = true;
    slot.sprite.scale.setScalar(npc.scale < 0.85 ? 1.9 : 2.5);
    slot.sprite.scale.y = slot.sprite.scale.x * 0.5;
    this.place(slot);
    return true;
  }

  place(slot) {
    const n = slot.npc;
    if (!n) return;
    const pop = Math.min(1, (slot.total - slot.timer) / 0.18);
    const s = n.spriteScale * (0.86 + 0.14 * pop);
    slot.sprite.scale.set(s, s * 0.5, 1);
    slot.sprite.position.set(n.group.position.x, n.bubbleY + Math.sin((slot.total - slot.timer) * 2.2) * 0.025, n.group.position.z);
  }

  update(dt) {
    for (const b of this.pool) {
      if (b.timer <= 0) continue;
      b.timer -= dt;
      if (b.timer <= 0) {
        b.sprite.visible = false;
        b.npc = null;
      } else {
        this.place(b);
      }
    }
  }

  get busy() {
    let n = 0;
    for (const b of this.pool) if (b.timer > 0) n++;
    return n;
  }

  clear() {
    for (const b of this.pool) {
      b.timer = 0;
      b.npc = null;
      b.sprite.visible = false;
    }
  }
}

// ---------------------------------------------------------------------------
// World placement: Karachi people at Karachi places
// ---------------------------------------------------------------------------
const WALKERS = [
  // I.I. Chundrigar Road (the old E3 street) near the start
  { x: 30.5, z: -92, dirZ: 1, min: -98, max: -12, speed: 1.28, outfit: 'kameez' },
  { x: 25.5, z: -44, dirZ: -1, min: -92, max: -12, speed: 1.16, outfit: 'feminine' },
  { x: 30.5, z: -6, dirZ: -1, min: -30, max: 44, speed: 1.34, outfit: 'pants' },
  { x: 25.5, z: 30, dirZ: 1, min: -6, max: 74, speed: 1.22, outfit: 'burqa' },
  // Jinnah Avenue (Central Road) crossing
  { x: -6, z: -13.6, dirX: 1, min: -52, max: 20, speed: 1.25, outfit: 'pants' },
  { x: 14, z: -6.2, dirX: -1, min: -52, max: 20, speed: 1.18, outfit: 'kameez' },
  // Burns Road near Home
  { x: -63.4, z: -70, dirZ: 1, min: -140, max: -10, speed: 1.2, outfit: 'feminine' },
  { x: -56.4, z: -30, dirZ: -1, min: -86, max: 34, speed: 1.3, outfit: 'elder' },
  // Empress Market plaza
  { x: 46, z: 34, dirX: 1, min: 42, max: 78, speed: 1.15, outfit: 'kameez' },
  { x: 74, z: 33, dirX: -1, min: 42, max: 78, speed: 1.24, outfit: 'feminine' },
  // Mazar-e-Quaid plaza
  { x: 48, z: 76, dirZ: 1, min: 70, max: 84, speed: 1.1, outfit: 'pants' },
  { x: 72, z: 79, dirZ: -1, min: 70, max: 84, speed: 1.16, outfit: 'feminine' },
  // Teen Talwar park
  { x: 69, z: 144, dirZ: 1, min: 138, max: 160, speed: 1.2, outfit: 'kameez' },
  // Sea View beach
  { x: 158, z: 44, dirZ: -1, min: -6, max: 68, speed: 1.25, outfit: 'pants' },
  { x: 166, z: 10, dirZ: 1, min: -6, max: 68, speed: 1.32, outfit: 'feminine' },
  { x: 163, z: 58, dirZ: -1, min: 20, max: 70, speed: 1.2, outfit: 'burqa' },
  // Shahrah-e-Faisal / Habib Bank Plaza
  { x: 85.5, z: -46, dirZ: 1, min: -84, max: 6, speed: 1.3, outfit: 'pants' },
  { x: 98.6, z: 2, dirZ: -1, min: -84, max: 30, speed: 1.22, outfit: 'kameez' },
];

const ROLES = [
  // ---- Burns Road chai stall + customers ----
  { role: 'chaiwala', outfit: 'chaiwala', x: 19.8, z: -50.4, face: PI / 2, seed: 101, prop: 'chaiGlass' },
  { role: 'chat', script: 'chai', partner: 2, outfit: 'kameez', x: 23.1, z: -49.6, face: -PI / 2 - 0.25, seed: 102 },
  { role: 'chat', script: 'chai', partner: 1, outfit: 'elder', x: 23.2, z: -51.4, face: -PI / 2 + 0.25, seed: 103 },
  // ---- Sabzi / fruit rehri haggling ----
  { role: 'vendor', outfit: 'kameez', x: 24.85, z: -57.3, face: PI / 2, seed: 104, say: 'sabziwala' },
  { role: 'chat', script: 'sabzi', partner: 5, outfit: 'feminine', x: 26.5, z: -56.9, face: -PI / 2, seed: 105 },
  { role: 'chat', script: 'sabzi', partner: 4, outfit: 'kameez', x: 26.45, z: -57.75, face: -PI / 2, seed: 106 },
  // ---- Rickshaw driver by the chingchi stand ----
  { role: 'caller', say: 'rickshaw', outfit: 'pants', x: 24.5, z: -66.2, face: PI / 2, seed: 107 },
  // ---- Shopkeeper at the bazaar row ----
  { role: 'shopkeeper', outfit: 'kameez', x: 23.7, z: -70.2, face: -PI / 2, seed: 108, say: 'shopkeeper' },
  // ---- Gully cricket on the street ----
  { role: 'batter', outfit: 'pants', x: 29.3, z: -38.4, face: 0, seed: 109, prop: 'cricketBat', kid: true, say: 'cricket' },
  { role: 'bowler', outfit: 'kameez', x: 29.3, z: -32.6, face: PI, seed: 110, kid: true, say: 'cricket' },
  // ---- Traffic police at the Jinnah Avenue crossing ----
  { role: 'traffic', outfit: 'police', x: 27.1, z: -13.4, face: 0.4, seed: 111, prop: 'paddle' },
  // ---- Empress Market plaza ----
  { role: 'chat', script: 'expr', partner: 12, outfit: 'kameez', x: 55.2, z: 34.2, face: 0.3, seed: 112 },
  { role: 'chat', script: 'expr', partner: 11, outfit: 'feminine', x: 56.1, z: 33.4, face: PI + 0.3, seed: 113 },
  { role: 'selfie', outfit: 'pants', x: 64.5, z: 35.0, face: PI * 0.9, seed: 114, prop: 'selfie', say: 'selfie' },
  { role: 'caller', say: 'sabziwala', outfit: 'kameez', x: 49.0, z: 33.0, face: PI * 0.4, seed: 115 },
  // ---- Mazar-e-Quaid ----
  { role: 'chat', script: 'mazar', partner: 17, outfit: 'kameez', x: 57.6, z: 79.4, face: 0.2, seed: 116 },
  { role: 'chat', script: 'mazar', partner: 16, outfit: 'feminine', x: 58.4, z: 78.8, face: PI + 0.2, seed: 117 },
  { role: 'selfie', outfit: 'pants', x: 62.2, z: 80.6, face: PI, seed: 118, prop: 'selfie', say: 'selfie' },
  { role: 'cleaner', outfit: 'worker', x: 66.0, z: 76.8, face: -PI / 2, seed: 119, prop: 'broom' },
  // ---- Teen Talwar, Clifton ----
  { role: 'chat', script: 'talwar', partner: 20, outfit: 'pants', x: 55.4, z: 146.8, face: 0.5, seed: 120 },
  { role: 'chat', script: 'talwar', partner: 19, outfit: 'feminine', x: 56.3, z: 146.2, face: PI + 0.5, seed: 121 },
  { role: 'selfie', outfit: 'kameez', x: 64.4, z: 156.4, face: -PI * 0.25, seed: 122, prop: 'selfie', say: 'selfie' },
  // ---- Sea View, Clifton ----
  { role: 'caller', say: 'gola', outfit: 'kameez', x: 158.4, z: 30.0, face: PI / 2, seed: 123, prop: 'plate' },
  { role: 'chat', script: 'sea', partner: 25, outfit: 'pants', x: 161.0, z: 30.6, face: -PI / 2 - 0.2, seed: 124 },
  { role: 'chat', script: 'sea', partner: 24, outfit: 'feminine', x: 161.2, z: 29.6, face: -PI / 2 + 0.2, seed: 125 },
  { role: 'kite', outfit: 'kameez', x: 163.4, z: 46.0, face: PI / 2, seed: 126, say: 'kite', kid: true },
  { role: 'selfie', outfit: 'pants', x: 165.2, z: 54.4, face: PI, seed: 127, prop: 'selfie', say: 'selfie' },
  { role: 'eat', outfit: 'kameez', x: 160.4, z: 8.6, face: 0.6, seed: 128, prop: 'plate', say: 'eat' },
  // ---- Jamia Masjid courtyard: imam + jamaat with visible names ----
  { role: 'imam', outfit: 'elder', x: -85.5, z: 32.4, face: PI, seed: 129, name: 'Imam Maulana Abdul Rahman', say: 'imam' },
  { role: 'namaz', outfit: 'kameez', x: -88.6, z: 35.4, face: PI, seed: 130, name: 'Bilal Ahmed' },
  // ---- Habib Bank Plaza / Shahrah-e-Faisal ----
  { role: 'chat', script: 'plaza', partner: 32, outfit: 'pants', x: 104.6, z: -48.4, face: 0.3, seed: 131 },
  { role: 'chat', script: 'plaza', partner: 31, outfit: 'kameez', x: 105.4, z: -49.1, face: PI + 0.3, seed: 132 },
  { role: 'caller', say: 'rickshaw', outfit: 'pants', x: 103.2, z: -43.4, face: PI, seed: 133 },
  // ---- Korangi Industrial Area (factory gate) ----
  { role: 'cleaner', outfit: 'worker', x: 92.6, z: -113.4, face: PI, seed: 134, prop: 'broom' },
  // ---- Jamia Masjid courtyard jamaat, rows behind the imam (indices 34-41) ----
  { role: 'namaz', outfit: 'kameez', x: -85.5, z: 35.4, face: PI, seed: 135, name: 'Usman Ghani', say: 'namaz' },
  { role: 'namaz', outfit: 'pants', x: -82.4, z: 35.4, face: PI, seed: 136, name: 'Hamza Sheikh' },
  { role: 'namaz', outfit: 'elder', x: -88.6, z: 38.0, face: PI, seed: 137, name: 'Zaid Khan' },
  { role: 'namaz', outfit: 'kameez', x: -85.5, z: 38.0, face: PI, seed: 138, name: 'Faisal Memon' },
  { role: 'namaz', outfit: 'pants', x: -82.4, z: 38.0, face: PI, seed: 139, name: 'Imran Qureshi' },
  { role: 'namaz', outfit: 'kameez', x: -88.6, z: 40.6, face: PI, seed: 140, name: 'Salman Baig' },
  { role: 'namaz', outfit: 'feminine', x: -85.5, z: 40.6, face: PI, seed: 141, name: 'Kashif Ali' },
  { role: 'namaz', outfit: 'pants', x: -82.4, z: 40.6, face: PI, seed: 142, name: 'Tariq Jameel', say: 'namaz' },
  // ---- Home interior: the family (indices 42-45) at HOME_IN (500, 600) ----
  { role: 'chat', script: 'family', partner: 43, outfit: 'feminine', x: 502.6, z: 600.4, face: -PI / 2, seed: 201, name: 'Ammi' },
  { role: 'chat', script: 'family', partner: 42, outfit: 'elder', x: 501.6, z: 601.0, face: PI / 2, seed: 202, name: 'Abbu' },
  { role: 'chat', script: 'family', partner: 45, outfit: 'pants', x: 497.6, z: 598.6, face: 0.2, seed: 203, name: 'Bhai' },
  { role: 'chat', script: 'family', partner: 44, outfit: 'feminine', x: 496.8, z: 599.2, face: PI + 0.2, seed: 204, name: 'Behna', kid: true },
  // ---- Jamia Masjid prayer hall: imam + jamaat (indices 46-55) at MASJID_IN (560, 600) ----
  { role: 'imam', outfit: 'elder', x: 554.6, z: 600.0, face: -PI / 2, seed: 211, name: 'Imam Qari Abdul Basit', say: 'imam' },
  { role: 'namaz', outfit: 'kameez', x: 557.6, z: 597.8, face: -PI / 2, seed: 212, name: 'Abdullah', say: 'namaz' },
  { role: 'namaz', outfit: 'pants', x: 557.6, z: 600.0, face: -PI / 2, seed: 213, name: 'Rehan' },
  { role: 'namaz', outfit: 'kameez', x: 557.6, z: 602.2, face: -PI / 2, seed: 214, name: 'Waqas' },
  { role: 'namaz', outfit: 'pants', x: 560.0, z: 597.8, face: -PI / 2, seed: 215, name: 'Shoaib' },
  { role: 'namaz', outfit: 'elder', x: 560.0, z: 600.0, face: -PI / 2, seed: 216, name: 'Junaid' },
  { role: 'namaz', outfit: 'kameez', x: 560.0, z: 602.2, face: -PI / 2, seed: 217, name: 'Adnan' },
  { role: 'namaz', outfit: 'pants', x: 562.4, z: 597.8, face: -PI / 2, seed: 218, name: 'Farhan' },
  { role: 'namaz', outfit: 'kameez', x: 562.4, z: 600.0, face: -PI / 2, seed: 219, name: 'Saad' },
  { role: 'namaz', outfit: 'pants', x: 562.4, z: 602.2, face: -PI / 2, seed: 220, name: 'Ayan' },
];

// ---------------------------------------------------------------------------
// Name tags (always visible over named people: jamaat, imam, family)
// ---------------------------------------------------------------------------
const NAME_FONT = 'system-ui, "Segoe UI", Roboto, Arial, sans-serif';

function makeNameSprite(name) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 96;
  const ctx = c.getContext('2d');
  roundRect(ctx, 6, 10, 500, 74, 32);
  ctx.fillStyle = 'rgba(14, 22, 18, 0.84)';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(242, 208, 138, 0.95)';
  ctx.stroke();
  let size = 42;
  while (size > 20) {
    ctx.font = `700 ${size}px ${NAME_FONT}`;
    if (ctx.measureText(name).width <= 448) break;
    size -= 2;
  }
  ctx.fillStyle = '#ffe9b8';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name, 256, 48);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false });
  const sp = new THREE.Sprite(mat);
  const w = Math.min(1.55, Math.max(0.74, 0.42 + name.length * 0.036));
  sp.scale.set(w, w * (96 / 512), 1);
  sp.renderOrder = 29;
  sp.visible = false;
  return sp;
}

// Look (clothes / skin / hair) selection for NPCs built from the player model.
// Indices match public/models/npc_look_<n>.jpg built by scripts/make_npc_textures.py
const LOOKS_BY_OUTFIT = {
  feminine: [7, 11, 13, 7, 11],
  burqa: [8],
  police: [0, 6],
  worker: [10, 12],
  chaiwala: [0, 13],
  elder: [9, 0],
  pants: [1, 3, 4, 6, 11, 12],
  kameez: [0, 2, 4, 5, 13, 10],
};
const LOOKS_KID = [12, 10, 2, 4];

const ROLE_LABELS = {
  chaiwala: 'Chai wala', chat: 'Local', vendor: 'Sabzi wala', caller: 'Rickshaw wala',
  shopkeeper: 'Shopkeeper', batter: 'Cricket bacha', bowler: 'Cricket bacha',
  traffic: 'Traffic police', cleaner: 'Safai karkun', selfie: 'Visitor', kite: 'Patang wala',
  eat: 'Food lover', namaz: 'Jamaat', imam: 'Imam',
};

// Soft tints so every NPC built from the player character has its own look.
const CHARACTER_TINTS = [
  0xffffff, 0xf3e3cf, 0xdfe9f5, 0xf6d9d0, 0xe2efdc, 0xf0e2c0,
  0xd9e4ee, 0xf9efdc, 0xe8d8ea, 0xd5e8e2, 0xf7e8e8, 0xe9e2d2,
];

// ---------------------------------------------------------------------------
// NPC manager
// ---------------------------------------------------------------------------
const _dummy = new THREE.Object3D();
const _ce = new THREE.Euler();
const _cq = new THREE.Quaternion();

export class KarachiNpcs {
  constructor(scene, character = null) {
    this.scene = scene;
    this.character = null;
    this.looks = [];
    this.onSpeak = null;
    this.nameTags = [];
    this.threats = [];
    this.maxActive = 12;
    this.activeRadius = 68;
    this.npcs = [];
    this.talks = [];
    this.talkTimer = 0.4;
    this.activationTimer = 0;
    this.time = 0;
    this.stats = { total: 0, active: 0, bubbles: 0, talking: 0, visible: 0 };

    this.material = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.9,
      metalness: 0,
      envMapIntensity: 0.3,
    });
    this.kiteMaterial = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.7,
      metalness: 0,
      envMapIntensity: 0.4,
      side: THREE.DoubleSide,
    });

    // soft contact blobs under every active NPC in one instanced draw call
    const blobGeo = new THREE.CircleGeometry(0.44, 14);
    blobGeo.rotateX(-PI / 2);
    this.blobs = new THREE.InstancedMesh(
      blobGeo,
      new THREE.MeshBasicMaterial({ color: 0x120e09, transparent: true, opacity: 0.26, depthWrite: false }),
      128
    );
    this.blobs.count = 0;
    this.blobs.frustumCulled = false;
    this.blobs.renderOrder = 1;
    scene.add(this.blobs);

    this.bubbles = new SpeechBubbles(scene, 4);

    // Urdu font may still be loading when the first bubble shows; warm it up.
    if (document.fonts && document.fonts.load) {
      document.fonts.load(`400 40px "Noto Nastaliq Urdu"`, 'کراچی').catch(() => {});
    }

    if (character && character.source) this.setCharacter(character);
    for (let i = 0; i < ROLES.length; i++) this.addRoleNpc(ROLES[i], i);
    for (let i = 0; i < WALKERS.length; i++) this.addWalker(WALKERS[i], i);

    for (const npc of this.npcs) {
      npc.group.visible = false;
      npc.active = false;
    }
    this.activationTimer = 1; // force the first pass right away
    this.stats.total = this.npcs.length;
  }

  /**
   * Switches NPC bodies to clones of the player's own character model, with the
   * same walk animation and standing pose. Falls back to the simple humanoids
   * if the model is missing.
   */
  setCharacter({ source, animations, standPose, looks }) {
    if (!source || !standPose) return;
    const walkClip = (animations || []).find((a) => /walk/i.test(a.name)) || (animations || [])[0] || null;
    this.character = { source, standPose, walkClip };
    this.looks = (looks || []).filter((t) => t && t.isTexture);
  }

  /** Picks the clothes/skin/hair look for an NPC. */
  _pickLook(cfg, rng) {
    if (!this.looks.length) return -1;
    let pool;
    if (cfg.kid) pool = LOOKS_KID;
    else pool = LOOKS_BY_OUTFIT[cfg.outfit] || LOOKS_BY_OUTFIT.kameez;
    const idx = pool[Math.floor(rng() * pool.length)];
    return idx % this.looks.length;
  }

  _createCharacterMeshes(cfg, seed) {
    const rng = mulberry32(seed * 31 + 7);
    const group = new THREE.Group();
    group.name = `npc-${cfg.role}`;
    const rig = cloneSkeleton(this.character.source);
    const lookIdx = this._pickLook(cfg, rng);
    let baseMat = null;
    rig.traverse((o) => {
      if (!o.isMesh && !o.isSkinnedMesh) return;
      // The 66k-triangle character mesh would double the scene triangles in
      // the shadow pass; a soft contact blob under each person is used instead.
      o.castShadow = false;
      o.receiveShadow = true;
      o.frustumCulled = false;
      if (!baseMat) {
        baseMat = Array.isArray(o.material) ? o.material[0].clone() : o.material.clone();
        baseMat.envMapIntensity = 0.55;
        if (lookIdx >= 0) {
          baseMat.map = this.looks[lookIdx];
          baseMat.color.set(0xffffff);
        } else {
          const tint = CHARACTER_TINTS[Math.floor(rng() * CHARACTER_TINTS.length)];
          baseMat.color.set(tint);
        }
        baseMat.needsUpdate = true;
      }
      o.material = baseMat;
    });
    const bones = {};
    rig.traverse((o) => {
      if (o.isBone) bones[o.name] = o;
    });
    group.add(rig);
    const pose = this.character.standPose;
    const applyStand = () => {
      for (const name in pose) {
        const b = bones[name];
        if (!b) continue;
        b.quaternion.copy(pose[name].q);
        b.position.copy(pose[name].p);
      }
    };
    applyStand();
    // Children are shorter and a little chubbier (bigger head), women are
    // slimmer and shorter, elders stoop a little; every adult gets a small
    // height / build variance so the crowd does not look cloned.
    let sx, sy, sz;
    if (cfg.kid) {
      sx = 0.74 + rng() * 0.06; sy = 0.6 + rng() * 0.07; sz = sx;
    } else if (cfg.outfit === 'feminine') {
      sx = 0.86; sy = 0.91 + rng() * 0.03; sz = 0.88;
    } else if (cfg.outfit === 'elder') {
      sx = 0.96; sy = 0.92 + rng() * 0.03; sz = 0.96;
    } else {
      const h = 0.96 + rng() * 0.06;
      sx = h * (0.95 + rng() * 0.1); sy = h; sz = h * (0.96 + rng() * 0.08);
    }
    group.scale.set(sx, sy, sz);
    this.scene.add(group);
    return {
      group, rig, bones, baseMat, applyStand, mixer: null, walkAction: null, lookIdx,
      hips: bones.Hips || null, torso: bones.Spine || null,
      armL: bones.LeftArm || null, armR: bones.RightArm || null,
      legL: bones.LeftUpLeg || null, legR: bones.RightUpLeg || null,
      prop: null, scale: sy, sx, character: true,
      headY: 1.70 * sy,
      spriteScale: cfg.kid ? 1.1 : 1.45,
    };
  }

  _createMeshes(cfg, seed, armsAttached) {
    if (this.character) return this._createCharacterMeshes(cfg, seed);
    const geo = buildHumanoid(seed, cfg.outfit, armsAttached);
    const group = new THREE.Group();
    group.name = `npc-${cfg.role}`;
    const hips = new THREE.Group();
    hips.position.y = HIP_Y;
    group.add(hips);

    const torso = new THREE.Mesh(geo.torso, this.material);
    hips.add(torso);

    let armL = null;
    let armR = null;
    if (!armsAttached) {
      armL = new THREE.Mesh(geo.armL, this.material);
      armR = new THREE.Mesh(geo.armR, this.material);
      armL.position.set(-0.25, 0.6, 0);
      armR.position.set(0.25, 0.6, 0);
      hips.add(armL, armR);
    }
    const legL = new THREE.Mesh(geo.legL, this.material);
    const legR = new THREE.Mesh(geo.legR, this.material);
    legL.position.set(-0.09, HIP_Y, 0);
    legR.position.set(0.09, HIP_Y, 0);
    group.add(legL, legR);

    let prop = null;
    if (cfg.prop) {
      const pg = buildProp(cfg.prop);
      if (pg) {
        prop = new THREE.Mesh(pg, this.material);
        if (cfg.prop === 'plate') {
          (armL || armR || hips).add(prop);
          prop.position.set(0, 0, 0);
        } else {
          (armR || hips).add(prop);
          prop.position.set(0, 0, 0);
        }
      }
    }

    const scale = cfg.kid ? 0.7 : cfg.outfit === 'feminine' ? 0.91 : cfg.outfit === 'elder' ? 0.95 : 0.97;
    group.scale.setScalar(scale);
    this.scene.add(group);

    return {
      group, hips, torso, armL, armR, legL, legR, prop, scale,
      headY: (HIP_Y + 0.9) * scale,
      spriteScale: cfg.kid ? 1.1 : 1.45,
    };
  }

  addRoleNpc(cfg, index) {
    const m = this._createMeshes(cfg, cfg.seed, false);
    const npc = {
      ...m,
      cfg, role: cfg.role, index, seed: cfg.seed,
      homeX: cfg.x, homeZ: cfg.z, baseY: 0,
      x: cfg.x, z: cfg.z, heading: cfg.face || 0,
      active: false, phase: (cfg.seed % 17) * 0.37,
      actionTimer: 1 + (cfg.seed % 9) * 0.45,
      talking: false, gesture: 0,
      sayCd: 2 + (cfg.seed % 11) * 1.1,
      lineIdx: cfg.seed % 7,
      partner: cfg.partner ?? null,
      script: cfg.script || null,
      talkStep: -1, talkTimer: 0, talkGap: 0,
      kid: !!cfg.kid,
      namazStep: 0, namazTimer: 0,
      kite: null, kitePhase: (cfg.seed % 5) * 0.6,
      displayName: cfg.name || ROLE_LABELS[cfg.role] || 'Local',
      dodgeX: 0, dodgeZ: 0, paused: false,
    };
    npc.group.position.set(cfg.x, 0, cfg.z);
    npc.group.rotation.y = npc.heading;
    if (cfg.face !== undefined) {
      const torsoBase = npc.cfg.role === 'namaz' ? 0 : 0;
      npc.hips.rotation.x = torsoBase;
    }
    if (cfg.role === 'batter') npc.armR.rotation.x = -2.0;
    if (cfg.role === 'namaz') {
      npc.armL.rotation.x = -0.95; npc.armL.rotation.z = -0.55;
      npc.armR.rotation.x = -0.95; npc.armR.rotation.z = 0.55;
    }
    if (cfg.role === 'kite') {
      const kite = new THREE.Mesh(buildKite([0xe8452c, 0xf2b632, 0x2e9bd6, 0x3fae5a][cfg.seed % 4]), this.kiteMaterial);
      kite.scale.setScalar(1.25);
      kite.visible = false;
      this.scene.add(kite);
      npc.kite = kite;
    }
    if (cfg.name) {
      const sp = makeNameSprite(cfg.name);
      this.scene.add(sp);
      npc.nameTag = sp;
      this.nameTags.push({ sprite: sp, npc });
    }
    this.npcs.push(npc);
    return npc;
  }

  addWalker(cfg, index) {
    const seed = 500 + index * 13;
    const m = this._createMeshes({ role: 'walker', outfit: cfg.outfit, kid: index % 5 === 3 }, seed, true);
    const npc = {
      ...m,
      cfg, role: 'walker', index: ROLES.length + index, seed,
      homeX: cfg.x, homeZ: cfg.z, baseY: 0,
      x: cfg.x, z: cfg.z, heading: 0,
      active: false, phase: seed * 0.21,
      actionTimer: 2 + (seed % 7),
      talking: false, gesture: 0,
      sayCd: 3 + (seed % 9) * 1.3,
      lineIdx: seed % 8,
      partner: null, script: null,
      talkStep: -1, talkTimer: 0, talkGap: 0,
      walk: cfg, walkT: 0, walkDir: cfg.dirX ? 1 : cfg.dirZ >= 0 ? 1 : -1,
      walkSpeed: cfg.speed,
      kid: index % 5 === 3,
      kite: null,
      displayName: index % 5 === 3 ? 'Bacha' : cfg.outfit === 'feminine' ? 'Lady' : 'Local',
      dodgeX: 0, dodgeZ: 0, paused: false,
    };
    const horizontal = cfg.dirX !== undefined;
    npc.walkAxis = horizontal ? 'x' : 'z';
    npc.walkStart = horizontal ? cfg.x : cfg.z;
    npc.heading = horizontal ? (cfg.dirX >= 0 ? PI / 2 : -PI / 2) : (cfg.dirZ >= 0 ? 0 : PI);
    npc.group.position.set(cfg.x, 0, cfg.z);
    npc.group.rotation.y = npc.heading;
    this.npcs.push(npc);
    return npc;
  }

  setMaxActive(n) {
    this.maxActive = Math.max(1, n | 0);
    this.activationTimer = 0;
  }

  /** Indoors the radius is small so only the people in that room are active. */
  setActiveRadius(r) {
    if (this.activeRadius === r) return;
    this.activeRadius = r;
    this.activationTimer = 0;
  }

  /** Moving vehicles (player car/bike + traffic) so people can step aside. */
  setThreats(list) {
    this.threats = list || [];
  }

  _applyThreats(dt) {
    const thr = this.threats;
    for (const n of this.npcs) {
      if (!n.active) continue;
      let tx = 0, tz = 0;
      if (thr.length) {
        let best = 99;
        for (const t of thr) {
          const dx = n.x - t.x;
          const dz = n.z - t.z;
          const d = Math.hypot(dx, dz);
          const reach = 2.4 + (t.r || 1) + Math.min(3.5, Math.abs(t.speed || 0) * 0.22);
          if (d < reach && d < best && d > 0.001) {
            best = d;
            const push = Math.min(1.25, reach - d + 0.35);
            tx = (dx / d) * push;
            tz = (dz / d) * push;
          }
        }
      }
      const rate = Math.min(1, dt * (tx || tz ? 4.5 : 1.8));
      n.dodgeX += (tx - n.dodgeX) * rate;
      n.dodgeZ += (tz - n.dodgeZ) * rate;
      if (Math.abs(n.dodgeX) < 0.002) n.dodgeX = 0;
      if (Math.abs(n.dodgeZ) < 0.002) n.dodgeZ = 0;
      n.paused = !!(tx || tz) && n.role === 'walker';
    }
  }

  /** Flat [x, z, ...] list of active people so vehicles can slow for them. */
  getActivePositions() {
    const out = [];
    for (const n of this.npcs) {
      if (n.active) out.push(n.x + n.dodgeX, n.z + n.dodgeZ);
    }
    return out;
  }

  _activate(px, pz) {
    const R = this.activeRadius;
    for (const n of this.npcs) {
      n._d = Math.hypot(n.homeX - px, n.homeZ - pz);
      // keep active NPCs that are already close so they do not pop in and out
      if (n.active && n._d < R + 6) continue;
      if (n._d > R + 14) n.active = false;
    }
    const near = this.npcs.filter((n) => n._d <= R).sort((a, b) => a._d - b._d);
    const chosen = new Set(near.slice(0, this.maxActive));
    // do not drop an active NPC in the middle of a sentence if it is still near
    for (const n of this.npcs) {
      if (n.active && n._d <= R + 4 && (chosen.size < this.maxActive + 2)) chosen.add(n);
    }
    // keep talking pairs together: a chat partner stays on stage with their
    // friend, otherwise the conversation (and its voice) never starts
    for (const n of [...chosen]) {
      if (n.role !== 'chat' || n.partner == null) continue;
      const other = this.npcs.find((o) => o.index === n.partner);
      if (other && other._d <= R + 8) chosen.add(other);
    }
    for (const n of this.npcs) {
      const on = chosen.has(n);
      if (n.active !== on) {
        n.active = on;
        n.group.visible = on;
        if (n.kite) n.kite.visible = on;
        if (n.nameTag) n.nameTag.visible = on;
        if (!on && !n.character) {
          n.talking = false;
          n.gesture = 0;
          if (n.armL) n.armL.rotation.set(0, 0, 0);
          if (n.armR) n.armR.rotation.set(0, 0, 0);
          n.hips.rotation.set(0, 0, 0);
          n.hips.position.y = HIP_Y;
        }
      }
    }
  }

  _say(npc, line, duration) {
    // People only talk (voice, bubble and subtitle) when the player is near.
    // Far-away NPCs stay silent so their voices never come from across the map.
    const px = this.px ?? npc.x;
    const pz = this.pz ?? npc.z;
    if (Math.hypot(npc.x - px, npc.z - pz) > 14) return false;
    const shown = this.bubbles.say(npc, line, duration);
    if (shown && this.onSpeak) {
      const female = npc.cfg?.outfit === 'feminine' || npc.cfg?.outfit === 'burqa';
      try {
        this.onSpeak(line, npc.x, npc.z, npc.seed, {
          name: npc.displayName || '',
          kid: !!npc.kid,
          female,
        });
      } catch { /* voice is optional */ }
    }
    return shown;
  }

  _soloLine(npc, poolKey) {
    const pool = SOLO[poolKey];
    if (!pool || !pool.length) return;
    npc.lineIdx = (npc.lineIdx + 1 + (npc.seed % 3)) % pool.length;
    const line = pool[npc.lineIdx];
    const dur = 2.6 + Math.min(2.4, line.ro.length * 0.028);
    if (this._say(npc, line, dur)) {
      npc.gesture = 1.1;
      npc.sayCd = 7 + ((npc.seed * 7 + Math.floor(this.time)) % 9);
    } else {
      npc.sayCd = 0.7;
    }
  }

  _updateTalks(dt, px, pz) {
    this.talkTimer -= dt;
    for (let i = 0; i < this.talks.length; i++) {
      const t = this.talks[i];
      const a = this.npcs[t.a];
      const b = this.npcs[t.b];
      if (!a.active || !b.active || !a.script) continue;
      const midX = (a.x + b.x) / 2;
      const midZ = (a.z + b.z) / 2;
      if (Math.hypot(midX - px, midZ - pz) > 15) continue;
      t.timer -= dt;
      if (t.timer > 0) continue;
      const script = TALKS[a.script];
      if (!script) continue;
      if (t.step >= script.length) {
        t.step = 0;
        t.timer = 2.6 + ((a.seed + Math.floor(this.time)) % 5) * 0.55;
        continue;
      }
      const speaker = t.step % 2 === 0 ? a : b;
      const listener = t.step % 2 === 0 ? b : a;
      const line = script[t.step];
      const dur = 2.8 + Math.min(2.8, line.ro.length * 0.03);
      const shown = this._say(speaker, line, dur);
      if (!shown) {
        t.timer = 0.5;
        continue;
      }
      speaker.talking = true;
      speaker.gesture = 1.0;
      listener.talking = false;
      speaker.gestureDir = t.step % 2 === 0 ? 1 : -1;
      t.step++;
      t.timer = dur + 0.35;
      a.talkStep = t.step;
    }
  }

  _seedTalks() {
    // pair up every chat role with its partner
    for (const n of this.npcs) {
      if (n.role !== 'chat' || n.partner == null) continue;
      if (n.index > n.partner) continue;
      const other = this.npcs.find((o) => o.index === n.partner);
      if (!other) continue;
      this.talks.push({
        a: n.index, b: other.index,
        timer: 0.6 + ((n.seed * 13) % 20) * 0.25,
        step: (n.seed % 3) * 2,
      });
    }
  }

  _turn(bones, name, x, y, z) {
    const bone = bones[name];
    if (!bone) return;
    _ce.set(x, y, z, 'YXZ');
    _cq.setFromEuler(_ce);
    bone.quaternion.multiply(_cq);
  }

  /** Walk cycle for NPCs built from the player character model. */
  _walkUpdateCharacter(npc, dt) {
    if (npc.paused) {
      // someone is driving past: wait at the edge of the road and let them go
      npc.group.position.set(npc.x, 0, npc.z);
      npc.moving = false;
      if (npc.mixer) {
        npc.walkAction.timeScale = 0.25;
        npc.mixer.update(dt);
      }
      return;
    }
    const w = npc.walk;
    npc.walkT += dt * npc.walkSpeed * npc.walkDir;
    let pos = npc.walkStart + npc.walkT;
    if (pos > w.max) { npc.walkT -= (pos - w.max) * 2; npc.walkDir = -1; }
    else if (pos < w.min) { npc.walkT += (w.min - pos) * 2; npc.walkDir = 1; }
    pos = npc.walkStart + npc.walkT;
    if (npc.walkAxis === 'x') npc.x = pos; else npc.z = pos;
    const dir = npc.walkDir;
    if (npc.walkAxis === 'x') npc.heading = dir >= 0 ? PI / 2 : -PI / 2;
    else npc.heading = dir >= 0 ? 0 : PI;
    npc.group.position.set(npc.x, 0, npc.z);
    npc.group.rotation.y = npc.heading;
    npc.moving = true;
    if (!npc.mixer) {
      const clip = this.character.walkClip;
      if (clip) {
        npc.mixer = new THREE.AnimationMixer(npc.rig);
        npc.walkAction = npc.mixer.clipAction(clip);
        npc.walkAction.play();
      }
    }
    if (npc.mixer) {
      npc.walkAction.timeScale = Math.max(0.55, npc.walkSpeed / 1.45);
      npc.mixer.update(dt);
    } else {
      npc.applyStand();
      npc.phase += dt * npc.walkSpeed * 5.6;
      const sw = Math.sin(npc.phase);
      this._turn(npc.bones, 'LeftUpLeg', sw * 0.5, 0, 0);
      this._turn(npc.bones, 'RightUpLeg', -sw * 0.5, 0, 0);
      this._turn(npc.bones, 'Hips', 0.04, 0, sw * 0.03);
    }
  }

  /** Standing roles for NPCs built from the player character model. */
  _roleUpdateCharacter(npc, dt) {
    const t = this.time;
    const sd = npc.seed;
    const b = npc.bones;
    npc.applyStand();
    const breathe = Math.sin(t * 1.3 + sd) * 0.018;
    let bodyYaw = 0;
    let pitch = 0;
    let roll = Math.sin(t * 0.9 + sd) * 0.02;
    let armRx = 0, armRz = 0, armLx = 0, armLz = 0, foreRx = 0, foreLx = 0;
    let headYaw = Math.sin(t * 0.7 + sd) * 0.14;
    let headPitch = Math.sin(t * 1.1 + sd * 0.7) * 0.02;

    npc.gesture = Math.max(0, npc.gesture - dt * 1.35);
    if (npc.gesture > 0) {
      const g = Math.sin(Math.min(1, npc.gesture) * PI);
      armRx -= g * 0.9;
      armRz -= g * 0.2;
      foreRx -= g * 0.5;
    }

    switch (npc.role) {
      case 'chat': {
        const other = npc.partner != null ? this.npcs[npc.partner] : null;
        if (other) {
          const want = Math.atan2(other.x - npc.x, other.z - npc.z);
          let d = want - npc.heading;
          d = Math.atan2(Math.sin(d), Math.cos(d));
          npc.heading += d * Math.min(1, dt * 6);
          npc.group.rotation.y = npc.heading;
        }
        headYaw = Math.sin(t * 1.5 + sd) * 0.16 + (npc.talking ? Math.sin(t * 9) * 0.05 : 0);
        armRx = -0.08 + Math.sin(t * 1.4 + sd) * 0.08;
        foreRx = -0.15;
        break;
      }
      case 'chaiwala': {
        const sip = Math.max(0, Math.sin(t * 0.55 + sd)) ** 2;
        armRx = sip > 0.55 ? -1.3 : -0.2;
        foreRx = sip > 0.55 ? -0.75 : -0.2;
        break;
      }
      case 'vendor':
      case 'caller': {
        const wave = Math.max(0, Math.sin(t * 1.1 + sd * 0.8));
        armRx = -0.3 - wave * 1.45;
        armRz = 0.1 + wave * 0.35;
        foreRx = -0.2 - wave * 0.3;
        headYaw = Math.sin(t * 1.3 + sd) * 0.3;
        break;
      }
      case 'shopkeeper': {
        armLx = -0.25; armRx = -0.3 + Math.sin(t * 1.2 + sd) * 0.12;
        foreRx = -0.45;
        break;
      }
      case 'batter': {
        const cyc = (t * 0.42 + sd * 0.7) % 1;
        const swing = cyc < 0.22 ? Math.sin((cyc / 0.22) * PI) : 0;
        pitch = 0.08;
        bodyYaw = -0.35 + swing * 1.1;
        armRx = -1.95 + swing * 1.6; armRz = 0.25 - swing * 0.5;
        foreRx = -0.2;
        armLx = -0.55; armLz = -0.25;
        roll = -0.04 + swing * 0.15;
        headYaw = -bodyYaw * 0.6;
        break;
      }
      case 'bowler': {
        const cyc = (t * 0.36 + sd * 0.3) % 1;
        const wind = cyc < 0.3 ? cyc / 0.3 : 0;
        armRx = -0.2 - wind * 4.4;
        pitch = 0.05 + wind * 0.1;
        break;
      }
      case 'traffic': {
        const cyc = t * 0.33 + sd;
        const stop = Math.sin(cyc) > 0;
        armRx = stop ? -1.5 - Math.max(0, Math.sin(cyc * 2)) ** 1.5 * 0.4 : -0.3;
        armRz = stop ? 0.15 : 0.05;
        bodyYaw = Math.sin(cyc * 0.5) * 0.8;
        headYaw = Math.sin(cyc * 0.5) * 0.3;
        break;
      }
      case 'cleaner': {
        const s = Math.sin(t * 2.4 + sd);
        pitch = 0.15;
        bodyYaw = s * 0.3;
        armRx = -0.72 - s * 0.3;
        armRz = 0.1 + Math.sin(t * 2.4 + sd + PI / 2) * 0.45;
        foreRx = -0.45;
        armLx = -0.35; armLz = 0.15;
        break;
      }
      case 'selfie': {
        const cyc = t * 0.24 + sd;
        armRx = -2.25 + Math.sin(cyc * 2) * 0.06;
        armRz = 0.12 + Math.sin(cyc) * 0.08;
        foreRx = -0.35;
        armLx = -0.2; armLz = 0.2;
        headYaw = Math.sin(cyc * 1.5) * 0.25;
        break;
      }
      case 'kite': {
        const pull = Math.sin(t * 2.1 + sd) * 0.5 + Math.sin(t * 4.3 + sd) * 0.2;
        armRx = -2.1 - pull * 0.4;
        armRz = 0.1 + pull * 0.2;
        foreRx = -0.25;
        armLx = -0.5;
        pitch = -0.1;
        headPitch = -0.25;
        bodyYaw = Math.sin(t * 0.6 + sd) * 0.18;
        if (npc.kite) {
          const k = npc.kite;
          k.position.set(
            npc.x + 6 + Math.sin(t * 0.5 + npc.kitePhase) * 1.6,
            11 + Math.sin(t * 0.9 + npc.kitePhase) * 0.7,
            npc.z + 4 + Math.cos(t * 0.37 + npc.kitePhase) * 1.4
          );
          k.rotation.y = t * 0.5 + npc.kitePhase;
          k.rotation.z = Math.sin(t * 1.7 + npc.kitePhase) * 0.3;
        }
        break;
      }
      case 'eat': {
        const cyc = (t * 0.55 + sd * 0.4) % 1;
        const lift = cyc < 0.35 ? Math.sin((cyc / 0.35) * PI) : 0;
        armLx = -0.95; armLz = 0.15; foreLx = -0.6;
        armRx = -1.15 - lift * 0.9; armRz = 0.15; foreRx = -0.6;
        headPitch = 0.08 * lift;
        break;
      }
      case 'namaz': {
        const cycle = [5.5, 2.2, 2.4, 2.6, 1.4];
        npc.namazTimer -= dt;
        if (npc.namazTimer <= 0) {
          npc.namazStep = (npc.namazStep + 1) % cycle.length;
          npc.namazTimer = cycle[npc.namazStep];
        }
        const step = npc.namazStep;
        headYaw = 0; roll = 0;
        let kneel = 0;
        if (step === 0 || step === 2) {
          // qiyam: standing with hands folded
          pitch = 0; armLx = -0.5; armLz = -0.1; foreLx = -1.15; armRx = -0.5; armRz = 0.1; foreRx = -1.15;
        } else if (step === 1) {
          // ruku
          pitch = 0.9; kneel = 0.1; armRx = -0.6; foreRx = -0.35; armLx = -0.6; foreLx = -0.35; headPitch = 0.1;
        } else if (step === 3) {
          // sajda: kneel down and put the forehead on the carpet
          pitch = 1.12; kneel = 1; armRx = -1.1; foreRx = -0.65; armLx = -1.1; foreLx = -0.65; headPitch = 0.1;
        } else {
          // jalsa: sitting between the two sajdas
          pitch = 0.3; kneel = 0.7; armRx = -0.45; foreRx = -0.6; armLx = -0.45; foreLx = -0.6;
        }
        // fold the legs under the body so the knees rest on the floor
        const legBack = kneel * 1.05;
        const kneeBend = kneel * 1.7;
        this._turn(b, 'LeftUpLeg', -legBack, 0, 0);
        this._turn(b, 'RightUpLeg', -legBack, 0, 0);
        this._turn(b, 'LeftLeg', kneeBend, 0, 0);
        this._turn(b, 'RightLeg', kneeBend, 0, 0);
        if (b.Hips) b.Hips.position.y -= kneel * 0.42 + pitch * 0.04;
        break;
      }
      case 'imam': {
        // leads the prayer and raises both hands in dua now and then
        const dua = Math.max(0, Math.sin(t * 0.24 + sd) - 0.62) / 0.38;
        armRx = -1.15 * dua; armLx = -1.15 * dua;
        armRz = 0.12 * dua; armLz = -0.12 * dua;
        foreRx = -0.55 * dua; foreLx = -0.55 * dua;
        headPitch = 0.04 + Math.sin(t * 0.5 + sd) * 0.03;
        headYaw = Math.sin(t * 0.4 + sd) * 0.2;
        break;
      }
      default:
        break;
    }

    this._turn(b, 'Hips', pitch, bodyYaw, roll);
    this._turn(b, 'Spine01', breathe, 0, 0);
    this._turn(b, 'Head', headPitch, headYaw, 0);
    this._turn(b, 'RightArm', armRx, 0, armRz);
    this._turn(b, 'RightForeArm', foreRx, 0, 0);
    this._turn(b, 'LeftArm', armLx, 0, armLz);
    this._turn(b, 'LeftForeArm', foreLx, 0, 0);
  }

  _walkUpdate(npc, dt) {
    if (npc.character) {
      this._walkUpdateCharacter(npc, dt);
      return;
    }
    const w = npc.walk;
    npc.walkT += dt * npc.walkSpeed * npc.walkDir;
    let pos = npc.walkStart + npc.walkT;
    if (pos > w.max) { npc.walkT -= (pos - w.max) * 2; npc.walkDir = -1; }
    else if (pos < w.min) { npc.walkT += (w.min - pos) * 2; npc.walkDir = 1; }
    pos = npc.walkStart + npc.walkT;
    if (npc.walkAxis === 'x') npc.x = pos; else npc.z = pos;
    const moving = true;
    npc.phase += dt * npc.walkSpeed * 5.6;
    const sw = Math.sin(npc.phase);
    npc.legL.rotation.x = sw * 0.58;
    npc.legR.rotation.x = -sw * 0.58;
    npc.hips.position.y = HIP_Y + Math.abs(Math.cos(npc.phase)) * 0.028;
    npc.hips.rotation.x = 0.055;
    npc.hips.rotation.z = Math.sin(npc.phase) * 0.03;
    // arms are merged into the torso for walkers; body sway sells the stride
    npc.group.position.set(npc.x, 0, npc.z);
    const dir = npc.walkDir;
    if (npc.walkAxis === 'x') npc.heading = dir >= 0 ? PI / 2 : -PI / 2;
    else npc.heading = dir >= 0 ? 0 : PI;
    npc.group.rotation.y = npc.heading;
    npc.moving = moving;
  }

  _roleUpdate(npc, dt, px, pz) {
    if (npc.character) {
      this._roleUpdateCharacter(npc, dt);
      return;
    }
    const t = this.time;
    const sd = npc.seed;
    // default idle breathing / weight shift
    let pitch = 0, roll = Math.sin(t * 0.9 + sd) * 0.02, hx = Math.sin(t * 1.1 + sd * 0.7) * 0.018;
    let armLx = Math.sin(t * 0.8 + sd) * 0.04, armLz = 0.07;
    let armRx = -Math.sin(t * 0.8 + sd) * 0.04, armRz = -0.07;
    let hipsY = HIP_Y;
    let bodyYaw = 0;

    // speaking gesture lifts the right arm a little
    npc.gesture = Math.max(0, npc.gesture - dt * 1.35);
    if (npc.gesture > 0) {
      const g = Math.sin(Math.min(1, npc.gesture) * PI);
      armRx -= g * 0.85;
      armRz -= g * 0.25;
    }

    switch (npc.role) {
      case 'chat': {
        const other = npc.partner != null ? this.npcs[npc.partner] : null;
        if (other) {
          const dx = other.x - npc.x;
          const dz = other.z - npc.z;
          const want = Math.atan2(dx, dz);
          let d = want - npc.heading;
          d = Math.atan2(Math.sin(d), Math.cos(d));
          npc.heading += d * Math.min(1, dt * 6);
          npc.group.rotation.y = npc.heading;
        }
        roll = Math.sin(t * 1.2 + sd) * 0.03;
        hx = Math.sin(t * 1.5 + sd) * 0.05 + (npc.talking ? Math.sin(t * 9) * 0.03 : 0);
        armLx = -0.05 + Math.sin(t * 1.4 + sd) * 0.06;
        break;
      }
      case 'chaiwala': {
        npc.actionTimer -= dt;
        if (npc.actionTimer <= 0 && npc.gesture <= 0) npc.actionTimer = 4 + (sd % 5) * 0.9;
        // raise the glass for a sip
        const sip = Math.max(0, Math.sin((t * 0.55 + sd) % (PI * 2))) ** 2;
        armRx = -1.05 * (sip > 0.55 ? 1 : 0) - 0.2;
        armRz = -0.35;
        break;
      }
      case 'vendor':
      case 'caller': {
        // wave customers over now and then
        const wave = Math.max(0, Math.sin(t * 1.1 + sd * 0.8));
        armRx = -0.35 - wave * 1.45;
        armRz = -0.3 - wave * 0.35;
        hx = Math.sin(t * 1.3 + sd) * 0.14;
        break;
      }
      case 'shopkeeper': {
        armLx = -0.25; armRx = -0.3 + Math.sin(t * 1.2 + sd) * 0.12;
        armRz = -0.3;
        break;
      }
      case 'batter': {
        // ready stance, then a big swing every few seconds
        const cyc = (t * 0.42 + sd * 0.7) % 1;
        const swing = cyc < 0.22 ? Math.sin((cyc / 0.22) * PI) : 0;
        hipsY = HIP_Y - 0.05;
        pitch = 0.09;
        bodyYaw = -0.4 + swing * 1.15;
        armLx = -0.6; armLz = -0.35;
        armRx = -2.0 + swing * 1.7; armRz = 0.25 - swing * 0.6;
        roll = -0.05 + swing * 0.18;
        npc.legL.rotation.x = -0.25; npc.legR.rotation.x = 0.22;
        break;
      }
      case 'bowler': {
        // run-up arm windmill
        const cyc = (t * 0.36 + sd * 0.3) % 1;
        const wind = cyc < 0.3 ? cyc / 0.3 : 0;
        armRx = -0.2 - wind * 4.6;
        armRz = -0.1;
        pitch = 0.06 + wind * 0.12;
        npc.legL.rotation.x = wind * 0.5;
        npc.legR.rotation.x = -wind * 0.5;
        break;
      }
      case 'traffic': {
        // raise and lower the paddle, turn between the two flows
        const cyc = t * 0.33 + sd;
        const stop = Math.sin(cyc) > 0 ? 1 : 0;
        const smooth = Math.max(0, Math.sin(cyc * 2)) ** 1.5;
        armRx = stop ? -1.45 - smooth * 0.5 : -0.3;
        armRz = stop ? -0.35 : -0.25;
        bodyYaw = Math.sin(cyc * 0.5) * 0.85;
        hx = Math.sin(cyc * 0.5) * 0.3;
        break;
      }
      case 'cleaner': {
        // sweep left and right
        const s = Math.sin(t * 2.4 + sd);
        armRx = -0.75 - s * 0.35;
        armRz = -0.2 + Math.sin(t * 2.4 + sd + PI / 2) * 0.55;
        armLx = -0.4; armLz = 0.3;
        pitch = 0.16;
        bodyYaw = s * 0.3;
        break;
      }
      case 'selfie': {
        const cyc = t * 0.24 + sd;
        armRx = -2.35 + Math.sin(cyc * 2) * 0.06;
        armRz = -0.18 + Math.sin(cyc) * 0.08;
        armLx = -0.2; armLz = 0.25;
        hx = Math.sin(cyc * 1.5) * 0.2;
        roll = Math.sin(cyc) * 0.04;
        break;
      }
      case 'kite': {
        const pull = Math.sin(t * 2.1 + sd) * 0.5 + Math.sin(t * 4.3 + sd) * 0.2;
        armRx = -2.15 - pull * 0.4;
        armRz = -0.1 + pull * 0.25;
        armLx = -0.5;
        pitch = -0.12; // leaning back, looking up at the patang
        hx = -0.28 + Math.sin(t * 0.8 + sd) * 0.1;
        bodyYaw = Math.sin(t * 0.6 + sd) * 0.18;
        if (npc.kite) {
          const k = npc.kite;
          const kx = npc.x + 6 + Math.sin(t * 0.5 + npc.kitePhase) * 1.6;
          const kz = npc.z + 4 + Math.cos(t * 0.37 + npc.kitePhase) * 1.4;
          const ky = 11 + Math.sin(t * 0.9 + npc.kitePhase) * 0.7;
          k.position.set(kx, ky, kz);
          k.rotation.y = t * 0.5 + npc.kitePhase;
          k.rotation.z = Math.sin(t * 1.7 + npc.kitePhase) * 0.3;
        }
        break;
      }
      case 'eat': {
        // plate in the left hand, right hand lifts food to the mouth
        const cyc = (t * 0.55 + sd * 0.4) % 1;
        const lift = cyc < 0.35 ? Math.sin((cyc / 0.35) * PI) : 0;
        armLx = -1.05; armLz = 0.28;
        armRx = -1.25 - lift * 0.95;
        armRz = 0.28 + lift * 0.12;
        hx = 0.08 * lift;
        break;
      }
      case 'namaz': {
        // qiyam -> ruku -> qiyam -> sajda -> back, slow and calm
        const cycle = [5.5, 2.2, 2.4, 2.6, 1.4];
        npc.namazTimer -= dt;
        if (npc.namazTimer <= 0) {
          npc.namazStep = (npc.namazStep + 1) % cycle.length;
          npc.namazTimer = cycle[npc.namazStep];
        }
        const step = npc.namazStep;
        if (step === 0 || step === 2) {
          pitch = 0; armLx = -0.95; armLz = -0.55; armRx = -0.95; armRz = 0.55;
        } else if (step === 1) {
          pitch = 1.02; armLx = -0.15; armLz = 0.05; armRx = -0.15; armRz = -0.05;
        } else if (step === 3) {
          pitch = 1.42; hipsY = HIP_Y - 0.34;
          armLx = -1.2; armLz = -0.2; armRx = -1.2; armRz = 0.2;
        } else {
          pitch = 0.35; armLx = -0.6; armLz = -0.25; armRx = -0.6; armRz = 0.25;
        }
        hx = 0;
        roll = 0;
        break;
      }
      default:
        break;
    }

    npc.hips.rotation.x = pitch;
    npc.hips.rotation.z = roll;
    npc.hips.position.y = hipsY;
    npc.torso.rotation.y = 0;
    if (npc.hips) npc.hips.rotation.y = bodyYaw;
    if (npc.armL) { npc.armL.rotation.x = armLx; npc.armL.rotation.z = armLz; }
    if (npc.armR) { npc.armR.rotation.x = armRx; npc.armR.rotation.z = armRz; }
    if (npc.role !== 'batter' && npc.role !== 'bowler') {
      npc.legL.rotation.x = 0;
      npc.legR.rotation.x = 0;
    }
  }

  update(dt, time, px, pz) {
    this.time = time;
    this.px = px;
    this.pz = pz;
    // release stale bubbles when the player runs away from them
    this.bubbles.update(dt);

    this.activationTimer -= dt;
    if (this.activationTimer <= 0) {
      this.activationTimer = 0.45;
      this._activate(px, pz);
      if (!this.talks.length) this._seedTalks();
    }

    let active = 0;
    let visible = 0;
    let blobIdx = 0;
    this._applyThreats(dt);
    for (const npc of this.npcs) {
      if (!npc.active) continue;
      active++;
      visible++;
      if (npc.role === 'walker') {
        this._walkUpdate(npc, dt);
      } else {
        this._roleUpdate(npc, dt, px, pz);
      }
      const nx = npc.x + npc.dodgeX;
      const nz = npc.z + npc.dodgeZ;
      npc.group.position.set(nx, 0, nz);
      // bubble height follows the scaled body; name tag sits just above the head
      npc.bubbleY = npc.headY + 0.62;
      if (npc.nameTag) npc.nameTag.position.set(nx, npc.headY + 0.3, nz);
      if (npc.kite && !npc.kite.visible) npc.kite.visible = true;

      // contact blob
      _dummy.position.set(nx, 0.06, nz);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(npc.scale, 1, npc.scale);
      _dummy.updateMatrix();
      if (blobIdx < 128) this.blobs.setMatrixAt(blobIdx++, _dummy.matrix);
    }
    if (this.blobs.count !== blobIdx) this.blobs.count = blobIdx;
    if (blobIdx > 0) this.blobs.instanceMatrix.needsUpdate = true;

    // conversations between pairs
    this._updateTalks(dt, px, pz);

    // solo lines for the rest (chai wala, vendors, walkers, kite flyers...)
    for (const npc of this.npcs) {
      if (!npc.active) continue;
      npc.sayCd -= dt;
      if (npc.sayCd > 0) continue;
      const key = npc.cfg.say || (npc.role === 'walker' ? 'walker' : null);
      if (!key) { npc.sayCd = 6 + (npc.seed % 8); continue; }
      if (npc.script) {
        // chat pairs speak through their conversation script, not solo lines
        npc.sayCd = 5 + (npc.seed % 6);
        continue;
      }
      if (Math.hypot(npc.x - px, npc.z - pz) > 13) {
        npc.sayCd = 0.8;
        continue;
      }
      this._soloLine(npc, key);
    }

    let talking = 0;
    for (const t of this.talks) {
      if (this.npcs[t.a]?.active && this.npcs[t.b]?.active) talking++;
    }
    this.stats.active = active;
    this.stats.visible = visible;
    this.stats.bubbles = this.bubbles.busy;
    this.stats.talking = talking;
  }

  getStats() {
    return { ...this.stats };
  }

  /** Active NPC positions for the minimap (returns flat [x, z, ...]). */
  getDots() {
    const out = [];
    for (const n of this.npcs) {
      if (!n.active) continue;
      out.push(n.x, n.z);
    }
    return out;
  }

  forceTalk(npcIndex, lineIndex = 0) {
    const npc = this.npcs[npcIndex];
    if (!npc) return false;
    const script = TALKS[npc.script];
    const line = script ? script[lineIndex % script.length] : null;
    if (!line) return false;
    return this._say(npc, line, 5);
  }
}
