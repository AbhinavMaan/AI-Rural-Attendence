export const translations = {
  en: {
    appTitle: 'ShalaHaziri AI',
    appSubtitle: 'Offline Attendance & MDM System for Rural Schools',
    schoolName: 'Govt. Model Higher Primary School, Rampur',
    schoolCode: 'UDISE: 23140508901',
    district: 'Shivpuri, MP',

    // Network status
    online: 'Online',
    offline: 'Offline',
    simulatedOffline: 'Offline (Simulated)',
    synced: 'Central DB Synced',
    syncPending: 'Records Pending Sync',
    syncing: 'Syncing Data...',
    syncNow: 'Sync Now',

    // Navigation
    tabAttendance: 'Take Attendance',
    tabRoster: 'Students Roster',
    tabMdm: 'Mid-Day Meal (MDM)',
    tabAnalytics: 'Reports & Analytics',
    tabSync: 'Offline Sync Queue',

    // Controls
    selectClass: 'Select Class',
    date: 'Date',
    period: 'Session / Period',
    morning: 'Morning (प्रातः)',
    afternoon: 'Afternoon (दोपहर)',
    teacher: 'Class Teacher',

    // Modes
    modeScenarios: 'Preset Scenarios',
    modeCamera: 'Live Camera',
    modeUpload: 'Upload Photo',

    // Attendance labels
    present: 'Present',
    absent: 'Absent',
    excused: 'Excused Leave',
    late: 'Late Arrival',
    totalEnrolled: 'Total Enrolled',
    markedPresent: 'Marked Present',
    markedAbsent: 'Marked Absent',
    attendanceRate: 'Attendance Rate',

    // AI
    aiAssisting: 'AI Face Identification Active',
    aiConfidence: 'Confidence',
    facesDetected: 'Faces Detected',
    verifiedCount: 'Auto-Matched',
    needsReview: 'Needs Confirmation',
    unrecognized: 'Unrecognized Faces',
    tapToConfirm: 'Tap bounding box to verify identity',
    lowLightEnhance: 'Low-Light Enhance',

    // Actions
    markAllPresent: 'Mark All Present',
    clearAll: 'Clear Attendance',
    saveAttendance: 'Save Attendance (Offline Ready)',
    saving: 'Saving...',
    savedLocally: 'Attendance saved locally to device!',
    syncedWithServer: 'Synchronized with central database!',
    exportCsv: 'Export CSV',
    printReport: 'Print Sheet',

    // MDM
    mdmTitle: 'Daily Mid-Day Meal (MDM) Calculator',
    mdmDescription: 'Automatic grain and budget allocation based on verified attendance.',
    riceWheat: 'Foodgrains (Rice/Wheat)',
    pulses: 'Pulses (Dal)',
    edibleOil: 'Edible Oil',
    vegetables: 'Vegetables & Condiments',
    cookingCost: 'Cooking Cost Allocation',
    perChildRate: 'Govt. Norm: 100g grains, ₹5.45 cooking cost / primary child',

    // Dropout alerts
    dropoutWarning: 'Chronic Absenteeism Alert',
    dropoutDesc: 'Students with 2+ consecutive absences flagged for guardian outreach.',
    callParent: 'Call Guardian',
    homeVisit: 'Suggest Home Visit',

    // Enrolling
    enrollStudent: 'Enroll New Student',
    rollNo: 'Roll No',
    studentName: 'Student Name',
    gender: 'Gender',
    guardianName: 'Guardian Name',
    phone: 'Contact Number',
    takeReferencePhoto: 'Take Reference Photo'
  },

  hi: {
    appTitle: 'शालाहाज़िरी AI',
    appSubtitle: 'ग्रामीण विद्यालयों हेतु ऑफ़लाइन उपस्थिति एवं मध्याह्न भोजन प्रणाली',
    schoolName: 'शासकीय एकीकृत माध्यमिक शाला, रामपुर',
    schoolCode: 'यूडाइस: 23140508901',
    district: 'शिवपुरी (म.प्र.)',

    // Network status
    online: 'ऑनलाइन (नेटवर्क उपलब्ध)',
    offline: 'ऑफ़लाइन (इंटरनेट नहीं)',
    simulatedOffline: 'ऑफ़लाइन मोड (परीक्षण)',
    synced: 'केंद्रीय सर्वर पर सुरक्षित',
    syncPending: 'रिकॉर्ड सिंक हेतु लंबित',
    syncing: 'डेटा सिंक हो रहा है...',
    syncNow: 'अभी सिंक करें',

    // Navigation
    tabAttendance: 'कक्षा उपस्थिति लें',
    tabRoster: 'छात्र नामांकन सूची',
    tabMdm: 'मध्याह्न भोजन (MDM)',
    tabAnalytics: 'रिपोर्ट व आंकड़े',
    tabSync: 'ऑफ़लाइन सिंक कतार',

    // Controls
    selectClass: 'कक्षा चुनें',
    date: 'दिनांक',
    period: 'सत्र / घंटी',
    morning: 'प्रातःकालीन सत्र',
    afternoon: 'दोपहर सत्र',
    teacher: 'कक्षाध्यापक',

    // Modes
    modeScenarios: 'प्रारूप चित्र (परीक्षण)',
    modeCamera: 'लाइव कैमरा',
    modeUpload: 'फोटो अपलोड',

    // Attendance labels
    present: 'उपस्थित',
    absent: 'अनुपस्थित',
    excused: 'अवकाश',
    late: 'विलंब से',
    totalEnrolled: 'कुल नामांकित',
    markedPresent: 'उपस्थित छात्र',
    markedAbsent: 'अनुपस्थित छात्र',
    attendanceRate: 'उपस्थिति प्रतिशत',

    // AI
    aiAssisting: 'AI चेहरा पहचान प्रणाली सक्रिय',
    aiConfidence: 'सटीकता',
    facesDetected: 'चेहरे पहचाने गए',
    verifiedCount: 'स्वतः मिलान',
    needsReview: 'पुष्टि अपेक्षित',
    unrecognized: 'अपरिचित चेहरे',
    tapToConfirm: 'पहचान की पुष्टि हेतु बॉक्स पर टैप करें',
    lowLightEnhance: 'कम रोशनी सुधार',

    // Actions
    markAllPresent: 'सभी को उपस्थित करें',
    clearAll: 'रीसेट करें',
    saveAttendance: 'उपस्थिति दर्ज करें (ऑफ़लाइन सुरक्षित)',
    saving: 'सहेजा जा रहा है...',
    savedLocally: 'उपस्थिति स्थानीय मेमोरी (IndexedDB) में सहेजी गई!',
    syncedWithServer: 'केंद्रीय डेटाबेस में सफलतापूर्वक सिंक हुआ!',
    exportCsv: 'CSV निर्यात',
    printReport: 'प्रिंट रजिस्टर',

    // MDM
    mdmTitle: 'दैनिक मध्याह्न भोजन (MDM) गणना',
    mdmDescription: 'सत्यापित उपस्थिति अनुसार खाद्यान्न एवं कुकिंग लागत का स्वतः निर्धारण।',
    riceWheat: 'खाद्यान्न (गेहूं/चावल)',
    pulses: 'दाल (मात्रा)',
    edibleOil: 'खाद्य तेल',
    vegetables: 'सब्जी व मसाले',
    cookingCost: 'रसोई लागत (कुकिंग कॉस्ट)',
    perChildRate: 'शासकीय मानक: 100 ग्राम खाद्यान्न, ₹5.45 कुकिंग लागत / प्राथमिक छात्र',

    // Dropout alerts
    dropoutWarning: 'सतत अनुपस्थिति / ड्रॉपआउट चेतावनी',
    dropoutDesc: 'लगातार 2 या अधिक दिन अनुपस्थित छात्रों की सूची।',
    callParent: 'अभिभावक को कॉल करें',
    homeVisit: 'गृह संपर्क हेतु चिन्हित',

    // Enrolling
    enrollStudent: 'नया छात्र नामांकित करें',
    rollNo: 'रोल नंबर',
    studentName: 'छात्र का नाम',
    gender: 'लिंग',
    guardianName: 'अभिभावक का नाम',
    phone: 'मोबाइल नंबर',
    takeReferencePhoto: 'पहचान हेतु फोटो खींचें'
  }
};
