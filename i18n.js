// English / Arabic translations — apply with data-i18n attributes
export const translations = {
  en: {
    appName: 'Care-Pro Transportation',
    login: 'Login',
    logout: 'Logout',
    signIn: 'Sign In',
    signInSubtitle: 'Drivers and admin — sign in to continue',
    loginId: 'Login ID',
    password: 'Password',
    signInWithGmail: 'Sign in with Gmail',
    orDivider: 'or use login ID',
    adminLogin: 'Admin Login',
    driverLogin: 'Driver Login',
    welcomeBack: 'Welcome back',
    invalidCredentials: 'Invalid login ID or password',
    sessionExpired: 'Session expired. Please sign in again.',
    selectLanguage: 'Language',
    english: 'English',
    arabic: 'العربية',
    driverPortal: 'Driver Portal',
    adminDashboard: 'Admin Dashboard',
    scheduleHub: 'Schedule Hub',
    newRequest: 'New Request',
    myRequests: 'My Requests',
    busNumber: 'Bus / Vehicle Number',
    yourName: 'Your Name',
    dateTime: 'Date & Time',
    problemMessage: 'What is the problem with the bus?',
    submitRequest: 'Submit Request',
    requestSubmitted: 'Request submitted successfully',
    noRequests: 'No requests yet',
    statusOpen: 'Open',
    statusReplied: 'Replied',
    statusClosed: 'Closed',
    adminReply: 'Admin Reply',
    typeReply: 'Type your reply...',
    sendReply: 'Send',
    allRequests: 'All Driver Requests',
    notifications: 'Notifications',
    noNotifications: 'No notifications',
    markAllRead: 'Mark all read',
    newRequestFrom: 'New request from',
    replyFromAdmin: 'Admin replied to your request',
    replyFromDriver: 'Driver replied',
    syncSheets: 'Sync Live Sheets',
    syncing: 'Syncing...',
    syncSuccess: 'Google Sheets synced successfully',
    syncFailed: 'Using cached data — sync failed',
    mySchedule: 'My Schedule Today',
    driverDetails: 'My Driver Details',
    iqama: 'Iqama / National ID',
    vehicle: 'Vehicle',
    dayOff: 'Day Off',
    replacement: 'Backup Driver',
    vacation: 'Vacation Plan',
    service: 'Vehicle Service',
    trips: 'Trips',
    conversation: 'Conversation',
    closeRequest: 'Close Request',
    openHub: 'Open Schedule Hub',
    totalDrivers: 'Total Drivers',
    pendingRequests: 'Pending',
    gmailHint: 'Use the Gmail linked to your driver account',
    gmailNotFound: 'No driver account found for this Gmail',
    autoFilled: 'Auto-filled from your profile',
    requiredField: 'This field is required',
    viewAll: 'View All',
    back: 'Back',
    admin: 'Admin',
    driver: 'Driver',
    searchRequests: 'Search requests...',
    filterAll: 'All',
    filterOpen: 'Open',
    filterClosed: 'Closed',
    loading: 'Loading...',
    connectingSheets: 'Connecting to Google Sheets...',
    welcomeDriver: 'Submit a maintenance or bus issue request below',
    welcomeAdmin: 'Manage driver requests and reply in real time',
    loginPageTitle: 'Login | Care-Pro Transportation',
    driverPageTitle: 'Driver Portal | Care-Pro',
    adminPageTitle: 'Admin Dashboard | Care-Pro',
    hubPageTitle: 'Driver Schedules | Care-Pro',
    themeToggle: 'Toggle theme',
    selectDriverGmail: 'Select your driver profile',
    continueBtn: 'Continue',
    gmailSignInNote: 'For Gmail: add your Google OAuth Client ID in config.js (see README)',
    credentialsHint: 'Driver login ID = name + phone from sheet (e.g. khanraheem0501234567). Password = that phone + ID reversed. Admin: admin / carepro2026',
    loginIdPlaceholder: 'e.g. khanraheem0501234567',
    badgeDuty: 'On duty',
    badgeOff: 'Off',
    noDriversFound: 'No drivers found',
    noMatchingClients: 'No matching clients found',
    noTripsAssigned: 'No trips or schedule assigned to this driver.',
    availableStandby: 'Available / On Standby',
    freeSlot: 'Free Slot',
    noVehicle: 'No vehicle',
    themeLight: 'Light mode',
    themeDark: 'Dark mode',
    shiftLabel: 'Shift',
    shiftGeneral: 'General',
    driverLabel: 'Driver',
    timeLabel: 'Time',
    fldLocation: 'Location',
    stopLocation: 'Stop location',
    stopLocationName: 'Stop location name',
    routeSequence: 'Route (in order)',
    noTripsToday: 'No trips scheduled for today',
    routingCalculating: 'Calculating…',
    routingRefreshed: 'Distances refreshed (live OSRM)',
    refreshRoutes: 'Refresh distances',
    routingLiveHint: 'Live distance only when Location has a real address (not client name alone)',
    routingNeedsLocation: 'Add address in Location',
    routingFailed: 'Route not found',
    routingLiveTag: 'live',
    routingStopNeedsAddress: 'Add addresses for route to stop',
    replies: 'replies',
    you: 'You',
    requestDetails: 'Request Details',
    refresh: 'Refresh',
    home: 'Home',
    statTotal: 'Total',
    statOnDuty: 'On Duty',
    statOffDuty: 'Off Duty',
    searchPlaceholder: 'Search drivers or clients...',
    clientResults: 'Client Schedule Results',
    driversBack: 'Drivers',
    driverHub: 'Driver Hub',
    driverDetailsHub: 'Driver Details',
    dailyTripSchedule: 'Daily Trip Schedule',
    welcomeHub: 'Welcome to Care-Pro Transportation',
    welcomeHubDesc: 'Select a driver from the sidebar to view their full schedule and all details from your Google Sheet.',
    guideSearch: 'Search by driver name, vehicle ID, or rest days',
    guideSync: 'Sync live spreadsheet data instantly',
    guideTheme: 'Switch themes for night operation',
    onDutyToday: 'On Duty Today',
    offDutyToday: 'Rest Day (Off) Today',
    offDutyReplacement: 'Rest day — covered by',
    coveringFor: 'Covering',
    coveringToday: 'Covering today',
    scheduleOffBanner: 'You are off today. Your route is covered by:',
    scheduleOffNoReplacement: 'You are off today. No replacement assigned.',
    scheduleCoverBanner: 'Also driving routes for',
    badgeCovering: 'Covering',
    na: 'N/A',
    none: 'None',
    tripsCountLabel: 'active trips / stops',
    noSheetDetails: 'No extra details in sheet for this driver yet.',
    fldStartPoint: 'Start Point',
    fldEndPoint: 'End Point',
    fldStartTime: 'Start Time',
    fldEndTime: 'End Time',
    fldScheduledStops: 'Scheduled Stops',
    fldScheduledTrips: 'Scheduled Trips',
    fldEstimatedDistance: 'Estimated Distance',
    fldEstimatedDuration: 'Estimated Duration',
    fldRequiredDocuments: 'Required Documents',
    fldNationality: 'Nationality',
    fldDateOfJoining: 'Date of Joining',
    fldEstimatedFuel: 'Estimated Fuel Consumption',
    fldActualFuel: 'Actual Fuel Consumption',
    fldContactInfo: 'Driver Contact Info',
    fldLicenseNumber: 'License Number',
    fldLicenseExpiry: 'License Expiry',
    fldVacationDays: 'Vacation Days',
    fldLastService: 'Last Service Date',
    fldNextService: 'Next Service Due',
    tripsSyncWarn: 'trips tab not loaded',
    sheetMustBePublic: 'Google Sheet must be shared: Anyone with the link can view'
  },
  ar: {
    appName: 'كير-برو للنقل',
    login: 'تسجيل الدخول',
    logout: 'تسجيل الخروج',
    signIn: 'تسجيل الدخول',
    signInSubtitle: 'السائقون والمدير — سجّل الدخول للمتابعة',
    loginId: 'معرف الدخول',
    password: 'كلمة المرور',
    signInWithGmail: 'تسجيل الدخول بجيميل',
    orDivider: 'أو استخدم معرف الدخول',
    adminLogin: 'دخول المدير',
    driverLogin: 'دخول السائق',
    welcomeBack: 'مرحباً بعودتك',
    invalidCredentials: 'معرف الدخول أو كلمة المرور غير صحيحة',
    sessionExpired: 'انتهت الجلسة. يرجى تسجيل الدخول مرة أخرى.',
    selectLanguage: 'اللغة',
    english: 'English',
    arabic: 'العربية',
    driverPortal: 'بوابة السائق',
    adminDashboard: 'لوحة المدير',
    scheduleHub: 'مركز الجداول',
    newRequest: 'طلب جديد',
    myRequests: 'طلباتي',
    busNumber: 'رقم الحافلة / المركبة',
    yourName: 'اسمك',
    dateTime: 'التاريخ والوقت',
    problemMessage: 'ما هي المشكلة في الحافلة؟',
    submitRequest: 'إرسال الطلب',
    requestSubmitted: 'تم إرسال الطلب بنجاح',
    noRequests: 'لا توجد طلبات بعد',
    statusOpen: 'مفتوح',
    statusReplied: 'تم الرد',
    statusClosed: 'مغلق',
    adminReply: 'رد المدير',
    typeReply: 'اكتب ردك...',
    sendReply: 'إرسال',
    allRequests: 'جميع طلبات السائقين',
    notifications: 'الإشعارات',
    noNotifications: 'لا توجد إشعارات',
    markAllRead: 'تعليم الكل كمقروء',
    newRequestFrom: 'طلب جديد من',
    replyFromAdmin: 'رد المدير على طلبك',
    replyFromDriver: 'رد السائق',
    syncSheets: 'مزامنة الجداول',
    syncing: 'جاري المزامنة...',
    syncSuccess: 'تمت مزامنة Google Sheets بنجاح',
    syncFailed: 'بيانات مخزنة — فشلت المزامنة',
    mySchedule: 'جدولي اليوم',
    driverDetails: 'بياناتي',
    iqama: 'الإقامة / الهوية',
    vehicle: 'المركبة',
    dayOff: 'يوم الراحة',
    replacement: 'السائق البديل',
    vacation: 'خطة الإجازة',
    service: 'صيانة المركبة',
    trips: 'الرحلات',
    conversation: 'المحادثة',
    closeRequest: 'إغلاق الطلب',
    openHub: 'فتح مركز الجداول',
    totalDrivers: 'إجمالي السائقين',
    pendingRequests: 'قيد الانتظار',
    gmailHint: 'استخدم جيميل المرتبط بحساب السائق',
    gmailNotFound: 'لا يوجد حساب سائق لهذا الجيميل',
    autoFilled: 'يُملأ تلقائياً من ملفك',
    requiredField: 'هذا الحقل مطلوب',
    viewAll: 'عرض الكل',
    back: 'رجوع',
    admin: 'المدير',
    driver: 'السائق',
    searchRequests: 'بحث في الطلبات...',
    filterAll: 'الكل',
    filterOpen: 'مفتوح',
    filterClosed: 'مغلق',
    loading: 'جاري التحميل...',
    connectingSheets: 'جاري الاتصال بـ Google Sheets...',
    welcomeDriver: 'أرسل طلب صيانة أو مشكلة في الحافلة أدناه',
    welcomeAdmin: 'إدارة طلبات السائقين والرد فوراً',
    loginPageTitle: 'تسجيل الدخول | كير-برو',
    driverPageTitle: 'بوابة السائق | كير-برو',
    adminPageTitle: 'لوحة المدير | كير-برو',
    hubPageTitle: 'جداول السائقين | كير-برو',
    themeToggle: 'تبديل المظهر',
    selectDriverGmail: 'اختر ملف السائق',
    continueBtn: 'متابعة',
    gmailSignInNote: 'للجيميل: أضف معرف Google OAuth في config.js',
    credentialsHint: 'معرف السائق = الاسم + رقم الجوال من الجدول. كلمة المرور = عكس (الرقم + المعرف). المدير: admin / carepro2026',
    loginIdPlaceholder: 'مثال: khanraheem0501234567',
    badgeDuty: 'في الخدمة',
    badgeOff: 'راحة',
    noDriversFound: 'لا يوجد سائقون',
    noMatchingClients: 'لا توجد نتائج للعملاء',
    noTripsAssigned: 'لا توجد رحلات مجدولة لهذا السائق.',
    availableStandby: 'متاح / في الانتظار',
    freeSlot: 'فترة حرة',
    noVehicle: 'لا توجد مركبة',
    themeLight: 'الوضع الفاتح',
    themeDark: 'الوضع الداكن',
    shiftLabel: 'الوردية',
    shiftGeneral: 'عام',
    driverLabel: 'السائق',
    timeLabel: 'الوقت',
    fldLocation: 'الموقع',
    stopLocation: 'موقع التوقف',
    stopLocationName: 'اسم موقع التوقف',
    routeSequence: 'المسار (بالترتيب)',
    noTripsToday: 'لا توجد رحلات مجدولة اليوم',
    routingCalculating: 'جاري الحساب…',
    routingRefreshed: 'تم تحديث المسافات (OSRM مباشر)',
    refreshRoutes: 'تحديث المسافات',
    routingLiveHint: 'المسافة المباشرة فقط عند وجود عنوان حقيقي في Location',
    routingNeedsLocation: 'أضف العنوان في Location',
    routingFailed: 'لم يُعثر على مسار',
    routingLiveTag: 'مباشر',
    routingStopNeedsAddress: 'أضف العناوين للوصول لموقع التوقف',
    replies: 'ردود',
    you: 'أنت',
    requestDetails: 'تفاصيل الطلب',
    refresh: 'تحديث',
    home: 'الرئيسية',
    statTotal: 'الإجمالي',
    statOnDuty: 'في الخدمة',
    statOffDuty: 'خارج الخدمة',
    searchPlaceholder: 'بحث عن سائق أو عميل...',
    clientResults: 'نتائج جدول العميل',
    driversBack: 'السائقون',
    driverHub: 'مركز السائقين',
    driverDetailsHub: 'تفاصيل السائق',
    dailyTripSchedule: 'جدول الرحلات اليومي',
    welcomeHub: 'مرحباً بك في كير-برو للنقل',
    welcomeHubDesc: 'اختر سائقاً من القائمة لعرض جدوله وجميع البيانات من Google Sheet.',
    guideSearch: 'ابحث باسم السائق أو رقم المركبة أو يوم الراحة',
    guideSync: 'مزامنة بيانات الجدول مباشرة',
    guideTheme: 'تبديل المظهر للعمل الليلي',
    onDutyToday: 'في الخدمة اليوم',
    offDutyToday: 'يوم راحة اليوم',
    offDutyReplacement: 'يوم راحة — البديل',
    coveringFor: 'تغطية',
    coveringToday: 'يغطي اليوم',
    scheduleOffBanner: 'أنت في إجازة اليوم. مسارك يغطيه:',
    scheduleOffNoReplacement: 'أنت في إجازة اليوم. لا يوجد بديل.',
    scheduleCoverBanner: 'يقود أيضاً مسارات',
    badgeCovering: 'تغطية',
    na: 'غير متوفر',
    none: 'لا يوجد',
    tripsCountLabel: 'رحلات / محطات نشطة',
    noSheetDetails: 'لا توجد تفاصيل إضافية في الجدول لهذا السائق.',
    fldStartPoint: 'نقطة البداية',
    fldEndPoint: 'نقطة النهاية',
    fldStartTime: 'وقت البداية',
    fldEndTime: 'وقت النهاية',
    fldScheduledStops: 'محطات مجدولة',
    fldScheduledTrips: 'رحلات مجدولة',
    fldEstimatedDistance: 'المسافة التقديرية',
    fldEstimatedDuration: 'المدة التقديرية',
    fldRequiredDocuments: 'المستندات المطلوبة',
    fldNationality: 'الجنسية',
    fldDateOfJoining: 'تاريخ الالتحاق',
    fldEstimatedFuel: 'استهلاك الوقود التقديري',
    fldActualFuel: 'استهلاك الوقود الفعلي',
    fldContactInfo: 'معلومات الاتصال',
    fldLicenseNumber: 'رقم الرخصة',
    fldLicenseExpiry: 'انتهاء الرخصة',
    fldVacationDays: 'أيام الإجازة',
    fldLastService: 'تاريخ آخر صيانة',
    fldNextService: 'الصيانة القادمة',
    tripsSyncWarn: 'لم يُحمّل جدول الرحلات',
    sheetMustBePublic: 'يجب مشاركة Google Sheet: أي شخص لديه الرابط يمكنه العرض'
  }
};

