/**
 * bionovaModuleTranslations.js
 * Full Hindi (hi) and Telugu (te) translations for every BIONOVA 2.0 module.
 * Functional UI labels, button names, and field names remain in English quotes.
 */

export const MODULE_TRANSLATIONS = {
  "admin-dashboard": {
    hi: {
      category: "डैशबोर्ड",
      summary: "कुल प्लांट, प्रोजेक्ट, कर्मचारी, सक्रिय कार्य और मॉड्यूल सारांश का मुख्य कार्यकारी दृश्य।",
      prerequisites: ["Admin या 'ADMIN_DASHBOARD' अनुमति के साथ लॉगिन"],
      steps: [
        "शीर्ष KPI कार्ड ('Total Plants', 'Total Projects', 'Total Employees', 'Active Tasks') देखें।",
        "प्रोजेक्ट स्थिति, माइलस्टोन प्रगति और कार्य स्थिति चार्ट की समीक्षा करें।",
        "Inventory, Procurement, Visitors या DPR खोलने के लिए 'Enterprise Operations & Module Dashboards' तक स्क्रॉल करें।"
      ],
      tips: ["किसी भी मॉड्यूल को सीधे खोलने के लिए उसके सारांश कार्ड पर क्लिक करें।"]
    },
    te: {
      category: "డాష్‌బోర్డులు",
      summary: "మొత్తం ప్లాంట్లు, ప్రాజెక్టులు, ఉద్యోగులు, యాక్టివ్ టాస్క్‌లు మరియు మాడ్యూల్ సారాంశాల ప్రధాన దృశ్యం.",
      prerequisites: ["Admin లేదా 'ADMIN_DASHBOARD' అనుమతితో లాగిన్"],
      steps: [
        "పై KPI కార్డులు ('Total Plants', 'Total Projects', 'Total Employees', 'Active Tasks') చూడండి.",
        "ప్రాజెక్ట్ స్థితి, మైల్‌స్టోన్ పురోగతి మరియు టాస్క్ స్థితి చార్ట్‌లను పరిశీలించండి.",
        "Inventory, Procurement, Visitors లేదా DPR తెరవడానికి 'Enterprise Operations & Module Dashboards' వద్దకు స్క్రోల్ చేయండి."
      ],
      tips: ["ఆ మాడ్యూల్‌ను నేరుగా తెరవడానికి ఏదైనా సారాంశ కార్డుపై క్లిక్ చేయండి."]
    }
  },
  "pm-dashboard": {
    hi: {
      category: "डैशबोर्ड",
      summary: "चल रहे प्रोजेक्ट, कुल प्रगति %, विलंबित प्रोजेक्ट, माइलस्टोन और उच्च-प्राथमिकता वाले कार्यों को ट्रैक करता है।",
      prerequisites: ["कम से कम एक 'Live' प्रोजेक्ट बना होना चाहिए"],
      steps: [
        "सभी प्रोजेक्ट या किसी एक प्रोजेक्ट को देखने के लिए 'Project' फ़िल्टर ड्रॉपडाउन का उपयोग करें।",
        "'Delayed Milestones', 'Upcoming Milestones' और 'High Priority Tasks' तालिकाओं की निगरानी करें।",
        "प्रोजेक्ट, माइलस्टोन या गैंट चार्ट पर जाने के लिए त्वरित लिंक का उपयोग करें।"
      ],
      tips: ["DPR स्वीकृत करने से पहले प्रतिदिन 'Delayed Projects' की समीक्षा करें।"]
    },
    te: {
      category: "డాష్‌బోర్డులు",
      summary: "కొనసాగుతున్న ప్రాజెక్టులు, మొత్తం పురోగతి %, ఆలస్యమైన ప్రాజెక్టులు, మైల్‌స్టోన్లు మరియు అత్యధిక ప్రాధాన్యత గల టాస్క్‌లను ట్రాక్ చేస్తుంది.",
      prerequisites: ["కనీసం ఒక 'Live' ప్రాజెక్ట్ సృష్టించబడి ఉండాలి"],
      steps: [
        "అన్ని ప్రాజెక్టులు లేదా ఒక ప్రత్యేక ప్రాజెక్ట్ చూడటానికి 'Project' ఫిల్టర్ డ్రాప్‌డౌన్ ఉపయోగించండి.",
        "'Delayed Milestones', 'Upcoming Milestones' మరియు 'High Priority Tasks' పట్టికలను పర్యవేక్షించండి.",
        "ప్రాజెక్ట్, మైల్‌స్టోన్ లేదా గ్యాంట్ చార్ట్‌కు వెళ్లడానికి త్వరిత చర్యలను ఉపయోగించండి."
      ],
      tips: ["DPRలను ఆమోదించే ముందు ప్రతిరోజూ 'Delayed Projects'ను సమీక్షించండి."]
    }
  },
  "user-dashboard": {
    hi: {
      category: "डैशबोर्ड",
      summary: "व्यक्तिगत कार्यक्षेत्र जो आपके असाइन किए गए कार्य, प्रोजेक्ट भागीदारी और आगामी समय-सीमा दिखाता है।",
      prerequisites: ["'USER_DASHBOARD' अनुमति वाला कर्मचारी खाता"],
      steps: [
        "अपने खुले, प्रगति पर और अतिदेय (Overdue) कार्यों की संख्या देखें।",
        "'My Tasks' या 'My Projects' खोलने के लिए त्वरित लिंक पर क्लिक करें।"
      ],
      tips: ["प्रगति अपडेट करने और टिप्पणी जोड़ने के लिए प्रतिदिन 'My Tasks' देखें।"]
    },
    te: {
      category: "డాష్‌బోర్డులు",
      summary: "మీకు కేటాయించిన టాస్క్‌లు, ప్రాజెక్ట్ భాగస్వామ్యం మరియు రాబోయే గడువులను చూపే వ్యక్తిగత వర్క్‌స్పేస్.",
      prerequisites: ["'USER_DASHBOARD' అనుమతి ఉన్న ఉద్యోగి ఖాతా"],
      steps: [
        "మీ ఓపెన్, ప్రోగ్రెస్‌లో ఉన్న మరియు గడువు దాటిన (Overdue) టాస్క్‌ల సంఖ్యను చూడండి.",
        "'My Tasks' లేదా 'My Projects' తెరవడానికి త్వరిత లింక్‌లపై క్లిక్ చేయండి."
      ],
      tips: ["పురోగతిని అప్‌డేట్ చేయడానికి ప్రతిరోజూ 'My Tasks' చూడండి."]
    }
  },
  "company-master": {
    hi: {
      category: "संगठन सेटअप",
      summary: "BIONOVA सेटअप का पहला चरण: कानूनी कंपनियों/होल्डिंग संस्थाओं को पंजीकृत करें।",
      prerequisites: ["कोई नहीं — यह संगठन सेटअप का प्रारंभिक बिंदु है।"],
      steps: [
        "'+ Add New Company' पर क्लिक करें।",
        "* से चिह्नित आवश्यक फ़ील्ड ('Company Code', 'Company Name', 'State', 'Working Days Per Week', संपर्क विवरण) भरें।",
        "'Save' पर क्लिक करें। इसके बाद आप इस कंपनी से प्लांट और विभाग जोड़ सकते हैं।"
      ],
      tips: ["प्लांट या विभाग मैपिंग बनाने से पहले हमेशा कंपनी बनाएं।"]
    },
    te: {
      category: "సంస్థ సెటప్",
      summary: "BIONOVA సెటప్ మొదటి దశ: చట్టపరమైన కంపెనీలు/హోల్డింగ్ సంస్థలను నమోదు చేయండి.",
      prerequisites: ["ఏదీ లేదు — ఇది సంస్థ సెటప్ యొక్క ప్రారంభ స్థానం."],
      steps: [
        "'+ Add New Company' పై క్లిక్ చేయండి.",
        "* గుర్తు ఉన్న తప్పనిసరి ఫీల్డ్‌లు ('Company Code', 'Company Name', 'State', 'Working Days Per Week', సంప్రదింపు వివరాలు) పూరించండి.",
        "'Save' పై క్లిక్ చేయండి. ఆ తర్వాత ప్లాంట్లు మరియు విభాగాలను ఈ కంపెనీకి లింక్ చేయవచ్చు."
      ],
      tips: ["ప్లాంట్లు లేదా డిపార్ట్‌మెంట్ మ్యాపింగ్ చేసే ముందు ఎల్లప్పుడూ కంపెనీని సెటప్ చేయండి."]
    }
  },
  "plant-master": {
    hi: {
      category: "संगठन सेटअप",
      summary: "कंपनी के अंतर्गत बायोएनर्जी/CBG प्लांट और सुविधाएं पंजीकृत करें।",
      prerequisites: ["Company Master में कम से कम एक कंपनी बनी होनी चाहिए"],
      steps: [
        "'+ Add New Plant' पर क्लिक करें।",
        "मूल 'Company Reference' और 'State' चुनें।",
        "'Plant Code', 'Plant Name', 'Capacity' और 'Geo-location' (जैसे '17.438574 N') दर्ज करें।",
        "प्लांट सेव करें ताकि यह Agri-Land, Employees, Inventory और DPR में उपलब्ध हो।"
      ],
      tips: ["किसी विशेष प्लांट से जुड़े उपयोगकर्ता केवल उसी प्लांट का डेटा देख पाएंगे।"]
    },
    te: {
      category: "సంస్థ సెటప్",
      summary: "ఒక కంపెనీ కింద బయోఎనర్జీ/CBG ప్లాంట్లు మరియు సౌకర్యాలను నమోదు చేయండి.",
      prerequisites: ["Company Master లో కనీసం ఒక కంపెనీ సృష్టించబడి ఉండాలి"],
      steps: [
        "'+ Add New Plant' పై క్లిక్ చేయండి.",
        "సంబంధిత 'Company Reference' మరియు 'State' ఎంచుకోండి.",
        "'Plant Code', 'Plant Name', 'Capacity' మరియు 'Geo-location' (ఉదా: '17.438574 N') నమోదు చేయండి.",
        "Agri-Land, Employees, Inventory మరియు DPR లో అందుబాటులో ఉండేలా ప్లాంట్‌ను సేవ్ చేయండి."
      ],
      tips: ["ఒక ప్లాంట్‌కు పరిమితమైన వినియోగదారులు ఆ ప్లాంట్ డేటాను మాత్రమే చూస్తారు."]
    }
  },
  "land-master": {
    hi: {
      category: "संगठन सेटअप",
      summary: "बायोमास फीडस्टॉक के लिए प्लांट को कृषि भूमि खंड और लीज़ विवरण आवंटित करें।",
      prerequisites: ["Plant Master में कम से कम एक प्लांट बना होना चाहिए"],
      steps: [
        "'+ Add New Land' पर क्लिक करें।",
        "लक्ष्य 'Plant' चुनें, 'Survey Number', 'Village', 'Mandal', 'Area (Acres)' और 'Lease Start/End Dates' दर्ज करें।",
        "यदि उपलब्ध हो तो भूमि की फ़ोटो अपलोड करें और 'Save' पर क्लिक करें।"
      ],
      tips: ["सुनिश्चित करें कि 'Lease End Date', 'Lease Start Date' के बाद की हो।"]
    },
    te: {
      category: "సంస్థ సెటప్",
      summary: "బయోమాస్ ఫీడ్‌స్టాక్ కోసం ప్లాంట్‌కు వ్యవసాయ భూమి మరియు లీజు వివరాలను కేటాయించండి.",
      prerequisites: ["Plant Master లో కనీసం ఒక ప్లాంట్ సృష్టించబడి ఉండాలి"],
      steps: [
        "'+ Add New Land' పై క్లిక్ చేయండి.",
        "లక్ష్య 'Plant' ఎంచుకుని 'Survey Number', 'Village', 'Mandal', 'Area (Acres)' మరియు 'Lease Start/End Dates' నమోదు చేయండి.",
        "అందుబాటులో ఉంటే భూమి ఫోటోలను అప్‌లోడ్ చేసి 'Save' క్లిక్ చేయండి."
      ],
      tips: ["'Lease End Date' అనేది 'Lease Start Date' తర్వాత ఉండేలా చూసుకోండి."]
    }
  },
  "department-master": {
    hi: {
      category: "संगठन सेटअप",
      summary: "संगठनात्मक विभाग (जैसे Civil Engineering, Operations, HSE) बनाएं।",
      prerequisites: ["कोई नहीं"],
      steps: [
        "'+ Add New Department' पर क्लिक करें।",
        "'Department Code' और 'Department Name' (अक्षर/अंक/स्पेस) दर्ज करें।",
        "सेव करें, फिर Department Mapping में इसे कंपनी और प्लांट से जोड़ें।"
      ],
      tips: ["'Department Name' में विशेष वर्णों (special characters) का उपयोग न करें।"]
    },
    te: {
      category: "సంస్థ సెటప్",
      summary: "సంస్థాగత విభాగాలను (ఉదా: Civil Engineering, Operations, HSE) సృష్టించండి.",
      prerequisites: ["ఏదీ లేదు"],
      steps: [
        "'+ Add New Department' పై క్లిక్ చేయండి.",
        "'Department Code' మరియు 'Department Name' (అక్షరాలు/సంఖ్యలు/ఖాళీలు) నమోదు చేయండి.",
        "సేవ్ చేసి, Department Mapping లో కంపెనీ & ప్లాంట్‌కు లింక్ చేయండి."
      ],
      tips: ["'Department Name' లో ప్రత్యేక అక్షరాలను (special characters) ఉపయోగించకండి."]
    }
  },
  "department-mapping": {
    hi: {
      category: "संगठन सेटअप",
      summary: "विभागों को विशिष्ट कंपनियों और प्लांट से मैप करें ताकि कर्मचारियों को सही ढंग से जोड़ा जा सके।",
      prerequisites: ["Company, Plant और Department बने होने चाहिए"],
      steps: [
        "'+ Add Department Mapping' पर क्लिक करें।",
        "'Company' -> 'Plant' -> 'Department' चुनें।",
        "मैपिंग सेव करें।"
      ],
      tips: ["कर्मचारी केवल अपने चुने हुए प्लांट से मैप किए गए विभाग ही चुन सकता है।"]
    },
    te: {
      category: "సంస్థ సెటప్",
      summary: "ఉద్యోగులను సరిగ్గా కేటాయించడానికి విభాగాలను కంపెనీలు మరియు ప్లాంట్లతో మ్యాప్ చేయండి.",
      prerequisites: ["Company, Plant మరియు Department సృష్టించబడి ఉండాలి"],
      steps: [
        "'+ Add Department Mapping' పై క్లిక్ చేయండి.",
        "'Company' -> 'Plant' -> 'Department' ఎంచుకోండి.",
        "మ్యాపింగ్‌ను సేవ్ చేయండి."
      ],
      tips: ["ఉద్యోగి ఎంచుకున్న ప్లాంట్‌కు మ్యాప్ చేసిన విభాగాలు మాత్రమే కనిపిస్తాయి."]
    }
  },
  "designation-master": {
    hi: {
      category: "संगठन सेटअप",
      summary: "Employee Master और RBAC में उपयोग होने वाले पद (Designations) परिभाषित करें।",
      prerequisites: ["कोई नहीं"],
      steps: [
        "'+ Add New Designation' पर क्लिक करें।",
        "'Designation Code', 'Name' और वैकल्पिक विवरण दर्ज करें, फिर 'Save' करें।"
      ],
      tips: ["कर्मचारियों को जोड़ने से पहले पद बनाएं।"]
    },
    te: {
      category: "సంస్థ సెటప్",
      summary: "Employee Master మరియు RBAC లో ఉపయోగించే ఉద్యోగ హోదాలను (Designations) నిర్వచించండి.",
      prerequisites: ["ఏదీ లేదు"],
      steps: [
        "'+ Add New Designation' పై క్లిక్ చేయండి.",
        "'Designation Code', 'Name' మరియు ఐచ్ఛిక వివరణ నమోదు చేసి 'Save' చేయండి."
      ],
      tips: ["ఉద్యోగులను చేర్చే ముందు హోదాలను సృష్టించండి."]
    }
  },
  "employee-master": {
    hi: {
      category: "संगठन सेटअप",
      summary: "आंतरिक (Internal) और बाहरी (External) कर्मचारियों को जोड़ें तथा उन्हें कंपनी, प्लांट, विभाग और पद असाइन करें।",
      prerequisites: ["Company, Plant, Department Mapping और Designation"],
      steps: [
        "आवश्यकतानुसार 'Internal Employees' और 'External Employees' टैब के बीच स्विच करें।",
        "'+ Add New Employee' पर क्लिक करें, नाम, मान्य Email, Phone दर्ज करें और 'Working For' (Company या Plant) चुनें।",
        "'Plant', मैप किया गया 'Department', 'Designation' और 'Active' स्थिति चुनें, फिर 'Save' करें।"
      ],
      tips: ["कर्मचारी बनाने के बाद 'Assign Access Control' में उन्हें मॉड्यूल अनुमतियाँ दें।"]
    },
    te: {
      category: "సంస్థ సెటప్",
      summary: "అంతర్గత (Internal) మరియు బాహ్య (External) ఉద్యోగులను చేర్చి, వారికి కంపెనీ, ప్లాంట్, విభాగం మరియు హోదాను కేటాయించండి.",
      prerequisites: ["Company, Plant, Department Mapping మరియు Designation"],
      steps: [
        "అవసరమైన విధంగా 'Internal Employees' మరియు 'External Employees' ట్యాబ్‌ల మధ్య మారండి.",
        "'+ Add New Employee' పై క్లిక్ చేసి పేరు, చెల్లుబాటు అయ్యే Email, Phone నమోదు చేసి 'Working For' (Company లేదా Plant) ఎంచుకోండి.",
        "'Plant', మ్యాప్ చేసిన 'Department', 'Designation' మరియు 'Active' స్థితిని ఎంచుకుని 'Save' చేయండి."
      ],
      tips: ["ఉద్యోగిని సృష్టించిన తర్వాత 'Assign Access Control' లో మాడ్యూల్ అనుమతులు ఇవ్వండి."]
    }
  },
  "assign-access": {
    hi: {
      category: "एक्सेस कंट्रोल",
      summary: "'Direct Assign' या 'Role Templates' के माध्यम से स्क्रीन-स्तरीय RBAC अनुमतियाँ (View, Create, Edit, Delete) प्रबंधित करें।",
      prerequisites: ["Employee Master में कर्मचारी बने होने चाहिए"],
      steps: [
        "'Direct Assign' (कर्मचारी चुनें) या 'Assign via Template' (Admin, PM, Inventory Manager, Security, User) चुनें।",
        "स्क्रीन चुनें और 'View' / 'Create' / 'Edit' / 'Delete' अनुमतियाँ टॉगल करें।",
        "'Summary' चरण की समीक्षा करें और सेव करें।"
      ],
      tips: ["नए कर्मचारियों को सेकंडों में समान एक्सेस देने के लिए 'Role Templates' का उपयोग करें।"]
    },
    te: {
      category: "యాక్సెస్ కంట్రోల్",
      summary: "'Direct Assign' లేదా 'Role Templates' ద్వారా స్క్రీన్ స్థాయి RBAC అనుమతులను (View, Create, Edit, Delete) నిర్వహించండి.",
      prerequisites: ["Employee Master లో ఉద్యోగులు సృష్టించబడి ఉండాలి"],
      steps: [
        "'Direct Assign' (ఉద్యోగులను ఎంచుకోండి) లేదా 'Assign via Template' (Admin, PM, Inventory Manager, Security, User) ఎంచుకోండి.",
        "స్క్రీన్లను ఎంచుకుని 'View' / 'Create' / 'Edit' / 'Delete' అనుమతులను టోగుల్ చేయండి.",
        "'Summary' దశను సమీక్షించి సేవ్ చేయండి."
      ],
      tips: ["కొత్త ఉద్యోగులకు త్వరగా అనుమతులు ఇవ్వడానికి 'Role Templates' ఉపయోగించండి."]
    }
  },
  "project-access": {
    hi: {
      category: "एक्सेस कंट्रोल",
      summary: "व्यक्तिगत प्रोजेक्ट के लिए कर्मचारी-स्तरीय अनुमतियाँ और अप्रूवर भूमिकाएं दें।",
      prerequisites: ["प्रोजेक्ट और कर्मचारी बने होने चाहिए"],
      steps: [
        "'Grid' या 'List' व्यू में प्रोजेक्ट खोजें और 'Manage Access' पर क्लिक करें।",
        "'Permission', 'Employee' और 'Screen' टैब के बीच स्विच करें।",
        "एक्सेस या अप्रूवर फ्लैग बदलने के लिए 'Edit Permissions' पर क्लिक करें और सेव करें।"
      ],
      tips: ["निजी प्रोजेक्ट के कार्य देखने के लिए उपयोगकर्ताओं के पास 'Project Access' होना आवश्यक है।"]
    },
    te: {
      category: "యాక్సెస్ కంట్రోల్",
      summary: "ప్రతి ప్రాజెక్ట్ కోసం ఉద్యోగి స్థాయి అనుమతులు మరియు అప్రూవర్ పాత్రలను కేటాయించండి.",
      prerequisites: ["ప్రాజెక్టులు మరియు ఉద్యోగులు సృష్టించబడి ఉండాలి"],
      steps: [
        "'Grid' లేదా 'List' వ్యూలో ప్రాజెక్ట్‌ను కనుగొని 'Manage Access' పై క్లిక్ చేయండి.",
        "'Permission', 'Employee' మరియు 'Screen' ట్యాబ్‌ల మధ్య మారండి.",
        "యాక్సెస్ లేదా అప్రూవర్ ఫ్లాగ్‌లను మార్చడానికి 'Edit Permissions' క్లిక్ చేసి సేవ్ చేయండి."
      ],
      tips: ["ప్రైవేట్ ప్రాజెక్ట్ టాస్క్‌లను చూడటానికి వినియోగదారులకు 'Project Access' అవసరం."]
    }
  },
  "project-creation": {
    hi: {
      category: "प्रोजेक्ट प्रबंधन",
      summary: "बायोएनर्जी निर्माण/विस्तार प्रोजेक्ट (Draft, Live, Hold, Closed) बनाएं और प्रबंधित करें।",
      prerequisites: ["Company, Plant और Department Mapping"],
      steps: [
        "'+ Add New Project' पर क्लिक करें।",
        "'Project Name', 'Priority', 'Description', 'Objective', 'Deliverables' भरें और 'Company/Plant' + 'Department' चुनें।",
        "कैलेंडर पिकर से 'Tentative Start/End Dates' चुनें और 'Draft' या 'Live' के रूप में सेव करें।"
      ],
      tips: ["'Project List' में केवल 'Live'/'Closed' प्रोजेक्ट दिखते हैं; 'Draft' प्रोजेक्ट यहीं रहते हैं।"]
    },
    te: {
      category: "ప్రాజెక్ట్ నిర్వహణ",
      summary: "బయోఎనర్జీ నిర్మాణ/విస్తరణ ప్రాజెక్టులను (Draft, Live, Hold, Closed) సృష్టించండి మరియు నిర్వహించండి.",
      prerequisites: ["Company, Plant మరియు Department Mapping"],
      steps: [
        "'+ Add New Project' పై క్లిక్ చేయండి.",
        "'Project Name', 'Priority', 'Description', 'Objective', 'Deliverables' నమోదు చేసి 'Company/Plant' + 'Department' ఎంచుకోండి.",
        "క్యాలెండర్ పికర్ నుండి 'Tentative Start/End Dates' ఎంచుకుని 'Draft' లేదా 'Live' గా సేవ్ చేయండి."
      ],
      tips: ["'Project List' లో కేవలం 'Live'/'Closed' ప్రాజెక్టులు మాత్రమే కనిపిస్తాయి; 'Draft' ప్రాజెక్టులు ఇక్కడే ఉంటాయి."]
    }
  },
  "milestone-creation": {
    hi: {
      category: "प्रोजेक्ट प्रबंधन",
      summary: "प्रोजेक्ट के मुख्य माइलस्टोन, अवधि और लक्ष्य तिथियाँ परिभाषित करें।",
      prerequisites: ["Project Creation में प्रोजेक्ट बना होना चाहिए"],
      steps: [
        "'+ New Milestone' पर क्लिक करें।",
        "'Project' चुनें, 'Milestone Title', 'Duration' और 'Start Date' दर्ज करें, फिर 'Next Step' पर क्लिक करें।",
        "विवरण की समीक्षा करें और सेव करें।"
      ],
      tips: ["माइलस्टोन सीधे 'All Project Gantt Chart' और 'PM Dashboard' में दिखाई देते हैं।"]
    },
    te: {
      category: "ప్రాజెక్ట్ నిర్వహణ",
      summary: "ముఖ్యమైన ప్రాజెక్ట్ మైల్‌స్టోన్లు, వ్యవధి మరియు లక్ష్య తేదీలను నిర్వచించండి.",
      prerequisites: ["Project Creation లో ప్రాజెక్ట్ సృష్టించబడి ఉండాలి"],
      steps: [
        "'+ New Milestone' పై క్లిక్ చేయండి.",
        "'Project' ఎంచుకుని 'Milestone Title', 'Duration' మరియు 'Start Date' నమోదు చేసి 'Next Step' పై క్లిక్ చేయండి.",
        "వివరాలను సమీక్షించి సేవ్ చేయండి."
      ],
      tips: ["మైల్‌స్టోన్లు నేరుగా 'All Project Gantt Chart' మరియు 'PM Dashboard' లో కనిపిస్తాయి."]
    }
  },
  "project-list": {
    hi: {
      category: "प्रोजेक्ट प्रबंधन",
      summary: "सक्रिय/बंद प्रोजेक्ट देखें और Overview, Milestones, Change Logs, Forecasting तथा Gantt में जाएं।",
      prerequisites: ["कम से कम एक 'Live' या 'Closed' प्रोजेक्ट"],
      steps: [
        "/project-list (या /projects) पर प्रोजेक्ट खोजें या फ़िल्टर करें।",
        "'Overview', 'Milestones', 'Change Logs', 'Forecasting' और 'Project Gantt' देखने के लिए 'Actions' -> 'View Project Details' पर क्लिक करें।"
      ],
      tips: ["समय-सीमा में देरी को जल्दी पहचानने के लिए 'Project Forecasting' का उपयोग करें।"]
    },
    te: {
      category: "ప్రాజెక్ట్ నిర్వహణ",
      summary: "యాక్టివ్/క్లోజ్డ్ ప్రాజెక్టులను చూసి Overview, Milestones, Change Logs, Forecasting మరియు Gantt లోకి వెళ్లండి.",
      prerequisites: ["కనీసం ఒక 'Live' లేదా 'Closed' ప్రాజెక్ట్"],
      steps: [
        "/project-list (లేదా /projects) లో ప్రాజెక్టులను శోధించండి లేదా ఫిల్టర్ చేయండి.",
        "'Overview', 'Milestones', 'Change Logs', 'Forecasting' మరియు 'Project Gantt' చూడటానికి 'Actions' -> 'View Project Details' పై క్లిక్ చేయండి."
      ],
      tips: ["షెడ్యూల్ ఆలస్యాన్ని ముందుగానే గుర్తించడానికి 'Project Forecasting' ఉపయోగించండి."]
    }
  },
  "gantt-chart": {
    hi: {
      category: "प्रोजेक्ट प्रबंधन",
      summary: "ज़ूम, बेसलाइन तुलना, फ़िल्टर और CSV निर्यात के साथ मल्टी-प्रोजेक्ट टाइमलाइन।",
      prerequisites: ["माइलस्टोन/कार्यों वाले प्रोजेक्ट"],
      steps: [
        "नियोजित बनाम वास्तविक तिथियाँ देखने के लिए 'Zoom' और 'Baseline' टॉगल समायोजित करें।",
        "विशिष्ट प्रोजेक्ट या स्थिति पर ध्यान केंद्रित करने के लिए 'Filters' का उपयोग करें।",
        "gantt_chart.csv डाउनलोड करने के लिए 'Export' पर क्लिक करें।"
      ],
      tips: ["विलंबित माइलस्टोन को तुरंत हाइलाइट करने के लिए 'Baseline' चालू करें।"]
    },
    te: {
      category: "ప్రాజెక్ట్ నిర్వహణ",
      summary: "జూమ్, బేస్‌లైన్ పోలిక, ఫిల్టర్లు మరియు CSV ఎగుమతితో ఇంటరాక్టివ్ మల్టీ-ప్రాజెక్ట్ టైమ్‌లైన్.",
      prerequisites: ["మైల్‌స్టోన్లు/టాస్క్‌లు ఉన్న ప్రాజెక్టులు"],
      steps: [
        "ప్రణాళిక vs వాస్తవ తేదీలను చూడటానికి 'Zoom' మరియు 'Baseline' టోగుల్‌ను సర్దుబాటు చేయండి.",
        "ప్రత్యేక ప్రాజెక్టులు లేదా స్థితులను చూడటానికి 'Filters' ఉపయోగించండి.",
        "gantt_chart.csv డౌన్‌లోడ్ చేయడానికి 'Export' పై క్లిక్ చేయండి."
      ],
      tips: ["ఆలస్యమైన మైల్‌స్టోన్లను త్వరగా గుర్తించడానికి 'Baseline' ఆన్ చేయండి."]
    }
  },
  "task-boards": {
    hi: {
      category: "कार्य प्रबंधन",
      summary: "कानबन बोर्ड (/task-board, /user-task-board) और विस्तृत सूची (/my-tasks) में प्रोजेक्ट कार्य प्रबंधित करें।",
      prerequisites: ["किसी प्रोजेक्ट/माइलस्टोन के अंतर्गत कार्य असाइन किए गए हों"],
      steps: [
        "'My Tasks' (/my-tasks) या 'Task Board' (/task-board / /user-task-board) खोलें।",
        "'Project', 'Priority' या 'Status' ('Not Started', 'In Progress', 'Under Review', 'Closed') के अनुसार फ़िल्टर करें।",
        "पूर्णता % अपडेट करने, टिप्पणी जोड़ने या फ़ाइल अपलोड करने के लिए किसी कार्य को खोलें।"
      ],
      tips: ["बाहरी सहयोगी /external-task/:token के माध्यम से साझा किए गए कार्य देख/अपडेट कर सकते हैं।"]
    },
    te: {
      category: "టాస్క్ నిర్వహణ",
      summary: "కాన్బన్ బోర్డులు (/task-board, /user-task-board) మరియు వివరణాత్మక జాబితాలలో (/my-tasks) ప్రాజెక్ట్ టాస్క్‌లను నిర్వహించండి.",
      prerequisites: ["ఒక ప్రాజెక్ట్/మైల్‌స్టోన్ కింద టాస్క్‌లు కేటాయించబడి ఉండాలి"],
      steps: [
        "'My Tasks' (/my-tasks) లేదా 'Task Board' (/task-board / /user-task-board) తెరవండి.",
        "'Project', 'Priority' లేదా 'Status' ('Not Started', 'In Progress', 'Under Review', 'Closed') ద్వారా ఫిల్టర్ చేయండి.",
        "పురోగతి % అప్‌డేట్ చేయడానికి, కామెంట్స్ పోస్ట్ చేయడానికి లేదా ఫైళ్లు అప్‌లోడ్ చేయడానికి టాస్క్‌ను తెరవండి."
      ],
      tips: ["బాహ్య సహకారులు /external-task/:token ద్వారా షేర్ చేసిన టాస్క్‌లను అప్‌డేట్ చేయవచ్చు."]
    }
  },
  "assignment": {
    hi: {
      category: "कार्य प्रबंधन",
      summary: "प्रोजेक्ट माइलस्टोन के बाहर व्यक्तिगत कार्य असाइन करें और Go-Live तिथियाँ सेट करें।",
      prerequisites: ["Employee Master में कर्मचारी मौजूद हों"],
      steps: [
        "'+ Assign New Task' पर क्लिक करें, 'Title', 'Priority', 'Assigned To' और 'Start/Due Dates' दर्ज करें।",
        "'Assign' पर क्लिक करें -> 'Go-Live Calendar' सेट करें -> 'Preview Task Dates' -> 'Confirm Go Live'।",
        "'My Assignments' और 'Assigned by Me' टैब में कार्य ट्रैक करें।"
      ],
      tips: ["'Assign' पर क्लिक करने से पहले सुनिश्चित करें कि 'Start Date' भरी हुई है।"]
    },
    te: {
      category: "టాస్క్ నిర్వహణ",
      summary: "ప్రాజెక్ట్ మైల్‌స్టోన్ల వెలుపల వ్యక్తిగత టాస్క్‌లను కేటాయించండి మరియు Go-Live తేదీలను కాన్ఫిగర్ చేయండి.",
      prerequisites: ["Employee Master లో ఉద్యోగులు ఉండాలి"],
      steps: [
        "'+ Assign New Task' పై క్లిక్ చేసి 'Title', 'Priority', 'Assigned To' మరియు 'Start/Due Dates' నమోదు చేయండి.",
        "'Assign' క్లిక్ చేయండి -> 'Go-Live Calendar' సెటప్ -> 'Preview Task Dates' -> 'Confirm Go Live'.",
        "'My Assignments' మరియు 'Assigned by Me' ట్యాబ్‌లలో టాస్క్‌లను ట్రాక్ చేయండి."
      ],
      tips: ["'Assign' క్లిక్ చేసే ముందు 'Start Date' పూరించబడిందో లేదో నిర్ధారించుకోండి."]
    }
  },
  "calendar-holidays": {
    hi: {
      category: "योजना",
      summary: "Month/Week/Day कैलेंडर पर प्रोजेक्ट कार्य, माइलस्टोन और सार्वजनिक अवकाश देखें।",
      prerequisites: ["कार्य/माइलस्टोन या अवकाश सेट किए गए हों"],
      steps: [
        "Calendar (/calendar) में 'Month'/'Week'/'Day' स्विच करें और कार्य/माइलस्टोन फ़िल्टर टॉगल करें।",
        "Public Holidays (/public-holidays) में '+ Add Holiday' पर क्लिक करें या वर्तमान वर्ष की तिथि चुनकर अवकाश जोड़ें/संपादित करें।"
      ],
      tips: ["प्रोजेक्ट कार्य दिवसों की गणना करते समय सार्वजनिक अवकाश घटा दिए जाते हैं।"]
    },
    te: {
      category: "ప్రణాళిక",
      summary: "Month/Week/Day క్యాలెండర్లలో ప్రాజెక్ట్ టాస్క్‌లు, మైల్‌స్టోన్లు మరియు పబ్లిక్ సెలవులను చూడండి.",
      prerequisites: ["టాస్క్‌లు/మైల్‌స్టోన్లు లేదా సెలవులు కాన్ఫిగర్ చేయబడి ఉండాలి"],
      steps: [
        "Calendar (/calendar) లో 'Month'/'Week'/'Day' మారండి మరియు టాస్క్/మైల్‌స్టోన్ ఫిల్టర్లను టోగుల్ చేయండి.",
        "Public Holidays (/public-holidays) లో '+ Add Holiday' క్లిక్ చేయండి లేదా ప్రస్తుత సంవత్సరం తేదీపై క్లిక్ చేసి సెలవులు జోడించండి/సవరించండి."
      ],
      tips: ["ప్రాజెక్ట్ పని దినాలను లెక్కించేటప్పుడు పబ్లిక్ సెలవులు మినహాయించబడతాయి."]
    }
  },
  "executive": {
    hi: {
      category: "कार्यकारी (Executive)",
      summary: "9 C-Suite उप-मॉड्यूल: Cockpit, Expansion Pipeline, Budget Variance, Revenue, Compliance & ESG, Treasury, Escrow, Alerts और CapEx Analytics।",
      prerequisites: ["'EXECUTIVE_MODULE' अनुमति"],
      steps: [
        "पोर्टफोलियो KPI देखने के लिए /executive खोलें या साइडबार से कोई भी उप-मॉड्यूल चुनें।",
        "पाइपलाइन प्रोजेक्ट, लागत केंद्र, राजस्व चालान, लाइसेंस या एस्क्रो खाते जोड़ने के लिए '+ Add' मॉडल का उपयोग करें।",
        "/executive/alerts में महत्वपूर्ण अलर्ट प्रसारित या हल ('Resolve') करें।"
      ],
      tips: ["CapEx विचरण और ESG अनुपालन समय-सीमाओं की साप्ताहिक समीक्षा करें।"]
    },
    te: {
      category: "ఎగ్జిక్యూటివ్",
      summary: "9 C-Suite సబ్-మాడ్యూల్స్: Cockpit, Expansion Pipeline, Budget Variance, Revenue, Compliance & ESG, Treasury, Escrow, Alerts మరియు CapEx Analytics.",
      prerequisites: ["'EXECUTIVE_MODULE' అనుమతి"],
      steps: [
        "పోర్ట్‌ఫోలియో KPIల కోసం /executive తెరవండి లేదా సైడ్‌బార్ నుండి ఏదైనా సబ్-మాడ్యూల్ ఎంచుకోండి.",
        "పైప్‌లైన్ ప్రాజెక్టులు, కాస్ట్ సెంటర్లు, రెవెన్యూ ఇన్‌వాయిస్‌లు, లైసెన్సులు లేదా ఎస్క్రో ఖాతాలను జోడించడానికి '+ Add' మోడల్స్ ఉపయోగించండి.",
        "/executive/alerts లో కీలక అలర్ట్‌లను ప్రసారం చేయండి లేదా 'Resolve' చేయండి."
      ],
      tips: ["ప్రతి వారం CapEx వ్యత్యాసం మరియు ESG గడువులను ట్రాక్ చేయండి."]
    }
  },
  "inventory": {
    hi: {
      category: "इन्वेंटरी",
      summary: "Agri-Feedstock, Civil BOM, Fasteners, Piping (P&ID), Equipment Warranties, Expiry Alerts और Weighbridge का प्रबंधन।",
      prerequisites: ["Plant Master सेटअप और 'INVENTORY_MANAGEMENT' अनुमति"],
      steps: [
        "स्टॉक अवलोकन के लिए /inventory/dashboard खोलें या श्रेणी ('agri-stock', 'civil-bom', 'fasteners', 'piping') चुनें।",
        "बैच नंबर, रीऑर्डर सीमा, यूनिट लागत और एक्सपायरी तिथि के साथ SKU जोड़ने के लिए '+ Add' पर क्लिक करें।",
        "स्टॉक अपडेट के लिए 'Adjust Stock (+/-)' का उपयोग करें और /inventory/alerts पर <30d/<60d एक्सपायरी देखें।",
        "/inventory/weightbridge में ट्रक Gross/Tare वजन दर्ज करें और CSV निर्यात करें।"
      ],
      tips: ["रीऑर्डर सीमा अपडेट रखें ताकि स्टॉक समाप्त होने से पहले अलर्ट मिल सके।"]
    },
    te: {
      category: "ఇన్వెంటరీ",
      summary: "Agri-Feedstock, Civil BOM, Fasteners, Piping (P&ID), Equipment Warranties, Expiry Alerts మరియు Weighbridge నిర్వహణ.",
      prerequisites: ["Plant Master సెటప్ మరియు 'INVENTORY_MANAGEMENT' అనుమతి"],
      steps: [
        "స్టాక్ అవలోకనం కోసం /inventory/dashboard తెరవండి లేదా వర్గాన్ని ('agri-stock', 'civil-bom', 'fasteners', 'piping') ఎంచుకోండి.",
        "బ్యాచ్ నంబర్, రీఆర్డర్ పరిమితి, యూనిట్ ధర మరియు గడువు తేదీతో SKUలను నమోదు చేయడానికి '+ Add' క్లిక్ చేయండి.",
        "స్టాక్ అప్‌డేట్ కోసం 'Adjust Stock (+/-)' ఉపయోగించండి మరియు /inventory/alerts లో <30d/<60d గడువులను చూడండి.",
        "/inventory/weightbridge లో ట్రక్ Gross/Tare బరువులు నమోదు చేసి CSV ఎగుమతి చేయండి."
      ],
      tips: ["స్టాక్ అయిపోకముందే అలర్ట్ రావడానికి రీఆర్డర్ పరిమితులను అప్‌డేట్‌గా ఉంచండి."]
    }
  },
  "vendor-management": {
    hi: {
      category: "सप्लाई चेन",
      summary: "आपूर्तिकर्ताओं को जोड़ने, वर्गीकृत करने और ऑडिट करने के लिए मल्टी-टियर वेंडर निर्देशिका।",
      prerequisites: ["'VENDOR_MANAGEMENT' या 'INVENTORY'/'PROCUREMENT' अनुमति"],
      steps: [
        "टियर या श्रेणी के अनुसार मौजूदा आपूर्तिकर्ताओं को खोजें/फ़िल्टर करें।",
        "GST, संपर्क, बैंक और सामग्री विवरण जोड़ने के लिए '+ Onboard Vendor' पर क्लिक करें और सेव करें।"
      ],
      tips: ["स्वीकृत वेंडर स्वचालित रूप से Procurement Purchase Orders में चयन के लिए उपलब्ध हो जाते हैं।"]
    },
    te: {
      category: "సప్లై చైన్",
      summary: "సప్లయర్లను ఆన్‌బోర్డ్ చేయడానికి, వర్గీకరించడానికి మరియు ఆడిట్ చేయడానికి మల్టీ-టైర్ వెండర్ డైరెక్టరీ.",
      prerequisites: ["'VENDOR_MANAGEMENT' లేదా 'INVENTORY'/'PROCUREMENT' అనుమతి"],
      steps: [
        "టైర్ లేదా వర్గం ఆధారంగా ఉన్న సప్లయర్లను శోధించండి/ఫిల్టర్ చేయండి.",
        "సప్లయర్ GST, సంప్రదింపు, బ్యాంక్ మరియు మెటీరియల్ వివరాలను జోడించడానికి '+ Onboard Vendor' క్లిక్ చేసి సేవ్ చేయండి."
      ],
      tips: ["ఆమోదించబడిన వెండర్లు Procurement Purchase Orders లో ఆటోమేటిక్‌గా ఎంపికకు అందుబాటులో ఉంటారు."]
    }
  },
  "procurement": {
    hi: {
      category: "सप्लाई चेन",
      summary: "एंड-टू-एंड खरीद: Requisitions (PR) -> Purchase Orders (PO) -> Vendors -> Inward Deliveries (GRN)।",
      prerequisites: ["Plant और Vendor सेटअप"],
      steps: [
        "/procurement/requisitions में Purchase Requisition (PR) बनाएं।",
        "/procurement/pos में स्वीकृत आपूर्तिकर्ता से जुड़ा Purchase Order (PO) जनरेट करें।",
        "/procurement/deliveries (GRN) में PO के विरुद्ध भौतिक प्राप्ति दर्ज करें।"
      ],
      tips: ["हमेशा GRN मात्रा का मिलान Weighbridge स्लिप से करें।"]
    },
    te: {
      category: "సప్లై చైన్",
      summary: "ఎండ్-టు-ఎండ్ కొనుగోలు: Requisitions (PR) -> Purchase Orders (PO) -> Vendors -> Inward Deliveries (GRN).",
      prerequisites: ["Plant మరియు Vendor సెటప్"],
      steps: [
        "/procurement/requisitions లో Purchase Requisition (PR) ను సృష్టించండి.",
        "/procurement/pos లో ఆమోదించబడిన సప్లయర్‌తో లింక్ చేసిన Purchase Order (PO) ను జనరేట్ చేయండి.",
        "/procurement/deliveries (GRN) లో PO కు వ్యతిరేకంగా భౌతిక స్వీకరణను నమోదు చేయండి."
      ],
      tips: ["ఎల్లప్పుడూ GRN పరిమాణాన్ని Weighbridge స్లిప్‌తో సరిపోల్చండి."]
    }
  },
  "asset-maintenance": {
    hi: {
      category: "सप्लाई चेन",
      summary: "प्लांट मशीनरी पंजीकृत करें, निवारक रखरखाव (PM) शेड्यूल करें, ब्रेकडाउन दर्ज करें और सर्विसिंग लागत ट्रैक करें।",
      prerequisites: ["Plant Master सेटअप"],
      steps: [
        "/asset-maintenance/assets में मशीनरी पंजीकृत करें।",
        "/asset-maintenance/schedules में नियमित Preventive Maintenance शेड्यूल बनाएं।",
        "/asset-maintenance/incidents में ब्रेकडाउन दर्ज करें और /asset-maintenance/costs में मरम्मत लागत रिकॉर्ड करें।"
      ],
      tips: ["Piping व Fasteners इन्वेंटरी में स्पेयर पार्ट्स की योजना के लिए ब्रेकडाउन आवृत्ति ट्रैक करें।"]
    },
    te: {
      category: "సప్లై చైన్",
      summary: "ప్లాంట్ మెషినరీని నమోదు చేయండి, నివారణ నిర్వహణ (PM) షెడ్యూల్ చేయండి, బ్రేక్‌డౌన్లు మరియు సర్వీసింగ్ ఖర్చులను ట్రాక్ చేయండి.",
      prerequisites: ["Plant Master సెటప్"],
      steps: [
        "/asset-maintenance/assets లో మెషినరీని నమోదు చేయండి.",
        "/asset-maintenance/schedules లో పునరావృత Preventive Maintenance షెడ్యూళ్లను సృష్టించండి.",
        "/asset-maintenance/incidents లో బ్రేక్‌డౌన్లను మరియు /asset-maintenance/costs లో మరమ్మతు ఖర్చులను నమోదు చేయండి."
      ],
      tips: ["Piping & Fasteners ఇన్వెంటరీలో స్పేర్ పార్ట్స్ ప్లాన్ చేయడానికి బ్రేక్‌డౌన్ ఫ్రీక్వెన్సీని ట్రాక్ చేయండి."]
    }
  },
  "dispatch-logistics": {
    hi: {
      category: "सप्लाई चेन",
      summary: "ट्रिप शीट, ड्राइवर, वेब्रिज स्लिप, रूट और कोल्ड-चेन तापमान लॉग प्रबंधित करें।",
      prerequisites: ["Fleet/Drivers सेटअप"],
      steps: [
        "/dispatch-logistics/drivers में ड्राइवर और /dispatch-logistics/routes में रूट पंजीकृत करें।",
        "/dispatch-logistics/trips में ट्रिप शीट बनाएं और वेब्रिज स्लिप दर्ज करें।",
        "/dispatch-logistics/temperature में ट्रांज़िट तापमान रीडिंग लॉग करें।"
      ],
      tips: ["Dispatch Dashboard पर कोल्ड-चेन तापमान विचलन की समीक्षा करें।"]
    },
    te: {
      category: "సప్లై చైన్",
      summary: "ట్రిప్ షీట్లు, డ్రైవర్లు, వేబ్రిడ్జ్ స్లిప్పులు, రూట్లు మరియు కోల్డ్-చైన్ ఉష్ణోగ్రత లాగ్‌లను నిర్వహించండి.",
      prerequisites: ["Fleet/Drivers సెటప్"],
      steps: [
        "/dispatch-logistics/drivers లో డ్రైవర్లను మరియు /dispatch-logistics/routes లో రూట్లను నమోదు చేయండి.",
        "/dispatch-logistics/trips లో ట్రిప్ షీట్లను జనరేట్ చేసి వేబ్రిడ్జ్ స్లిప్పులను నమోదు చేయండి.",
        "/dispatch-logistics/temperature లో ట్రాన్సిట్ ఉష్ణోగ్రత రీడింగులను లాగ్ చేయండి."
      ],
      tips: ["Dispatch Dashboard పై కోల్డ్-చైన్ ఉష్ణోగ్రత వ్యత్యాసాలను సమీక్షించండి."]
    }
  },
  "harvesting": {
    hi: {
      category: "फ़ील्ड संचालन",
      summary: "हार्वेस्ट साइकिल/बैच, अनुबंधित प्लांटेशन पार्सल, हार्वेस्टिंग फ्लीट और साइलेज बंकर प्रबंधित करें।",
      prerequisites: ["Agri-Land / Plant सेटअप"],
      steps: [
        "/harvesting/plantation-parcels में अनुबंधित भूमि ब्लॉक जोड़ें।",
        "/harvesting/machinery-fleet में हार्वेस्टर/ट्रैक्टर और /harvesting/silage-bunkers में भंडारण बंकर पंजीकृत करें।",
        "/harvesting/harvest-cycles में कटाई शेड्यूल करें और CSV रिपोर्ट निर्यात करें।"
      ],
      tips: ["बंकर भंडारण से पहले हार्वेस्ट बैच की नमी % (moisture %) की निगरानी करें।"]
    },
    te: {
      category: "ఫీల్డ్ ఆపరేషన్స్",
      summary: "హార్వెస్ట్ సైకిల్స్/బ్యాచ్‌లు, కాంట్రాక్ట్ ప్లాంటేషన్ పార్సెల్స్, హార్వెస్టింగ్ ఫ్లీట్ మరియు సైలేజ్ బంకర్లను నిర్వహించండి.",
      prerequisites: ["Agri-Land / Plant సెటప్"],
      steps: [
        "/harvesting/plantation-parcels లో కాంట్రాక్ట్ భూమి బ్లాక్‌లను జోడించండి.",
        "/harvesting/machinery-fleet లో హార్వెస్టర్లు/ట్రాక్టర్లను మరియు /harvesting/silage-bunkers లో స్టోరేజ్ బంకర్లను నమోదు చేయండి.",
        "/harvesting/harvest-cycles లో హార్వెస్ట్ కట్‌లను షెడ్యూల్ చేసి CSV నివేదికలను ఎగుమతి చేయండి."
      ],
      tips: ["బంకర్ నిల్వకు ముందు హార్వెస్ట్ బ్యాచ్‌ల తేమ % (moisture %) ను పర్యవేక్షించండి."]
    }
  },
  "visitor-management": {
    hi: {
      category: "सुरक्षा",
      summary: "19 उप-मॉड्यूल: Visitor Registration, Visit Requests, Approvals, Gate Check-In/Out, Vehicles, Material In/Out, Safety Clearance, Zone Access और Blacklist।",
      prerequisites: ["'VISITOR_MANAGEMENT' अनुमति"],
      steps: [
        "पूर्व-यात्रा: /visitor-management/request में सबमिट करें -> /visitor-management/approvals में स्वीकृत करें।",
        "वॉक-इन: गेट पास जारी करने के लिए /visitor-management/registration में पंजीकरण करें।",
        "गेट पर चेक-इन (/gate-checkin), PPE सत्यापन (/safety-clearance), लाइव ट्रैकिंग (/live-tracking) और चेक-आउट (/gate-checkout) करें।",
        "वाहन (/security-vehicles) और सामग्री आवक/जावक (/material-inward, /material-outward) दर्ज करें।"
      ],
      tips: ["/visitor-management/configuration में अधिकतम पास घंटे, ओवरड्यू अलर्ट और ब्लैकलिस्ट नियम सेट करें।"]
    },
    te: {
      category: "భద్రత",
      summary: "19 సబ్-మాడ్యూల్స్: Visitor Registration, Visit Requests, Approvals, Gate Check-In/Out, Vehicles, Material In/Out, Safety Clearance, Zone Access మరియు Blacklist.",
      prerequisites: ["'VISITOR_MANAGEMENT' అనుమతి"],
      steps: [
        "ముందస్తు విజిట్లు: /visitor-management/request లో సమర్పించండి -> /visitor-management/approvals లో ఆమోదించండి.",
        "వాక్-ఇన్: గేట్ పాస్ జారీ చేయడానికి /visitor-management/registration లో నమోదు చేయండి.",
        "గేట్ వద్ద చెక్-ఇన్ (/gate-checkin), PPE తనిఖీ (/safety-clearance), లైవ్ ట్రాకింగ్ (/live-tracking) మరియు చెక్-అవుట్ (/gate-checkout) చేయండి.",
        "వాహనాలు (/security-vehicles) మరియు మెటీరియల్ ఇన్‌వర్డ్/అవుట్‌వర్డ్ (/material-inward, /material-outward) నమోదు చేయండి."
      ],
      tips: ["/visitor-management/configuration లో గరిష్ట పాస్ గంటలు, ఓవర్‌డ్యూ అలర్ట్స్ మరియు బ్లాక్‌లిస్ట్ నియమాలను కాన్ఫిగర్ చేయండి."]
    }
  },
  "dpr": {
    hi: {
      category: "फ़ील्ड रिपोर्टिंग",
      summary: "दैनिक साइट प्रगति (BOQ गतिविधियाँ, मैनपावर, मशीनरी, सामग्री, HSE बाधाएं, कल की योजना) दर्ज करें और PM स्वीकृति के लिए भेजें।",
      prerequisites: ["Plant / Project सेटअप"],
      steps: [
        "/dpr खोलें और 'Create DPR' (या '+ Create Today's DPR') पर क्लिक करें।",
        "Section A (Date, Project/Plant, Shift, Reporting Site Engineer, Contractor, Weather) भरें।",
        "BOQ Activity पंक्तियाँ (Total Scope, Today Qty), Manpower, Machinery, Materials और HSE नोट्स जोड़ें।",
        "बाद में जारी रखने के लिए 'Save Draft' या समीक्षा के लिए 'Submit for PM Approval' पर क्लिक करें।",
        "PM रजिस्टर से Approve, Return या Reject कर सकते हैं; कभी भी 'Export CSV' से निर्यात करें।"
      ],
      tips: ["4-चरणीय वर्कफ़्लो गाइड के लिए /dpr पर 'How DPR Works' पर क्लिक करें।"]
    },
    te: {
      category: "ఫీల్డ్ రిపోర్టింగ్",
      summary: "రోజువారీ సైట్ పనితీరు (BOQ కార్యకలాపాలు, మ్యాన్‌పవర్, మెషినరీ, మెటీరియల్స్, HSE అంశాలు, రేపటి ప్రణాళిక) నమోదు చేసి PM ఆమోదం కోసం పంపండి.",
      prerequisites: ["Plant / Project సెటప్"],
      steps: [
        "/dpr తెరిచి 'Create DPR' (లేదా '+ Create Today's DPR') పై క్లిక్ చేయండి.",
        "Section A (Date, Project/Plant, Shift, Reporting Site Engineer, Contractor, Weather) పూరించండి.",
        "BOQ Activity వరుసలు (Total Scope, Today Qty), Manpower, Machinery, Materials మరియు HSE గమనికలను జోడించండి.",
        "తర్వాత కొనసాగించడానికి 'Save Draft' లేదా సమీక్ష కోసం 'Submit for PM Approval' పై క్లిక్ చేయండి.",
        "PM రిజిస్టర్ నుండి Approve, Return లేదా Reject చేయవచ్చు; ఎప్పుడైనా 'Export CSV' ద్వారా ఎగుమతి చేయవచ్చు."
      ],
      tips: ["4-దశల వర్క్‌ఫ్లో గైడ్ కోసం /dpr లో 'How DPR Works' పై క్లిక్ చేయండి."]
    }
  }
};
