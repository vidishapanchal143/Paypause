import { useEffect, useState } from "react";
import { Copy, Download, Moon, Pause, Sun } from "lucide-react";
import { motion } from "motion/react";

type Language = "en" | "hi";
type Page = "check" | "how" | "eval" | "limits" | "lost";
type ChainItem = { status: "WARNING SIGNS" | "USER-CHECK NEEDED" | "UNKNOWN" | "MISMATCH"; findings: string[] };
type Result = {
  language: string;
  entities: { value: string; type: string; start: number; end: number }[];
  findings: { id: string; severity: string; chain_link: string; title: string; explanation_en: string; explanation_hi: string; what_to_check: string }[];
  chain: Record<string, ChainItem>;
  overall_level: string;
  disclaimers: string[];
  official_checks: { title: string; url: string }[];
  ml_signal: string;
};
type RuleInfo = { id: string; title: string; severity: string; chain_link: string; status: string };
type EvalMetric = {
  precision: number;
  recall: number;
  f1: number;
  false_positive_rate: number;
  confusion_matrix: {
    true_negative: number;
    false_positive: number;
    false_negative: number;
    true_positive: number;
  };
};
type EvalReport = {
  status?: string;
  warning?: string;
  dataset_sizes?: { synthetic: number; handwritten: number };
  metrics?: Record<string, Record<string, EvalMetric>>;
  per_language?: Record<string, Record<string, Record<string, EvalMetric>>>;
  per_scam_type?: Record<string, Record<string, Record<string, EvalMetric>>>;
  entity_extraction?: Record<string, {
    precision: number;
    recall: number;
    true_positive: number;
    false_positive: number;
    false_negative: number;
  }>;
  hybrid_vs_rules?: Record<string, { result: string; hybrid_f1_delta_vs_rules: number }>;
};

