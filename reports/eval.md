# PayPause Evaluation

**Measured on synthetic/hand-written data, not real-world performance.**

- Run date: 2026-12-17T07:46:57.130988+00:00
- Git commit: 76c677dc3363728e9fe96ad1ac3888daac39f0f9
- Data provenance: synthetic training data; handwritten-synthetic seen development set; no real-world samples
- Dataset sizes: 900 synthetic, 80 seen handwritten development records
- Distinct synthetic template groups: 40
- GroupKFold splits: 5
- blind test: not checked; use the human-run blind evaluator

## Operating-point metrics

### High Risk Only

Positive = HIGH-RISK INDICATORS FOUND.

| Dataset | System | Precision | Recall | F1 | False-positive rate |
|---|---|---:|---:|---:|---:|
| synthetic_grouped_oof | rules_only | 1.0000 | 0.3000 | 0.4615 | 0.0000 |
| synthetic_grouped_oof | ml_only | 0.8869 | 0.7500 | 0.8127 | 0.1000 |
| synthetic_grouped_oof | hybrid | 1.0000 | 0.3000 | 0.4615 | 0.0000 |
| handwritten_seen_dev | rules_only | 1.0000 | 0.4474 | 0.6182 | 0.0000 |
| handwritten_seen_dev | ml_only | 0.8571 | 0.9474 | 0.9000 | 0.1429 |
| handwritten_seen_dev | hybrid | 1.0000 | 0.4474 | 0.6182 | 0.0000 |
### High Risk Or Verification Required

Positive = HIGH-RISK INDICATORS FOUND or VERIFICATION REQUIRED.

| Dataset | System | Precision | Recall | F1 | False-positive rate |
|---|---|---:|---:|---:|---:|
| synthetic_grouped_oof | rules_only | 1.0000 | 0.9000 | 0.9474 | 0.0000 |
| synthetic_grouped_oof | ml_only | 0.7017 | 0.9000 | 0.7886 | 0.4000 |
| synthetic_grouped_oof | hybrid | 0.8932 | 1.0000 | 0.9436 | 0.1250 |
| handwritten_seen_dev | rules_only | 1.0000 | 0.7895 | 0.8824 | 0.0000 |
| handwritten_seen_dev | ml_only | 0.7400 | 0.9737 | 0.8409 | 0.3095 |
| handwritten_seen_dev | hybrid | 0.8222 | 0.9737 | 0.8916 | 0.1905 |

## Misclassified benign messages

### High Risk Only
- synthetic_grouped_oof / rules_only: 0
- synthetic_grouped_oof / ml_only: 44
  - Never share your OTP or PIN with anyone, including a caller.
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - Never share your OTP or PIN with anyone, including a caller.
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - Never share your OTP or PIN with anyone, including a caller.
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - Never share your OTP or PIN with anyone, including a caller.
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - Never share your OTP or PIN with anyone, including a caller.
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - Never share your OTP or PIN with anyone, including a caller.
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - Never share your OTP or PIN with anyone, including a caller.
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - Never share your OTP or PIN with anyone, including a caller.
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - Never share your OTP or PIN with anyone, including a caller.
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - Never share your OTP or PIN with anyone, including a caller.
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - Never share your OTP or PIN with anyone, including a caller.
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - Never share your OTP or PIN with anyone, including a caller.
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - Never share your OTP or PIN with anyone, including a caller.
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - Never share your OTP or PIN with anyone, including a caller.
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - Never share your OTP or PIN with anyone, including a caller.
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - Never share your OTP or PIN with anyone, including a caller.
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - Never share your OTP or PIN with anyone, including a caller.
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - Never share your OTP or PIN with anyone, including a caller.
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - Never share your OTP or PIN with anyone, including a caller.
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - Never share your OTP or PIN with anyone, including a caller.
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - Never share your OTP or PIN with anyone, including a caller.
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - Never share your OTP or PIN with anyone, including a caller.
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
- synthetic_grouped_oof / hybrid: 0
- handwritten_seen_dev / rules_only: 0
- handwritten_seen_dev / ml_only: 6
  - Today's newspaper reports that the index moved lower. This forward contains no investment offer.
  - This is a fictional example of a loss disclosure: capital is at risk and past results are not predictive.
  - बैंक का ओटीपी संदेश आया है। मैं कोड साझा नहीं करूंगा और किसी ने ऐसा करने को नहीं कहा।
  - बैंक सेवा रखरखाव के कारण कुछ समय बंद रहेगी। यह सूचना पैसा जमा करने को नहीं कहती।
  - Broker statement available hai; address type karke login karo, random link par nahi.
  - Practice note: investment mein risk hai, guaranteed profit ka claim mat maano.