let currentLang = localStorage.getItem('carepro_lang') || 'en';

export function getLang() {
  return currentLang;
}

export function setLang(lang) {
  if (!translations[lang]) return;
  currentLang = lang;
  localStorage.setItem('carepro_lang', lang);
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.body?.classList.toggle('lang-ar', lang === 'ar');
  document.body?.classList.toggle('lang-en', lang === 'en');
  applyTranslations();
}

export function t(key) {
  return translations[currentLang][key] || translations.en[key] || key;
}

export function applyTranslations(root = document) {
  root.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    const val = t(key);
    if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
      if (el.hasAttribute('data-i18n-placeholder')) return;
    } else if (el.querySelector('i') && el.querySelector('span')) {
      const span = el.querySelector('span');
      if (span) span.textContent = val;
      return;
    } else if (el.tagName !== 'INPUT' && el.tagName !== 'TEXTAREA') {
      el.textContent = val;
    }
  });
  root.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
    const key = el.getAttribute('data-i18n-placeholder');
    el.placeholder = t(key);
  });
  root.querySelectorAll('[data-i18n-title]').forEach(el => {
    const key = el.getAttribute('data-i18n-title');
    el.title = t(key);
  });
  const titleKey = document.body?.getAttribute('data-page-title');
  if (titleKey) document.title = t(titleKey);
}

export function initI18n() {
  document.documentElement.lang = currentLang;
  document.documentElement.dir = currentLang === 'ar' ? 'rtl' : 'ltr';
  document.body?.classList.toggle('lang-ar', currentLang === 'ar');
  document.body?.classList.toggle('lang-en', currentLang === 'en');
  applyTranslations();
}

/** Duty badge text for hub / driver lists */
export function dutyStatusLabel(status) {
  return status === 'ON_DUTY' ? t('badgeDuty') : t('badgeOff');
}

export function setupLangToggle(containerId = 'lang-toggle') {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = `
    <button type="button" class="lang-btn ${currentLang === 'en' ? 'active' : ''}" data-lang="en">EN</button>
    <button type="button" class="lang-btn ${currentLang === 'ar' ? 'active' : ''}" data-lang="ar">عربي</button>
  `;
  container.querySelectorAll('.lang-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      setLang(btn.dataset.lang);
      container.querySelectorAll('.lang-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.lang === currentLang);
      });
      document.dispatchEvent(new CustomEvent('languageChanged', { detail: { lang: currentLang } }));
    });
  });
}