const translations: Record<Language, Record<string, string>> = {
  en: {
    navCheck: "Check", navHow: "How it works", navEval: "Evaluation", navLimits: "Limits and Privacy", navLost: "If you lost money",
    language: "Language", home: "PayPause home", switchLight: "Switch to light mode", switchDark: "Switch to dark mode",
    checkEyebrow: "Pause before you pay", checkTitle: "Check the offer, not the promise.",
    checkIntro: "A private, rule-based screening aid for investment messages. It does not verify identities or block payments.",
    details: "Offer details", sample: "Load sample", sampleNone: "Choose an example",
    messageLabel: "Investment message *", messagePlaceholder: "Paste the message, chat, or post...",
    linkLabel: "Link or domain", recipientLabel: "Payment recipient name", paymentLabel: "UPI ID / account / IFSC",
    claimedLabel: "Who do they say they are?", checkButton: "Check the offer", checking: "Checking...",
    clear: "Clear all", loadFailure: "Analysis could not be completed. Please try again.",
    chain: "The four-link chain", findings: "Findings", noFindings: "No rule findings. This is not a safety verdict.",
    noCheck: "I checked this", checkedHeading: "Items you marked as checked", whatToCheck: "What to check:",
    useOfficial: "Use official checks before acting.", disclaimer: "A missing warning sign does not establish the offer's status.",
    copy: "Copy summary", copied: "Summary copied.", copyFailed: "Could not copy the summary.",
    markdown: "Markdown", json: "JSON", print: "Print", checkedEmpty: "No items have been marked as checked.",
    howEyebrow: "How it works", howTitle: "Four links, one pause.",
    howIntro: "Review the message, the identity being claimed, the platform, and the payment recipient. The rules identify patterns for a human to check; they do not confirm a person's identity or an offer.",
    messageStep: "Message", messageStepBody: "Look for pressure, extraordinary return promises, secrecy, and credential requests.",
    identityStep: "Claimed identity", identityStepBody: "Treat registration numbers and professional titles as claims. Check them independently with an official source.",
    platformStep: "Platform", platformStepBody: "Review links, domains, external apps, and remote-access requests before opening or installing anything.",
    paymentStep: "Payment recipient", paymentStepBody: "Check the recipient and payment route. A name mismatch is a reason to pause, not proof by itself.",
    ruleCatalogue: "Implemented rule catalogue", ruleStatus: "Rule status", ruleSeverity: "Severity", ruleChain: "Chain link",
    rulesUnavailable: "Rule catalogue could not be loaded.", ruleAvailable: "Available",
    evalEyebrow: "Evaluation", evalTitle: "Measured, not marketed.",
    evalWarning: "Measured on synthetic/hand-written data, not real-world performance",
    evalLoading: "Loading evaluation report...", evalEmpty: "No evaluation report is available yet. Run the evaluation script to create one.",
    evalError: "Evaluation report could not be loaded.", datasetSize: "Dataset sizes",
    syntheticRecords: "synthetic records", handwrittenRecords: "hand-written records",
    metricSystem: "System", precision: "Precision", recall: "Recall", f1: "F1", fpr: "False-positive rate",
    confusion: "TN / FP / FN / TP", hybridVsRules: "Hybrid compared with rules-only", languageBreakdown: "By language",
    scamBreakdown: "By message category", entityMetrics: "Entity extraction", entityType: "Entity type", entityCounts: "TP / FP / FN",
    limitsEyebrow: "Limits and privacy", limitsTitle: "Know what this tool cannot do.",
    limitRole: "PayPause is a screening aid, not investment advice. It does not verify registration, confirm an offer, block a transfer, recover funds, or replace a bank, regulator, lawyer, or qualified adviser.",
    limitScores: "A rule match is a text pattern, not a finding of fraud. A low score or no match does not establish that an offer, person, link, or payment recipient is trustworthy. New wording and evasion can be missed; ordinary messages can also match a rule.",
    limitModel: "The optional text model is trained and evaluated only with synthetic and hand-written examples. Its measured results do not describe performance on real-world messages. Do not use the tool as an automated decision-maker.",
    privacyTitle: "Privacy by design",
    privacyBody: "The message is sent to the local PayPause API only to perform the requested analysis. The API does not include message bodies in application logs and does not persist analyzed messages. The browser does not send message content to analytics or third-party services. Exporting a report is an explicit action and saves a copy on your device.",
    privacyAdvice: "Avoid pasting passwords, full account numbers, or information you do not need to analyze. Close the page to clear the current form and result from this browser session.",
    lostEyebrow: "If you lost money", lostTitle: "Act quickly and keep records.",
    lostIntro: "Contact your bank or payment provider as soon as possible. Use contact details from its official app or website, not from the message you are investigating.",
    lostStep1: "Call your bank or payment provider using its official number. Ask it to report the transaction, secure the account, and explain dispute or recall options.",
    lostStep2: "In India, call the national cyber-fraud helpline at 1930 promptly and follow the instructions to submit a report at the official cybercrime portal.",
    lostStep3: "Save transaction references, dates, recipient details, and relevant messages. Do not edit the evidence; share it only with your bank or the relevant authorities.",
    lostStep4: "Change exposed credentials from a device you control, revoke unknown sessions, and contact your mobile provider if your SIM or phone account may be affected.",
    lostCaution: "Do not pay anyone who promises to recover the money for an upfront fee. PayPause cannot report a transaction or recover funds for you.",
    cyberPortal: "National Cyber Crime Reporting Portal", footerAid: "PayPause is a screening aid, not investment advice.",
    footerPrivacy: "Messages are not stored by the API.", resultLanguage: "Detected language",
    titleR01: "Guaranteed or risk-free return language", titleR02: "Unrealistic return claim", titleR03: "Urgency or pressure",
    titleR04: "Invitation to a closed group or premium channel", titleR05: "Claimed adviser or broker status",
    titleR06: "SEBI number needs format and official checks", titleR07: "Tip, insider, or profit-claim language",
    titleR08: "Payment to an individual or third-party route", titleR09: "Extra or unlock fees",
    titleR10: "External app/APK or remote-access request", titleR11: "Possible lookalike official domain",
    titleR12: "Shortened, IP-like, or suspicious link", titleR13: "Possible brand impersonation",
    titleR14: "Sensitive credential or screen-sharing request", titleR15: "Secretiveness or recruitment pressure",
    titleR16: "Blocked-withdrawal pattern", titleR17: "Claimed identity and recipient mismatch", titleR18: "Mixed-script or homoglyph trickery",
    chainMessage: "MESSAGE", chainIdentity: "CLAIMED IDENTITY", chainPlatform: "PLATFORM", chainPayment: "PAYMENT RECIPIENT",
    statusWarning: "WARNING SIGNS", statusCheck: "USER-CHECK NEEDED", statusUnknown: "UNKNOWN", statusMismatch: "MISMATCH",
    severityCritical: "critical", severityWarning: "warning", severityInfo: "info",
    sample0: "Benign bank alert", sample1: "Guaranteed-return pitch", sample2: "Hindi urgency pitch",
    sample3: "Benign SIP explanation", sample4: "Hard negative: risk disclosure", sample5: "Hinglish payment request",
    sample6: "Remote-access request", sample7: "Benign Hindi bank notice",
    entityCheck: "Confirm the details independently using an official source.",
  },
  hi: {
    navCheck: "जाँचें", navHow: "यह कैसे काम करता है", navEval: "मूल्यांकन", navLimits: "सीमाएँ और गोपनीयता", navLost: "पैसे खो गए हों तो",
    language: "भाषा", home: "PayPause होम", switchLight: "हल्की थीम चुनें", switchDark: "गहरी थीम चुनें",
    checkEyebrow: "भुगतान से पहले रुकें", checkTitle: "वादे नहीं, प्रस्ताव की जाँच करें।",
    checkIntro: "निवेश संदेशों की जाँच के लिए निजी, नियम-आधारित सहायता। यह पहचान की पुष्टि या भुगतान को रोकती नहीं है।",
    details: "प्रस्ताव का विवरण", sample: "उदाहरण लोड करें", sampleNone: "उदाहरण चुनें",
    messageLabel: "निवेश संदेश *", messagePlaceholder: "संदेश, चैट या पोस्ट यहाँ पेस्ट करें...",
    linkLabel: "लिंक या डोमेन", recipientLabel: "भुगतान पाने वाले का नाम", paymentLabel: "UPI ID / खाता / IFSC",
    claimedLabel: "वे अपनी पहचान क्या बताते हैं?", checkButton: "प्रस्ताव जाँचें", checking: "जाँच जारी है...",
    clear: "सब साफ़ करें", loadFailure: "जाँच पूरी नहीं हो सकी। कृपया फिर कोशिश करें।",
    chain: "चार कड़ियों की जाँच", findings: "नियम संकेत", noFindings: "कोई नियम संकेत नहीं मिला। यह सुरक्षा का निर्णय नहीं है।",
    noCheck: "मैंने जाँचा", checkedHeading: "आपके द्वारा जाँचे गए संकेत", whatToCheck: "क्या जाँचें:",
    useOfficial: "कदम उठाने से पहले आधिकारिक स्रोतों पर जाँचें।", disclaimer: "संकेत न मिलना प्रस्ताव की स्थिति की पुष्टि नहीं करता।",
    copy: "सारांश कॉपी करें", copied: "सारांश कॉपी हो गया।", copyFailed: "सारांश कॉपी नहीं हो सका।",
    markdown: "Markdown", json: "JSON", print: "प्रिंट", checkedEmpty: "अभी किसी संकेत को जाँचा हुआ नहीं चिह्नित किया गया है।",
    howEyebrow: "यह कैसे काम करता है", howTitle: "चार कड़ियाँ, एक विराम।",
    howIntro: "संदेश, बताई गई पहचान, प्लेटफ़ॉर्म और भुगतान पाने वाले की जाँच करें। नियम ऐसे पैटर्न दिखाते हैं जिन्हें व्यक्ति को जाँचना चाहिए; वे किसी व्यक्ति की पहचान या प्रस्ताव की पुष्टि नहीं करते।",
    messageStep: "संदेश", messageStepBody: "दबाव, असाधारण लाभ के वादे, गोपनीयता और पासवर्ड/कोड माँगने के संकेत देखें।",
    identityStep: "बताई गई पहचान", identityStepBody: "पंजीकरण संख्या और पेशेवर उपाधि को दावा मानें। आधिकारिक स्रोत से स्वतंत्र रूप से जाँचें।",
    platformStep: "प्लेटफ़ॉर्म", platformStepBody: "लिंक, डोमेन, बाहरी ऐप और रिमोट एक्सेस की माँग की जाँच करें।",
    paymentStep: "भुगतान पाने वाला", paymentStepBody: "प्राप्तकर्ता और भुगतान के रास्ते की जाँच करें। नाम का अंतर रुककर जाँचने का कारण है, अपने आप में प्रमाण नहीं।",
    ruleCatalogue: "लागू नियमों की सूची", ruleStatus: "नियम स्थिति", ruleSeverity: "गंभीरता", ruleChain: "जाँच की कड़ी",
    rulesUnavailable: "नियमों की सूची लोड नहीं हो सकी।", ruleAvailable: "उपलब्ध",
    evalEyebrow: "मूल्यांकन", evalTitle: "मापा गया, प्रचार नहीं।",
    evalWarning: "सिंथेटिक/हस्तलिखित डेटा पर मापा गया, वास्तविक दुनिया के प्रदर्शन पर नहीं",
    evalLoading: "मूल्यांकन रिपोर्ट लोड हो रही है...", evalEmpty: "अभी मूल्यांकन रिपोर्ट उपलब्ध नहीं है। इसे बनाने के लिए मूल्यांकन स्क्रिप्ट चलाएँ।",
    evalError: "मूल्यांकन रिपोर्ट लोड नहीं हो सकी।", datasetSize: "डेटासेट का आकार",
    syntheticRecords: "सिंथेटिक रिकॉर्ड", handwrittenRecords: "हस्तलिखित रिकॉर्ड",
    metricSystem: "प्रणाली", precision: "प्रिसीजन", recall: "रिकॉल", f1: "F1", fpr: "गलत-पॉज़िटिव दर",
    confusion: "TN / FP / FN / TP", hybridVsRules: "हाइब्रिड और केवल नियमों की तुलना", languageBreakdown: "भाषा के अनुसार",
    scamBreakdown: "संदेश श्रेणी के अनुसार", entityMetrics: "एंटिटी निष्कर्षण", entityType: "एंटिटी प्रकार", entityCounts: "TP / FP / FN",
    limitsEyebrow: "सीमाएँ और गोपनीयता", limitsTitle: "जानें कि यह टूल क्या नहीं कर सकता।",
    limitRole: "PayPause जाँच में सहायता है, निवेश सलाह नहीं। यह पंजीकरण या प्रस्ताव की पुष्टि, भुगतान रोकने, पैसे वापस दिलाने या बैंक, नियामक, वकील अथवा योग्य सलाहकार की जगह लेने का काम नहीं करता।",
    limitScores: "नियम का मिलान केवल पाठ का पैटर्न है, धोखाधड़ी का निष्कर्ष नहीं। कम स्कोर या संकेत न मिलना प्रस्ताव, व्यक्ति, लिंक या भुगतान पाने वाले की विश्वसनीयता साबित नहीं करता। नए शब्द या बचाव के तरीके छूट सकते हैं; सामान्य संदेश भी नियम से मेल खा सकते हैं।",
    limitModel: "वैकल्पिक टेक्स्ट मॉडल केवल सिंथेटिक और हस्तलिखित उदाहरणों पर प्रशिक्षित और मूल्यांकित है। इसके मापे गए परिणाम वास्तविक संदेशों के प्रदर्शन को नहीं दर्शाते। इसे स्वचालित निर्णय के लिए न इस्तेमाल करें।",
    privacyTitle: "गोपनीयता का ध्यान", privacyBody: "संदेश केवल अनुरोधित जाँच के लिए स्थानीय PayPause API को भेजा जाता है। API संदेश का पाठ एप्लिकेशन लॉग में नहीं लिखती और विश्लेषित संदेश सहेजती नहीं है। ब्राउज़र संदेश को एनालिटिक्स या तीसरी-पक्ष सेवा को नहीं भेजता। रिपोर्ट निर्यात करने पर उसकी प्रति आपके डिवाइस पर सहेजी जाती है।",
    privacyAdvice: "पासवर्ड, पूरा खाता नंबर या विश्लेषण के लिए अनावश्यक जानकारी पेस्ट न करें। फ़ॉर्म और परिणाम हटाने के लिए पेज बंद करें।",
    lostEyebrow: "पैसे खो गए हों तो", lostTitle: "जल्दी कदम उठाएँ और रिकॉर्ड रखें।",
    lostIntro: "जितनी जल्दी हो सके अपने बैंक या भुगतान प्रदाता से संपर्क करें। जाँच रहे संदेश से नहीं, उसकी आधिकारिक ऐप या वेबसाइट से संपर्क विवरण लें।",
    lostStep1: "अपने बैंक या भुगतान प्रदाता को उसके आधिकारिक नंबर पर कॉल करें। लेन-देन की रिपोर्ट करें, खाता सुरक्षित करें और विवाद/वापसी के विकल्प पूछें।",
    lostStep2: "भारत में संदिग्ध वित्तीय धोखाधड़ी के लिए तुरंत राष्ट्रीय साइबर-धोखाधड़ी हेल्पलाइन 1930 पर कॉल करें और आधिकारिक पोर्टल पर रिपोर्ट दर्ज करें।",
    lostStep3: "लेन-देन संदर्भ, तारीख, प्राप्तकर्ता विवरण और संबंधित संदेश सहेजें। सबूत में बदलाव न करें; इसे केवल बैंक या संबंधित अधिकारियों से साझा करें।",
    lostStep4: "किसी विश्वसनीय डिवाइस से उजागर पासवर्ड बदलें, अनजान सत्र बंद करें और SIM या फ़ोन खाते पर असर की आशंका हो तो मोबाइल प्रदाता से संपर्क करें।",
    lostCaution: "पैसे वापस दिलाने के वादे पर अग्रिम शुल्क माँगने वाले को भुगतान न करें। PayPause लेन-देन की रिपोर्ट या धन-वापसी नहीं कर सकता।",
    cyberPortal: "राष्ट्रीय साइबर अपराध रिपोर्टिंग पोर्टल", footerAid: "PayPause जाँच में सहायता है, निवेश सलाह नहीं।",
    footerPrivacy: "API संदेश सहेजती नहीं है।", resultLanguage: "पहचानी गई भाषा",
    titleR01: "गारंटीकृत या जोखिम-मुक्त लाभ का दावा", titleR02: "अवास्तविक रिटर्न का दावा", titleR03: "जल्दी करने का दबाव",
    titleR04: "बंद समूह या प्रीमियम चैनल का निमंत्रण", titleR05: "सलाहकार या ब्रोकर होने का दावा",
    titleR06: "SEBI संख्या का प्रारूप और आधिकारिक जाँच आवश्यक", titleR07: "टिप, अंदरूनी जानकारी या लाभ का दावा",
    titleR08: "व्यक्ति या तीसरे पक्ष को भुगतान", titleR09: "अतिरिक्त या अनलॉक शुल्क",
    titleR10: "बाहरी ऐप/APK या रिमोट एक्सेस की माँग", titleR11: "आधिकारिक डोमेन जैसा दिखने वाला डोमेन",
    titleR12: "छोटा, IP-जैसा या संदिग्ध लिंक", titleR13: "ब्रांड की संभावित नकल",
    titleR14: "गोपनीय जानकारी या स्क्रीन शेयर करने की माँग", titleR15: "गोपनीयता या लोगों को जोड़ने का दबाव",
    titleR16: "निकासी रोकने का पैटर्न", titleR17: "बताई पहचान और प्राप्तकर्ता के नाम में अंतर", titleR18: "मिले-जुले लिपि अक्षरों की चाल",
    chainMessage: "संदेश", chainIdentity: "बताई गई पहचान", chainPlatform: "प्लेटफ़ॉर्म", chainPayment: "भुगतान पाने वाला",
    statusWarning: "चेतावनी संकेत", statusCheck: "उपयोगकर्ता को जाँच करनी है", statusUnknown: "अज्ञात", statusMismatch: "मेल नहीं",
    severityCritical: "गंभीर", severityWarning: "चेतावनी", severityInfo: "जानकारी",
    sample0: "सामान्य बैंक सूचना", sample1: "गारंटीकृत लाभ का प्रस्ताव", sample2: "हिंदी में जल्दबाज़ी का दबाव",
    sample3: "सामान्य SIP जानकारी", sample4: "कठिन उदाहरण: जोखिम की जानकारी", sample5: "हिंग्लिश भुगतान अनुरोध",
    sample6: "रिमोट एक्सेस का अनुरोध", sample7: "सामान्य हिंदी बैंक सूचना",
    entityCheck: "आधिकारिक स्रोत से स्वतंत्र रूप से विवरण की पुष्टि करें।",
  },
};

