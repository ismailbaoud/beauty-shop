import type { Messages } from './fr';

const rules = new Intl.PluralRules('ar');

/** Arabic counts one, two, a few (3 to 10), many (11 to 99) and the rest differently. */
const counted = (count: number, one: string, two: string, few: string, many: string, other: string): string => {
  const form = rules.select(count);
  if (form === 'one') return one;
  if (form === 'two') return two;
  return `${count} ${form === 'few' ? few : form === 'many' ? many : other}`;
};
const products = (count: number): string => counted(count, 'منتج واحد', 'منتجان', 'منتجات', 'منتجًا', 'منتج');

export const ar: Messages = {
  language: 'اللغة',
  skip: 'انتقلي إلى المنتجات',
  categories: 'الفئات',
  all: 'الكل',
  allProducts: 'كل المنتجات',
  close: 'إغلاق',
  askAnything: 'عندك سؤال؟ راسلينا على واتساب',
  items: products,
  products,
  shades: (count) => counted(count, 'لون واحد', 'لونان', 'ألوان', 'لونًا', 'لون'),
  pair: (label, value) => `${label}: ${value}`,
  inShade: (name, shade) => `${name}، ${shade}`,

  hero: ['اختاري', 'لونك.'],
  pageColour: 'لون هذه الصفحة',
  heroText: 'أرسلي قائمتك على واتساب عندما تكونين جاهزة.',
  seeProducts: 'شاهدي المنتجات',
  emptyCategory: ['لا يوجد شيء هنا بعد. قطع جديدة في الطريق، فألقي نظرة على ', 'باقي المنتجات', '.'],
  photoSoon: 'الصورة قريبًا',
  soldOut: 'نفدت الكمية',
  addNamed: (name) => `أضيفي ${name} إلى السلة`,
  chooseShade: 'اختاري اللون',

  shade: 'اللون',
  quantity: 'الكمية',
  oneLess: 'إنقاص واحد',
  oneMore: 'زيادة واحد',
  addToBag: 'أضيفي إلى السلة',
  added: 'تمت الإضافة',
  soldOutNow: 'نفدت الكمية حاليًا.',
  soldOutAsk: 'راسلينا على واتساب لمعرفة موعد توفره من جديد.',
  askAbout: 'اسألي عنه على واتساب',
  question: (name, url) => `مرحبًا! لدي سؤال عن ${name}: ${url}`,
  photosOf: (name, count) => `صور ${name} (${count})`,
  photoOf: (name, index, count) => `${name}، صورة ${index} من ${count}`,
  related: 'قد يعجبك أيضًا',

  howToOrder: 'كيف تطلبين',
  steps: [
    ['املئي سلتك', 'اختاري الألوان والكميات. لا حاجة إلى حساب.'],
    ['أرسليها على واتساب', 'نكتب الرسالة بدلًا عنك، وما عليك إلا الضغط على إرسال.'],
    ['نرد عليك للتأكيد', 'نتأكد من توفر المنتجات ونتفق معك على التوصيل والدفع.'],
  ],
  chatCaption: (shop) => `هكذا ستبدو رسالتك إلى ${shop}`,
  chatReply: 'مرحبًا! كل شيء متوفر. أين نوصل طلبك؟',

  orderGreeting: 'مرحبًا! أود أن أطلب:',
  total: 'المجموع',
  name: 'الاسم',
  address: 'العنوان',
  note: 'ملاحظة',

  bag: 'السلة',
  viewBag: 'عرض السلة',
  openingBag: 'جارٍ فتح السلة',
  bagFailed: 'لم تُفتح السلة. تحققي من الاتصال وحاولي مرة أخرى.',
  yourBag: 'سلتك',
  lastStep: 'خطوة أخيرة',
  closeBag: 'إغلاق السلة',
  inYourBag: (what) => `أضيف إلى سلتك: ${what}.`,
  quantityOf: (what) => `كمية ${what}`,
  remove: (what) => `حذف ${what}`,
  addDetails: 'أضيفي اسمك أو عنوانك أو ملاحظة',
  detailsHint: 'اختياري. يُضاف إلى الرسالة ويبقى على هذا الجهاز.',
  addressField: 'المدينة أو عنوان التوصيل',
  order: 'اطلبي على واتساب',
  orderHint: 'يفتح واتساب ومعه قائمتك. لا تدفعين شيئًا هنا.',
  notOpen: 'سنبدأ استقبال الطلبات قريبًا. سلتك محفوظة هنا.',
  emptyBag: 'سلتك فارغة. اضغطي + على ما يعجبك ليظهر هنا.',
  keepLooking: 'متابعة التسوق',
  pressSend: (shop) => `اضغطي على إرسال في واتساب، وسيصلك الرد من ${shop} هناك للتأكيد.`,
  sentIt: 'أرسلتها، إفراغ السلة',
  backToBag: 'العودة إلى السلة',
  gone: (what) => `لم يعد متوفرًا فأزلناه من السلة: ${what}.`,
  nowSoldOut: (what) => `نفدت كميته فأزلناه من السلة: ${what}.`,
  newPrice: (what, price) => `السعر الجديد: ${what}، ${price}.`,

  notFoundTitle: 'الصفحة غير موجودة',
  notFound: 'هذه الصفحة مُسحت',
  notFoundText: 'ربما أزيل المنتج، أو في الرابط خطأ.',
  errorTitle: 'حدث خطأ ما',
  error: 'لم يُفتح المتجر',
  errorText: 'المشكلة من جهتنا، وسلتك محفوظة. انتظري لحظة ثم حاولي مرة أخرى.',
  tryAgain: 'حاولي مرة أخرى',
};