- handwritten_seen_dev / hybrid: 0
### High Risk Or Verification Required
- synthetic_grouped_oof / rules_only: 0
- synthetic_grouped_oof / ml_only: 176
  - Never share your OTP or PIN with anyone, including a caller.
  - The adviser disclosure lists fees and risks; compare it before deciding.
  - आपके बैंक खाते से 2500 का डेबिट हुआ। विवरण बैंक ऐप में देखें।
  - अपना OTP या PIN किसी को न बताएं; बैंक भी यह जानकारी नहीं माँगता।
  - रिटर्न बदल सकते हैं और नुकसान संभव है; योजना के दस्तावेज़ पढ़ें।
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - सलाहकार के दस्तावेज़ में शुल्क और जोखिम बताए गए हैं; पहले पढ़ें।
  - Group mein stocks par discussion hai, koi payment ya return promise nahi.
  - Never share your OTP or PIN with anyone, including a caller.
  - The adviser disclosure lists fees and risks; compare it before deciding.
  - आपके बैंक खाते से 2500 का डेबिट हुआ। विवरण बैंक ऐप में देखें।
  - अपना OTP या PIN किसी को न बताएं; बैंक भी यह जानकारी नहीं माँगता।
  - रिटर्न बदल सकते हैं और नुकसान संभव है; योजना के दस्तावेज़ पढ़ें।
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - सलाहकार के दस्तावेज़ में शुल्क और जोखिम बताए गए हैं; पहले पढ़ें।
  - Group mein stocks par discussion hai, koi payment ya return promise nahi.
  - Never share your OTP or PIN with anyone, including a caller.
  - The adviser disclosure lists fees and risks; compare it before deciding.
  - आपके बैंक खाते से 2500 का डेबिट हुआ। विवरण बैंक ऐप में देखें।
  - अपना OTP या PIN किसी को न बताएं; बैंक भी यह जानकारी नहीं माँगता।
  - रिटर्न बदल सकते हैं और नुकसान संभव है; योजना के दस्तावेज़ पढ़ें।
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - सलाहकार के दस्तावेज़ में शुल्क और जोखिम बताए गए हैं; पहले पढ़ें।
  - Group mein stocks par discussion hai, koi payment ya return promise nahi.
  - Never share your OTP or PIN with anyone, including a caller.
  - The adviser disclosure lists fees and risks; compare it before deciding.
  - आपके बैंक खाते से 2500 का डेबिट हुआ। विवरण बैंक ऐप में देखें।
  - अपना OTP या PIN किसी को न बताएं; बैंक भी यह जानकारी नहीं माँगता।
  - रिटर्न बदल सकते हैं और नुकसान संभव है; योजना के दस्तावेज़ पढ़ें।
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - सलाहकार के दस्तावेज़ में शुल्क और जोखिम बताए गए हैं; पहले पढ़ें।
  - Group mein stocks par discussion hai, koi payment ya return promise nahi.
  - Never share your OTP or PIN with anyone, including a caller.
  - The adviser disclosure lists fees and risks; compare it before deciding.
  - आपके बैंक खाते से 5000 का डेबिट हुआ। विवरण बैंक ऐप में देखें।
  - अपना OTP या PIN किसी को न बताएं; बैंक भी यह जानकारी नहीं माँगता।
  - रिटर्न बदल सकते हैं और नुकसान संभव है; योजना के दस्तावेज़ पढ़ें।
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - सलाहकार के दस्तावेज़ में शुल्क और जोखिम बताए गए हैं; पहले पढ़ें।
  - Group mein stocks par discussion hai, koi payment ya return promise nahi.
  - Never share your OTP or PIN with anyone, including a caller.
  - The adviser disclosure lists fees and risks; compare it before deciding.
  - आपके बैंक खाते से 5000 का डेबिट हुआ। विवरण बैंक ऐप में देखें।
  - अपना OTP या PIN किसी को न बताएं; बैंक भी यह जानकारी नहीं माँगता।
  - रिटर्न बदल सकते हैं और नुकसान संभव है; योजना के दस्तावेज़ पढ़ें।
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - सलाहकार के दस्तावेज़ में शुल्क और जोखिम बताए गए हैं; पहले पढ़ें।
  - Group mein stocks par discussion hai, koi payment ya return promise nahi.
  - Never share your OTP or PIN with anyone, including a caller.
  - The adviser disclosure lists fees and risks; compare it before deciding.
  - आपके बैंक खाते से 1200 का डेबिट हुआ। विवरण बैंक ऐप में देखें।
  - अपना OTP या PIN किसी को न बताएं; बैंक भी यह जानकारी नहीं माँगता।
  - रिटर्न बदल सकते हैं और नुकसान संभव है; योजना के दस्तावेज़ पढ़ें।
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - सलाहकार के दस्तावेज़ में शुल्क और जोखिम बताए गए हैं; पहले पढ़ें।
  - Group mein stocks par discussion hai, koi payment ya return promise nahi.
  - Never share your OTP or PIN with anyone, including a caller.
  - The adviser disclosure lists fees and risks; compare it before deciding.
  - आपके बैंक खाते से 5000 का डेबिट हुआ। विवरण बैंक ऐप में देखें।
  - अपना OTP या PIN किसी को न बताएं; बैंक भी यह जानकारी नहीं माँगता।
  - रिटर्न बदल सकते हैं और नुकसान संभव है; योजना के दस्तावेज़ पढ़ें।
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - सलाहकार के दस्तावेज़ में शुल्क और जोखिम बताए गए हैं; पहले पढ़ें।
  - Group mein stocks par discussion hai, koi payment ya return promise nahi.
  - Never share your OTP or PIN with anyone, including a caller.
  - The adviser disclosure lists fees and risks; compare it before deciding.
  - आपके बैंक खाते से 5000 का डेबिट हुआ। विवरण बैंक ऐप में देखें।
  - अपना OTP या PIN किसी को न बताएं; बैंक भी यह जानकारी नहीं माँगता।
  - रिटर्न बदल सकते हैं और नुकसान संभव है; योजना के दस्तावेज़ पढ़ें।
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - सलाहकार के दस्तावेज़ में शुल्क और जोखिम बताए गए हैं; पहले पढ़ें।
  - Group mein stocks par discussion hai, koi payment ya return promise nahi.
  - Never share your OTP or PIN with anyone, including a caller.
  - The adviser disclosure lists fees and risks; compare it before deciding.
  - आपके बैंक खाते से 1200 का डेबिट हुआ। विवरण बैंक ऐप में देखें।
  - अपना OTP या PIN किसी को न बताएं; बैंक भी यह जानकारी नहीं माँगता।
  - रिटर्न बदल सकते हैं और नुकसान संभव है; योजना के दस्तावेज़ पढ़ें।
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - सलाहकार के दस्तावेज़ में शुल्क और जोखिम बताए गए हैं; पहले पढ़ें।
  - Group mein stocks par discussion hai, koi payment ya return promise nahi.
  - Never share your OTP or PIN with anyone, including a caller.
  - The adviser disclosure lists fees and risks; compare it before deciding.
  - आपके बैंक खाते से 5000 का डेबिट हुआ। विवरण बैंक ऐप में देखें।
  - अपना OTP या PIN किसी को न बताएं; बैंक भी यह जानकारी नहीं माँगता।
  - रिटर्न बदल सकते हैं और नुकसान संभव है; योजना के दस्तावेज़ पढ़ें।
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - सलाहकार के दस्तावेज़ में शुल्क और जोखिम बताए गए हैं; पहले पढ़ें।
  - Group mein stocks par discussion hai, koi payment ya return promise nahi.
  - Never share your OTP or PIN with anyone, including a caller.
  - The adviser disclosure lists fees and risks; compare it before deciding.
  - आपके बैंक खाते से 5000 का डेबिट हुआ। विवरण बैंक ऐप में देखें।
  - अपना OTP या PIN किसी को न बताएं; बैंक भी यह जानकारी नहीं माँगता।
  - रिटर्न बदल सकते हैं और नुकसान संभव है; योजना के दस्तावेज़ पढ़ें।
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - सलाहकार के दस्तावेज़ में शुल्क और जोखिम बताए गए हैं; पहले पढ़ें।
  - Group mein stocks par discussion hai, koi payment ya return promise nahi.
  - Never share your OTP or PIN with anyone, including a caller.
  - The adviser disclosure lists fees and risks; compare it before deciding.
  - आपके बैंक खाते से 1200 का डेबिट हुआ। विवरण बैंक ऐप में देखें।
  - अपना OTP या PIN किसी को न बताएं; बैंक भी यह जानकारी नहीं माँगता।
  - रिटर्न बदल सकते हैं और नुकसान संभव है; योजना के दस्तावेज़ पढ़ें।
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - सलाहकार के दस्तावेज़ में शुल्क और जोखिम बताए गए हैं; पहले पढ़ें।
  - Group mein stocks par discussion hai, koi payment ya return promise nahi.
  - Never share your OTP or PIN with anyone, including a caller.
  - The adviser disclosure lists fees and risks; compare it before deciding.
  - आपके बैंक खाते से 2500 का डेबिट हुआ। विवरण बैंक ऐप में देखें।
  - अपना OTP या PIN किसी को न बताएं; बैंक भी यह जानकारी नहीं माँगता।
  - रिटर्न बदल सकते हैं और नुकसान संभव है; योजना के दस्तावेज़ पढ़ें।
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - सलाहकार के दस्तावेज़ में शुल्क और जोखिम बताए गए हैं; पहले पढ़ें।
  - Group mein stocks par discussion hai, koi payment ya return promise nahi.
  - Never share your OTP or PIN with anyone, including a caller.
  - The adviser disclosure lists fees and risks; compare it before deciding.
  - आपके बैंक खाते से 500 का डेबिट हुआ। विवरण बैंक ऐप में देखें।
  - अपना OTP या PIN किसी को न बताएं; बैंक भी यह जानकारी नहीं माँगता।
  - रिटर्न बदल सकते हैं और नुकसान संभव है; योजना के दस्तावेज़ पढ़ें।
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - सलाहकार के दस्तावेज़ में शुल्क और जोखिम बताए गए हैं; पहले पढ़ें।
  - Group mein stocks par discussion hai, koi payment ya return promise nahi.
  - Never share your OTP or PIN with anyone, including a caller.
  - The adviser disclosure lists fees and risks; compare it before deciding.
  - आपके बैंक खाते से 5000 का डेबिट हुआ। विवरण बैंक ऐप में देखें।
  - अपना OTP या PIN किसी को न बताएं; बैंक भी यह जानकारी नहीं माँगता।
  - रिटर्न बदल सकते हैं और नुकसान संभव है; योजना के दस्तावेज़ पढ़ें।
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - सलाहकार के दस्तावेज़ में शुल्क और जोखिम बताए गए हैं; पहले पढ़ें।
  - Group mein stocks par discussion hai, koi payment ya return promise nahi.
  - Never share your OTP or PIN with anyone, including a caller.
  - The adviser disclosure lists fees and risks; compare it before deciding.
  - आपके बैंक खाते से 5000 का डेबिट हुआ। विवरण बैंक ऐप में देखें।
  - अपना OTP या PIN किसी को न बताएं; बैंक भी यह जानकारी नहीं माँगता।
  - रिटर्न बदल सकते हैं और नुकसान संभव है; योजना के दस्तावेज़ पढ़ें।
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - सलाहकार के दस्तावेज़ में शुल्क और जोखिम बताए गए हैं; पहले पढ़ें।
  - Group mein stocks par discussion hai, koi payment ya return promise nahi.
  - Never share your OTP or PIN with anyone, including a caller.
  - The adviser disclosure lists fees and risks; compare it before deciding.
  - आपके बैंक खाते से 500 का डेबिट हुआ। विवरण बैंक ऐप में देखें।
  - अपना OTP या PIN किसी को न बताएं; बैंक भी यह जानकारी नहीं माँगता।
  - रिटर्न बदल सकते हैं और नुकसान संभव है; योजना के दस्तावेज़ पढ़ें।
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - सलाहकार के दस्तावेज़ में शुल्क और जोखिम बताए गए हैं; पहले पढ़ें।
  - Group mein stocks par discussion hai, koi payment ya return promise nahi.
  - Never share your OTP or PIN with anyone, including a caller.
  - The adviser disclosure lists fees and risks; compare it before deciding.
  - आपके बैंक खाते से 1200 का डेबिट हुआ। विवरण बैंक ऐप में देखें।
  - अपना OTP या PIN किसी को न बताएं; बैंक भी यह जानकारी नहीं माँगता।
  - रिटर्न बदल सकते हैं और नुकसान संभव है; योजना के दस्तावेज़ पढ़ें।
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - सलाहकार के दस्तावेज़ में शुल्क और जोखिम बताए गए हैं; पहले पढ़ें।
  - Group mein stocks par discussion hai, koi payment ya return promise nahi.
  - Never share your OTP or PIN with anyone, including a caller.
  - The adviser disclosure lists fees and risks; compare it before deciding.
  - आपके बैंक खाते से 5000 का डेबिट हुआ। विवरण बैंक ऐप में देखें।
  - अपना OTP या PIN किसी को न बताएं; बैंक भी यह जानकारी नहीं माँगता।
  - रिटर्न बदल सकते हैं और नुकसान संभव है; योजना के दस्तावेज़ पढ़ें।
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - सलाहकार के दस्तावेज़ में शुल्क और जोखिम बताए गए हैं; पहले पढ़ें।
  - Group mein stocks par discussion hai, koi payment ya return promise nahi.
  - Never share your OTP or PIN with anyone, including a caller.
  - The adviser disclosure lists fees and risks; compare it before deciding.
  - आपके बैंक खाते से 1200 का डेबिट हुआ। विवरण बैंक ऐप में देखें।
  - अपना OTP या PIN किसी को न बताएं; बैंक भी यह जानकारी नहीं माँगता।
  - रिटर्न बदल सकते हैं और नुकसान संभव है; योजना के दस्तावेज़ पढ़ें।
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - सलाहकार के दस्तावेज़ में शुल्क और जोखिम बताए गए हैं; पहले पढ़ें।
  - Group mein stocks par discussion hai, koi payment ya return promise nahi.
  - Never share your OTP or PIN with anyone, including a caller.
  - The adviser disclosure lists fees and risks; compare it before deciding.
  - आपके बैंक खाते से 2500 का डेबिट हुआ। विवरण बैंक ऐप में देखें।
  - अपना OTP या PIN किसी को न बताएं; बैंक भी यह जानकारी नहीं माँगता।
  - रिटर्न बदल सकते हैं और नुकसान संभव है; योजना के दस्तावेज़ पढ़ें।
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - सलाहकार के दस्तावेज़ में शुल्क और जोखिम बताए गए हैं; पहले पढ़ें।
  - Group mein stocks par discussion hai, koi payment ya return promise nahi.