const samples = [
  { key: "sample0", message: "Your bank debit alert: Rs. 500 was spent. Review it in your official app. Never share your OTP." },
  { key: "sample1", message: "Guaranteed 100% profit. Double your money in 7 days. Pay Rs. 5000 now to this individual UPI account." },
  { key: "sample2", message: "Pakka munafa aur 10% daily return. Abhi join karo aur payment kijiye." },
  { key: "sample3", message: "A SIP invests a fixed amount regularly. Returns vary with the market and losses are possible." },
  { key: "sample4", message: "This investment can lose value. Read the public information and take time before deciding." },
  { key: "sample5", message: "Bhai, guaranteed profit ke liye abhi UPI par registration fee bhejo." },
  { key: "sample6", message: "Install this APK and share your screen so our adviser can unlock your profit." },
  { key: "sample7", message: "आपके खाते में भुगतान आया है। विवरण देखने के लिए बैंक की आधिकारिक ऐप खोलें।" },
];

const ruleTitlesHi: Record<string, string> = Object.fromEntries(
  Array.from({ length: 18 }, (_, index) => {
    const id = `R${String(index + 1).padStart(2, "0")}`;
    return [id, translations.hi[`title${id}`]];
  }),
);

function MetricsTable({ systems, language }: { systems: Record<string, EvalMetric>; language: Language }) {
  const t = (key: string) => translations[language][key];
  return <div className="table-scroll"><table><thead><tr><th>{t("metricSystem")}</th><th>{t("precision")}</th><th>{t("recall")}</th><th>{t("f1")}</th><th>{t("fpr")}</th><th>{t("confusion")}</th></tr></thead>
    <tbody>{Object.entries(systems).map(([system, metrics]) => <tr key={system}><th>{system.replaceAll("_", " ")}</th><td>{metrics.precision.toFixed(3)}</td><td>{metrics.recall.toFixed(3)}</td><td>{metrics.f1.toFixed(3)}</td><td>{metrics.false_positive_rate.toFixed(3)}</td><td>{metrics.confusion_matrix.true_negative} / {metrics.confusion_matrix.false_positive} / {metrics.confusion_matrix.false_negative} / {metrics.confusion_matrix.true_positive}</td></tr>)}</tbody>
  </table></div>;
}

function displayStatus(status: ChainItem["status"], t: (key: string) => string) {
  const keys: Record<ChainItem["status"], string> = {
    "WARNING SIGNS": "statusWarning",
    "USER-CHECK NEEDED": "statusCheck",
    UNKNOWN: "statusUnknown",
    MISMATCH: "statusMismatch",
  };
  return t(keys[status]);
}

export default function App() {
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [language, setLanguage] = useState<Language>("en");
  const [page, setPage] = useState<Page>("check");
  const [message, setMessage] = useState("");
  const [link, setLink] = useState("");
  const [recipient, setRecipient] = useState("");
  const [payment, setPayment] = useState("");
  const [claimed, setClaimed] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copyStatus, setCopyStatus] = useState("");
  const [checked, setChecked] = useState<string[]>([]);
  const [evalReport, setEvalReport] = useState<EvalReport | null>(null);
  const [rules, setRules] = useState<RuleInfo[] | null>(null);
  const t = (key: string) => translations[language][key] ?? translations.en[key] ?? key;

  useEffect(() => {
    if (page !== "eval") return;
    let active = true;
    fetch("/api/eval-report")
      .then((response) => {
        if (!response.ok) throw new Error("Evaluation report could not be loaded");
        return response.json();
      })
      .then((report: EvalReport) => { if (active) setEvalReport(report); })
      .catch(() => { if (active) setEvalReport({ status: "error" }); });
    return () => { active = false; };
  }, [page]);

  useEffect(() => {
    if (page !== "how") return;
    let active = true;
    fetch("/api/rules")
      .then((response) => {
        if (!response.ok) throw new Error("Rule catalogue could not be loaded");
        return response.json();
      })
      .then((catalogue: { rules: RuleInfo[] }) => { if (active) setRules(catalogue.rules); })
      .catch(() => { if (active) setRules([]); });
    return () => { active = false; };
  }, [page]);

  async function analyze() {
    setLoading(true);
    setError("");
    setResult(null);
    setChecked([]);
    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, link: link || null, recipient_name: recipient || null, payment_details: payment || null, claimed_identity: claimed || null }),
      });
      if (!response.ok) throw new Error(`Analysis failed with status ${response.status}`);
      setResult(await response.json() as Result);
    } catch {
      setError(t("loadFailure"));
    } finally {
      setLoading(false);
    }
  }

  function exportReport(format: "json" | "md") {
    if (!result) return;
    const report = format === "json" ? JSON.stringify(result, null, 2) : `# PayPause Report\n\n**Result:** ${result.overall_level}\n\n${result.disclaimers.join("\n\n")}`;
    const blob = new Blob([report], { type: format === "json" ? "application/json" : "text/markdown" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `paypause-report.${format}`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  async function copySummary() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(`${result.overall_level}\n${result.disclaimers.join("\n")}`);
      setCopyStatus(t("copied"));
    } catch {
      setCopyStatus(t("copyFailed"));
    }
  }

  const chainNames = ["message", "identity", "platform", "payment"];
  const chainLabels = [t("chainMessage"), t("chainIdentity"), t("chainPlatform"), t("chainPayment")];
  const titleKeys: Record<string, string> = Object.fromEntries(
    Array.from({ length: 18 }, (_, index) => {
      const id = `R${String(index + 1).padStart(2, "0")}`;
      return [id, `title${id}`];
    }),
  );
  const checkedFindings = result?.findings.filter((finding) => checked.includes(finding.id)) ?? [];
  const uncheckedFindings = result?.findings.filter((finding) => !checked.includes(finding.id)) ?? [];

  return (
    <div className={theme === "light" ? "app light" : "app"}>
      <header>
        <button className="brand" aria-label={t("home")} onClick={() => setPage("check")}><span className="pause"><Pause size={18} /></span><strong>PayPause</strong></button>
        <nav aria-label="Primary">
          <button onClick={() => setPage("check")} className={page === "check" ? "active" : ""}>{t("navCheck")}</button>
          <button onClick={() => setPage("how")} className={page === "how" ? "active" : ""}>{t("navHow")}</button>
          <button onClick={() => setPage("eval")} className={page === "eval" ? "active" : ""}>{t("navEval")}</button>
          <button onClick={() => setPage("limits")} className={page === "limits" ? "active" : ""}>{t("navLimits")}</button>
          <button onClick={() => setPage("lost")} className={page === "lost" ? "active" : ""}>{t("navLost")}</button>
        </nav>
        <div className="header-actions">
          <label className="language-control">{t("language")}
            <select aria-label={t("language")} value={language} onChange={(event) => setLanguage(event.target.value as Language)}>
              <option value="en">English</option><option value="hi">हिन्दी</option>
            </select>
          </label>
          <button onClick={() => setTheme(theme === "dark" ? "light" : "dark")} aria-label={theme === "dark" ? t("switchLight") : t("switchDark")}>
            {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>
      </header>

      <main>
        {page === "how" && <section className="hero">
          <p className="eyebrow">{t("howEyebrow")}</p><h1>{t("howTitle")}</h1>
          <div className="card prose"><p>{t("howIntro")}</p>
            <ol className="steps">
              <li><strong>{t("messageStep")}</strong><p>{t("messageStepBody")}</p></li>
              <li><strong>{t("identityStep")}</strong><p>{t("identityStepBody")}</p></li>
              <li><strong>{t("platformStep")}</strong><p>{t("platformStepBody")}</p></li>
              <li><strong>{t("paymentStep")}</strong><p>{t("paymentStepBody")}</p></li>
            </ol>
          </div>
          <div className="card rule-card"><h2>{t("ruleCatalogue")}</h2>
            {rules === null && <p>{t("evalLoading")}</p>}
            {rules?.length === 0 && <p role="alert">{t("rulesUnavailable")}</p>}
            {rules && rules.length > 0 && <div className="table-scroll"><table>
              <thead><tr><th>ID</th><th>{t("findings")}</th><th>{t("ruleSeverity")}</th><th>{t("ruleChain")}</th><th>{t("ruleStatus")}</th></tr></thead>
              <tbody>{rules.map((rule) => <tr key={rule.id}><th>{rule.id}</th><td>{language === "hi" ? ruleTitlesHi[rule.id] : rule.title}</td><td>{t(`severity${rule.severity[0].toUpperCase()}${rule.severity.slice(1)}`)}</td><td>{t(`chain${rule.chain_link[0].toUpperCase()}${rule.chain_link.slice(1)}`)}</td><td>{t("ruleAvailable")}</td></tr>)}</tbody>
            </table></div>}
          </div>
        </section>}

        {page === "eval" && <section className="hero">
          <p className="eyebrow">{t("evalEyebrow")}</p><h1>{t("evalTitle")}</h1>
          <div className="card prose">
            <p className="warning-note"><strong>{t("evalWarning")}</strong></p>
            {!evalReport && <p>{t("evalLoading")}</p>}
            {evalReport?.status === "empty" && <p>{t("evalEmpty")}</p>}
            {evalReport?.status === "error" && <p role="alert">{t("evalError")}</p>}
            {evalReport?.metrics && <>
              {evalReport.warning && <p>{evalReport.warning}</p>}
              <h2>{t("datasetSize")}</h2>
              <p>{evalReport.dataset_sizes?.synthetic} {t("syntheticRecords")} · {evalReport.dataset_sizes?.handwritten} {t("handwrittenRecords")}</p>
              {Object.entries(evalReport.metrics).map(([dataset, systems]) => <div key={dataset}>
                <h2>{dataset.replaceAll("_", " ")}</h2><MetricsTable systems={systems} language={language} />
              </div>)}
              {evalReport.hybrid_vs_rules && <><h2>{t("hybridVsRules")}</h2><ul>{Object.entries(evalReport.hybrid_vs_rules).map(([dataset, comparison]) => <li key={dataset}>{dataset.replaceAll("_", " ")}: hybrid {comparison.result}; F1 difference {comparison.hybrid_f1_delta_vs_rules.toFixed(3)}.</li>)}</ul></>}
              {evalReport.per_language && <><h2>{t("languageBreakdown")}</h2>{Object.entries(evalReport.per_language).map(([dataset, groups]) => <div key={dataset}><h3>{dataset.replaceAll("_", " ")}</h3>{Object.entries(groups).map(([groupLanguage, systems]) => <div key={groupLanguage}><h4>{groupLanguage}</h4><MetricsTable systems={systems} language={language} /></div>)}</div>)}</>}
              {evalReport.per_scam_type && <><h2>{t("scamBreakdown")}</h2>{Object.entries(evalReport.per_scam_type).map(([dataset, groups]) => <div key={dataset}><h3>{dataset.replaceAll("_", " ")}</h3>{Object.entries(groups).map(([category, systems]) => <div key={category}><h4>{category}</h4><MetricsTable systems={systems} language={language} /></div>)}</div>)}</>}
              {evalReport.entity_extraction && <><h2>{t("entityMetrics")}</h2><div className="table-scroll"><table><thead><tr><th>{t("entityType")}</th><th>{t("precision")}</th><th>{t("recall")}</th><th>{t("entityCounts")}</th></tr></thead><tbody>{Object.entries(evalReport.entity_extraction).map(([entity, metrics]) => <tr key={entity}><th>{entity}</th><td>{metrics.precision.toFixed(3)}</td><td>{metrics.recall.toFixed(3)}</td><td>{metrics.true_positive} / {metrics.false_positive} / {metrics.false_negative}</td></tr>)}</tbody></table></div></>}
            </>}
          </div>
        </section>}

        {page === "limits" && <section className="hero">
          <p className="eyebrow">{t("limitsEyebrow")}</p><h1>{t("limitsTitle")}</h1>
          <div className="card prose">
            <h2>{t("limitsEyebrow")}</h2><p>{t("limitRole")}</p><p>{t("limitScores")}</p><p>{t("limitModel")}</p>
            <h2>{t("privacyTitle")}</h2><p>{t("privacyBody")}</p><p>{t("privacyAdvice")}</p>
          </div>
        </section>}

        {page === "lost" && <section className="hero">
          <p className="eyebrow">{t("lostEyebrow")}</p><h1>{t("lostTitle")}</h1>
          <div className="card prose"><p>{t("lostIntro")}</p>
            <ol className="steps"><li>{t("lostStep1")}</li><li>{t("lostStep2")}</li><li>{t("lostStep3")}</li><li>{t("lostStep4")}</li></ol>
            <p><a href="https://cybercrime.gov.in/" target="_blank" rel="noopener noreferrer">{t("cyberPortal")}</a></p>
            <p className="warning-note">{t("lostCaution")}</p>
          </div>
        </section>}

        {page === "check" && <>
          <section className="hero">
            <p className="eyebrow">{t("checkEyebrow")}</p><h1>{t("checkTitle")}</h1><p className="lead">{t("checkIntro")}</p>
          </section>
          <section className="layout">
            <form className="card" onSubmit={(event) => { event.preventDefault(); void analyze(); }}>
              <div className="form-heading">
                <h2>{t("details")}</h2>
                <label className="sample-control">{t("sample")}
                  <select aria-label={t("sample")} value="" onChange={(event) => {
                    if (event.target.value === "") return;
                    const sample = samples[Number(event.target.value)];
                    setMessage(sample.message);
                    setResult(null);
                    setError("");
                  }}>
                    <option value="">{t("sampleNone")}</option>
                    {samples.map((sample, index) => <option value={index} key={sample.key}>{t(sample.key)}</option>)}
                  </select>
                </label>
              </div>
              <label>{t("messageLabel")}
                <textarea value={message} maxLength={5000} required onChange={(event) => setMessage(event.target.value)} placeholder={t("messagePlaceholder")} />
                <small>{message.length}/5000</small>
              </label>
              <div className="grid">
                <label>{t("linkLabel")}<input value={link} onChange={(event) => setLink(event.target.value)} /></label>
                <label>{t("recipientLabel")}<input value={recipient} onChange={(event) => setRecipient(event.target.value)} /></label>
                <label>{t("paymentLabel")}<input value={payment} onChange={(event) => setPayment(event.target.value)} /></label>
                <label>{t("claimedLabel")}<input value={claimed} onChange={(event) => setClaimed(event.target.value)} /></label>
              </div>
              <div className="actions">
                <button type="submit" className="primary" disabled={loading || !message.trim()}>{loading ? t("checking") : t("checkButton")}</button>
                <button type="button" className="secondary" onClick={() => { setMessage(""); setLink(""); setRecipient(""); setPayment(""); setClaimed(""); setResult(null); setChecked([]); setError(""); }}>{t("clear")}</button>
              </div>
            </form>
            {error && <p role="alert" className="error-note">{error}</p>}

            {result && <motion.section className="card result" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} aria-live="polite">
              <div className={`banner ${result.overall_level === "HIGH-RISK INDICATORS FOUND" ? "critical" : "verify"}`}>
                <span>{result.overall_level}</span><p>{result.overall_level === "NO OBVIOUS INDICATORS FOUND" ? t("disclaimer") : t("useOfficial")}</p>
              </div>
              <p className="muted">{t("resultLanguage")}: {result.language}</p>
              <h2>{t("chain")}</h2>
              <div className="chain">
                {chainNames.map((name, index) => (
                  <motion.article key={name} className="node" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.07 }}>
                    <div className="node-top"><span>{index + 1}</span><small>{chainLabels[index]}</small></div>
                    <strong>{displayStatus(result.chain[name].status, t)}</strong>
                    {result.chain[name].findings.length > 0 && <p>{result.chain[name].findings.join(", ")}</p>}
                  </motion.article>
                ))}
              </div>
              <h2>{t("findings")}</h2>
              {result.findings.length === 0 && <p className="muted">{t("noFindings")}</p>}
              {uncheckedFindings.map((finding) => (
                <article className="finding" key={finding.id}>
                  <div>
                    <span className={`severity ${finding.severity}`}>{t(`severity${finding.severity[0].toUpperCase()}${finding.severity.slice(1)}`)}</span>
                    <h3>{language === "hi" ? ruleTitlesHi[finding.id] ?? finding.title : t(titleKeys[finding.id] ?? "")}</h3>
                    <p>{language === "hi" ? finding.explanation_hi : finding.explanation_en}</p>
                    <small><strong>{t("whatToCheck")}</strong> {language === "hi" ? t("entityCheck") : finding.what_to_check}</small>
                  </div>
                  <label className="check"><input type="checkbox" checked={false} onChange={() => setChecked((current) => [...current, finding.id])} /> {t("noCheck")}</label>
                </article>
              ))}
              {checkedFindings.length > 0 && <section className="checked-list" aria-labelledby="checked-heading">
                <h3 id="checked-heading">{t("checkedHeading")}</h3>
                {checkedFindings.map((finding) => <article className="checked-item" key={finding.id}>
                  <strong>{language === "hi" ? ruleTitlesHi[finding.id] ?? finding.title : t(titleKeys[finding.id] ?? "")}</strong>
                  <label className="check"><input type="checkbox" checked onChange={() => setChecked((current) => current.filter((id) => id !== finding.id))} /> {t("noCheck")}</label>
                </article>)}
              </section>}
              <div className="official-checks"><h3>{t("useOfficial")}</h3>
                {result.official_checks.map((check) => <p key={check.url}><a href={check.url} target="_blank" rel="noopener noreferrer">{check.title}</a></p>)}
              </div>
              <div className="tool-row">
                <button onClick={() => void copySummary()}><Copy size={16} /> {t("copy")}</button>
                <button onClick={() => exportReport("md")}><Download size={16} /> {t("markdown")}</button>
                <button onClick={() => exportReport("json")}><Download size={16} /> {t("json")}</button>
                <button onClick={() => window.print()}>{t("print")}</button>
                {copyStatus && <span role="status">{copyStatus}</span>}
              </div>
              <p className="ml">{result.ml_signal}</p>
            </motion.section>}
          </section>
        </>}
      </main>
      <footer><strong>{t("footerAid")}</strong><span>{t("footerPrivacy")}</span></footer>
    </div>
  );
}