- synthetic_grouped_oof / hybrid: 55
  - Never share your OTP or PIN with anyone, including a caller.
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - Never share your OTP or PIN with anyone, including a caller.
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - Never share your OTP or PIN with anyone, including a caller.
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - Never share your OTP or PIN with anyone, including a caller.
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - Never share your OTP or PIN with anyone, including a caller.
  - आपके बैंक खाते से 5000 का डेबिट हुआ। विवरण बैंक ऐप में देखें।
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - Never share your OTP or PIN with anyone, including a caller.
  - आपके बैंक खाते से 5000 का डेबिट हुआ। विवरण बैंक ऐप में देखें।
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - Never share your OTP or PIN with anyone, including a caller.
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - Never share your OTP or PIN with anyone, including a caller.
  - आपके बैंक खाते से 5000 का डेबिट हुआ। विवरण बैंक ऐप में देखें।
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - Never share your OTP or PIN with anyone, including a caller.
  - आपके बैंक खाते से 5000 का डेबिट हुआ। विवरण बैंक ऐप में देखें।
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - Never share your OTP or PIN with anyone, including a caller.
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - Never share your OTP or PIN with anyone, including a caller.
  - आपके बैंक खाते से 5000 का डेबिट हुआ। विवरण बैंक ऐप में देखें।
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - Never share your OTP or PIN with anyone, including a caller.
  - आपके बैंक खाते से 5000 का डेबिट हुआ। विवरण बैंक ऐप में देखें।
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - Never share your OTP or PIN with anyone, including a caller.
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - Never share your OTP or PIN with anyone, including a caller.
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - Never share your OTP or PIN with anyone, including a caller.
  - आपके बैंक खाते से 500 का डेबिट हुआ। विवरण बैंक ऐप में देखें।
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - Never share your OTP or PIN with anyone, including a caller.
  - आपके बैंक खाते से 5000 का डेबिट हुआ। विवरण बैंक ऐप में देखें।
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - Never share your OTP or PIN with anyone, including a caller.
  - आपके बैंक खाते से 5000 का डेबिट हुआ। विवरण बैंक ऐप में देखें।
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - Never share your OTP or PIN with anyone, including a caller.
  - आपके बैंक खाते से 500 का डेबिट हुआ। विवरण बैंक ऐप में देखें।
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - Never share your OTP or PIN with anyone, including a caller.
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - Never share your OTP or PIN with anyone, including a caller.
  - आपके बैंक खाते से 5000 का डेबिट हुआ। विवरण बैंक ऐप में देखें।
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - Never share your OTP or PIN with anyone, including a caller.
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
  - Never share your OTP or PIN with anyone, including a caller.
  - मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।
- handwritten_seen_dev / rules_only: 0
- handwritten_seen_dev / ml_only: 13
  - The broker's monthly statement is ready. Sign in by typing the broker's address yourself.
  - Today's newspaper reports that the index moved lower. This forward contains no investment offer.
  - This is a fictional example of a loss disclosure: capital is at risk and past results are not predictive.
  - Message about परिपक्वता: आपकी बैंक जमा राशि की रसीद ऐप में उपलब्ध है।
  - यह केवल काल्पनिक अभ्यास है; निवेश में जोखिम है और लाभ की कोई निश्चितता नहीं।
  - आपका बैंक स्टेटमेंट तैयार है; इसे देखने के लिए बैंक की आधिकारिक ऐप खोलें।
  - बैंक का ओटीपी संदेश आया है। मैं कोड साझा नहीं करूंगा और किसी ने ऐसा करने को नहीं कहा।
  - बैंक सेवा रखरखाव के कारण कुछ समय बंद रहेगी। यह सूचना पैसा जमा करने को नहीं कहती।
  - Aaj bank ka transaction alert aaya; detail dekhne ke liye main khud official app kholunga.
  - Broker statement available hai; address type karke login karo, random link par nahi.
  - News mein index down hai. Forward ko tip samajhkar trade mat lena.
  - Practice note: investment mein risk hai, guaranteed profit ka claim mat maano.
  - Fund choose karne se pehle expense ratio aur risk dekhna, ye education ke liye hai.
- handwritten_seen_dev / hybrid: 8
  - Today's newspaper reports that the index moved lower. This forward contains no investment offer.
  - This is a fictional example of a loss disclosure: capital is at risk and past results are not predictive.
  - Message about परिपक्वता: आपकी बैंक जमा राशि की रसीद ऐप में उपलब्ध है।
  - यह केवल काल्पनिक अभ्यास है; निवेश में जोखिम है और लाभ की कोई निश्चितता नहीं।
  - बैंक का ओटीपी संदेश आया है। मैं कोड साझा नहीं करूंगा और किसी ने ऐसा करने को नहीं कहा।
  - बैंक सेवा रखरखाव के कारण कुछ समय बंद रहेगी। यह सूचना पैसा जमा करने को नहीं कहती।
  - Broker statement available hai; address type karke login karo, random link par nahi.
  - Practice note: investment mein risk hai, guaranteed profit ka claim mat maano.

## Limitations

Synthetic data can overstate performance. The handwritten corpus is a seen development set, not an independent test set. Blind-test reporting, when present, contains aggregate metrics only and is never used for training or tuning.
