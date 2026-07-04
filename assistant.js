class PharmaAssistant {
  constructor(productsList) {
    this.products = productsList;
    this.speechSynthesizer = window.speechSynthesis;
    this.activeUtterance = null;
    this.recognition = null;
    this.isListening = false;
    this.lang = "hi-IN"; // Default language
  }

  /**
   * Set active language. Supported values: 'en-US', 'hi-IN'
   */
  setLanguage(langCode) {
    this.lang = langCode;
    if (this.recognition) {
      this.recognition.lang = langCode;
    }
  }

  /**
   * Main entry point to process a user's text query.
   * Returns a response object containing text and any matching product objects.
   */
  async getResponse(query) {
    const cleanQuery = query.toLowerCase().trim();
    const isHindi = this.lang.startsWith("hi");

    /* 
      ========================================================================
      BACKEND LLM API INTEGRATION HOOK
      A real LLM like Gemini handles Hindi natively out-of-the-box.
      If you query Gemini in Hindi, it responds in Hindi, and the browser
      will read it aloud using the Hindi speech synthesizer automatically!
      ========================================================================
    */

    // LOCAL HINDI NLP ENGINE
    if (isHindi) {
      // Greetings & Chat Slang
      if (this.matchesAny(cleanQuery, ["नमस्ते", "हैलो", "हेलो", "हॅलो", "हाय", "नमस्कार", "राम राम", "pranam", "namaste", "hello", "hlo", "hlw", "helo", "hy"])) {
        return {
          text: "नमस्ते! मैं आपका फार्माकेयर एआई वॉयस असिस्टेंट हूं। आज मैं आपकी क्या सहायता कर सकता हूं? आप मुझसे दवाओं के बारे में पूछ सकते हैं (जैसे: 'क्या आपके पास पैरासिटामोल है?') या ऑर्डर करने का तरीका जान सकते हैं।",
          matchedProducts: []
        };
      }

      // Basic Conversational QA (How are you, Thank you, Goodbye, Name)
      const isHowAreYouHindi = this.matchesAny(cleanQuery, ["हाल", "kaise ho", "kaise ho aap", "kaise hain", "how are you"]) || 
                               (cleanQuery.includes("कैसे") && this.matchesAny(cleanQuery, ["हो", "हैं", "आप", "तुम"]));
      if (isHowAreYouHindi) {
        return {
          text: "मैं बिल्कुल ठीक हूँ, पूछने के लिए धन्यवाद! मैं आपकी सहायता के लिए तैयार हूँ। आज आप कौन सी दवा खोजना चाहते हैं?",
          matchedProducts: []
        };
      }

      const isThankYouHindi = this.matchesAny(cleanQuery, ["धन्यवाद", "शुक्रिया", "thank you", "dhanyawad", "shukriya", "thanks", "thx", "थैंक"]);
      if (isThankYouHindi) {
        return {
          text: "आपका बहुत-बहुत धन्यवाद! अगर आपको किसी और चीज़ की ज़रूरत हो, तो कृपया मुझे बताएं।",
          matchedProducts: []
        };
      }

      const isGoodbyeHindi = this.matchesAny(cleanQuery, ["बाय", "अलविदा", "फिर मिलेंगे", "bye", "alvida", "goodbye", "सी यू"]);
      if (isGoodbyeHindi) {
        return {
          text: "अलविदा! आपका स्वास्थ्य अच्छा रहे और आपका दिन शुभ हो!",
          matchedProducts: []
        };
      }

      const isWhoAreYouHindi = this.matchesAny(cleanQuery, ["नाम क्या है", "नाम क्या", "aap kaun ho", "who are you", "your name", "परिचय"]) || 
                               (cleanQuery.includes("कौन") && this.matchesAny(cleanQuery, ["हो", "हैं", "आप", "तुम"]));
      if (isWhoAreYouHindi) {
        return {
          text: "मैं फार्माकेयर एआई (PharmaCare AI) हूँ, आपका वर्चुअल फार्मासिस्ट। मैं दवा खोजने और पर्ची जांचने में आपकी मदद कर सकता हूँ।",
          matchedProducts: []
        };
      }

      // Help
      if (this.matchesAny(cleanQuery, ["मदद", "सहायता", "क्या कर सकते हो", "फीचर्स", "help"])) {
        return {
          text: "मैं हमारी दवाओं की सूची खोज सकता हूं, स्टॉक देख सकता हूं, खुराक (dosage) और सावधानियां बता सकता हूं। आप पूछ सकते हैं: <b>'क्या आपके पास ज़ीरटेक (Zyrtec) है?'</b> या बोलने के लिए माइक आइकन पर क्लिक करें!",
          matchedProducts: []
        };
      }

      // Store Procedures
      if (this.matchesAny(cleanQuery, ["ऑर्डर", "खरीद", "कैसे खरीदें", "पर्ची", "डॉक्टर की पर्ची", "prescription", "order"])) {
        return {
          text: "पर्चे वाली दवाओं (📄 चिह्न वाली) को खरीदने के लिए, उन्हें कार्ट में जोड़ें और चेकआउट पर जाएं। वहां आपको डॉक्टर के पर्चे (Prescription) की फोटो अपलोड करनी होगी। अन्य दवाओं को बिना पर्चे के खरीदा जा सकता है।",
          matchedProducts: []
        };
      }

      if (this.matchesAny(cleanQuery, ["दुकान", "समय", "पता", "लोकेशन", "संपर्क", "फोन", "ईमेल", "इमेल", "नंबर", "मोबाइल", "delivery", "hours", "contact", "email"])) {
        return {
          text: "फार्माकेयर कंपनी संपर्क विवरण:<br>📞 <b>फ़ोन नंबर:</b> 1-800-PHARMA-AI (टोल फ्री)<br>📧 <b>ईमेल:</b> support@pharmacare.ai<br>📍 <b>पता:</b> 100 हेल्थ एवेन्यू, सुइट ए, सैन फ्रांसिस्को, सीए 94103<br>🕒 <b>समय:</b> हमारा ऑनलाइन पोर्टल ऑर्डर और डिलीवरी के लिए <b>24/7 (दिन-रात)</b> खुला है।",
          matchedProducts: []
        };
      }

      // Specific Product Lookup
      const productMatch = this.getFuzzyProductMatch(cleanQuery);
      if (productMatch) {
        const isDosageQuery = this.matchesAny(cleanQuery, ["खुराक", "कैसे लें", "कितनी बार", "dosage", "instructions"]);
        const isPrecautionQuery = this.matchesAny(cleanQuery, ["सावधानी", "खतरा", "नुकसान", "साइड इफेक्ट", "precaution", "warning"]);
        const isPriceQuery = this.matchesAny(cleanQuery, ["कीमत", "दाम", "कितने का है", "price", "cost"]);

        if (isDosageQuery) {
          return {
            text: `<b>${productMatch.name}</b> की अनुशंसित खुराक (dosage) है: <br><i>${productMatch.dosage}</i>`,
            matchedProducts: [productMatch]
          };
        }

        if (isPrecautionQuery) {
          return {
            text: `<b>${productMatch.name}</b> लेते समय सावधानियां: <br>⚠️ <i>${productMatch.precautions}</i>`,
            matchedProducts: [productMatch]
          };
        }

        if (isPriceQuery) {
          return {
            text: `<b>${productMatch.name}</b> (${productMatch.unit}) का दाम <b>$${productMatch.price}</b> है। हमारे पास <b>${productMatch.stock}</b> पैक स्टॉक में हैं।`,
            matchedProducts: [productMatch]
          };
        }

        let rxNote = productMatch.requiresPrescription ? " <br><i>ध्यान दें: यह एक पर्चे वाली दवा है। आपको चेकआउट के समय पर्ची अपलोड करनी होगी।</i>" : "";
        return {
          text: `हाँ, हमारे पास <b>${productMatch.name}</b> स्टॉक में उपलब्ध है। यह एक <b>${productMatch.category}</b> की दवा है। <br><b>दाम:</b> $${productMatch.price} प्रति ${productMatch.unit}।${rxNote}`,
          matchedProducts: [productMatch]
        };
      }

      // Symptom lookup
      const symptomMatch = this.findSymptomMatch(cleanQuery);
      if (symptomMatch.length > 0) {
        return {
          text: `आपके लक्षणों के आधार पर, हम इन दवाओं की सलाह देते हैं। कृपया डॉक्टर से भी परामर्श लें:`,
          matchedProducts: symptomMatch
        };
      }

      // Generic fallback in Hindi
      return {
        text: "मुझे खेद है, मैं आपकी बात पूरी तरह समझ नहीं पाया। मैं स्टॉक, खुराक, या कीमतों की जांच कर सकता हूं। कृपया पूछें: <i>'क्या आपके पास पैरासिटामोल है?'</i>",
        matchedProducts: []
      };
    }

    // LOCAL ENGLISH NLP ENGINE
    // 1. Greetings & Slang
    if (this.matchesAny(cleanQuery, ["hello", "hi", "hey", "hola", "greetings", "good morning", "good afternoon", "good evening", "hlo", "hlw", "helo", "hy"])) {
      return {
        text: "Hello! I am your PharmaCare AI Voice Assistant. How can I help you today? You can ask me about medications (e.g., 'Do you have Paracetamol?'), dosage instructions, or shop procedures.",
        matchedProducts: []
      };
    }

    // Basic English Conversational QA (How are you, Thank you, Goodbye, Name)
    const isHowAreYouEnglish = this.matchesAny(cleanQuery, ["how's it going", "how do you do", "status"]) || 
                               (cleanQuery.includes("how") && this.matchesAny(cleanQuery, ["are you", "r u", "u doing", "you doing"]));
    if (isHowAreYouEnglish) {
      return {
        text: "I'm doing great, thank you for asking! I'm ready to help you find medications and manage your pharmacy cart. How can I help you today?",
        matchedProducts: []
      };
    }

    const isThankYouEnglish = this.matchesAny(cleanQuery, ["thank you", "thanks", "thx", "thank u", "gracias"]);
    if (isThankYouEnglish) {
      return {
        text: "You're very welcome! If you need anything else, just let me know.",
        matchedProducts: []
      };
    }

    const isGoodbyeEnglish = this.matchesAny(cleanQuery, ["bye", "goodbye", "see you", "bye bye", "ciao", "farewell"]);
    if (isGoodbyeEnglish) {
      return {
        text: "Goodbye! Have a healthy and wonderful day ahead!",
        matchedProducts: []
      };
    }

    const isWhoAreYouEnglish = this.matchesAny(cleanQuery, ["your name", "what is your name", "identity"]) || 
                               (cleanQuery.includes("who") && this.matchesAny(cleanQuery, ["are you", "r u", "u", "is this", "is that"]));
    if (isWhoAreYouEnglish) {
      return {
        text: "I am PharmaCare AI, your virtual pharmacist. I can check medicine stock, show dosage guidelines, and help you checkout.",
        matchedProducts: []
      };
    }

    // 2. Help/Capabilities
    if (this.matchesAny(cleanQuery, ["help", "what can you do", "capabilities", "menu", "features", "how do you work"])) {
      return {
        text: "I can help you search our pharmacy catalog, check item stock levels, read out dosages, provide safety precautions, and tell you how to order prescription drugs. Try asking: <b>'Do you have Zyrtec?'</b> or click the microphone to speak!",
        matchedProducts: []
      };
    }

    // 3. Store Procedures (How to order, prescription rules, etc.)
    if (this.matchesAny(cleanQuery, ["how to order", "how to buy", "upload prescription", "prescription drug", "rx", "need prescription"])) {
      return {
        text: "To buy prescription drugs (marked with a 📄 icon), add them to your cart and proceed to checkout. You will be prompted to upload a photo or scan of your doctor's prescription. For non-prescription items, you can buy them directly without any upload.",
        matchedProducts: []
      };
    }

    if (this.matchesAny(cleanQuery, ["store hours", "open timings", "what time", "address", "location", "contact", "phone number", "email", "support", "mobile", "delivery"])) {
      return {
        text: "PharmaCare Company Contact Details:<br>📞 <b>Phone Support:</b> 1-800-PHARMA-AI (Toll Free)<br>📧 <b>Email Address:</b> support@pharmacare.ai<br>📍 <b>Office Address:</b> 100 Health Avenue, Suite A, San Francisco, CA 94103<br>🕒 <b>Working Hours:</b> Web portal is open <b>24/7</b> for orders and support.",
        matchedProducts: []
      };
    }

    // 4. Specific Product Lookup (Check stock, price, info)
    const productMatch = this.getFuzzyProductMatch(cleanQuery);
    if (productMatch) {
      const isDosageQuery = this.matchesAny(cleanQuery, ["dose", "dosage", "how to take", "how many", "quantity to take", "instructions"]);
      const isPrecautionQuery = this.matchesAny(cleanQuery, ["precaution", "warning", "side effect", "alert", "safe", "avoid", "danger"]);
      const isPriceQuery = this.matchesAny(cleanQuery, ["price", "cost", "how much", "expensive"]);

      if (isDosageQuery) {
        return {
          text: `The recommended dosage for <b>${productMatch.name}</b> is: <br><i>${productMatch.dosage}</i>`,
          matchedProducts: [productMatch]
        };
      }

      if (isPrecautionQuery) {
        return {
          text: `Important precautions for <b>${productMatch.name}</b>: <br>⚠️ <i>${productMatch.precautions}</i>`,
          matchedProducts: [productMatch]
        };
      }

      if (isPriceQuery) {
        return {
          text: `<b>${productMatch.name}</b> (${productMatch.unit}) costs <b>$${productMatch.price}</b>. We currently have <b>${productMatch.stock}</b> packs in stock.`,
          matchedProducts: [productMatch]
        };
      }

      // Default product detail
      let rxNote = productMatch.requiresPrescription ? " <br><i>Note: This is a prescription medication. You will need to upload a prescription at checkout.</i>" : "";
      return {
        text: `Yes, we have <b>${productMatch.name}</b> (${productMatch.brand}) in stock. It is a <b>${productMatch.category}</b> item. <br><b>Price:</b> $${productMatch.price} per ${productMatch.unit}. <br><b>Indications:</b> ${productMatch.indications}.${rxNote}`,
        matchedProducts: [productMatch]
      };
    }

    // 5. Category-based matches
    const categoryMatch = this.findCategoryMatch(cleanQuery);
    if (categoryMatch) {
      const catProducts = this.products.filter(p => p.category.toLowerCase() === categoryMatch.toLowerCase());
      return {
        text: `Here are the active medications available under the <b>${categoryMatch}</b> category:`,
        matchedProducts: catProducts
      };
    }

    // 6. Symptom-based queries
    const symptomMatch = this.findSymptomMatch(cleanQuery);
    if (symptomMatch.length > 0) {
      return {
        text: `For symptoms of <b>${cleanQuery}</b>, we recommend the following medications from our database. Please read warnings and consult a doctor if severe:`,
        matchedProducts: symptomMatch
      };
    }

    // 7. General search fallback
    const searchTerms = cleanQuery.split(" ");
    const partialMatches = this.products.filter(p => 
      searchTerms.some(term => term.length > 3 && (
        p.name.toLowerCase().includes(term) || 
        p.activeIngredient.toLowerCase().includes(term) ||
        p.description.toLowerCase().includes(term)
      ))
    );

    if (partialMatches.length > 0) {
      return {
        text: "I found these relevant products matching your query in our catalog:",
        matchedProducts: partialMatches
      };
    }

    // 8. Fallback response
    return {
      text: "I'm not sure I fully understood. I can check stock, dosage, or pricing for products in our database (like Paracetamol, Ibuprofen, Zyrtec, Lipitor, Amlodipine). Try asking: <i>'Do you have allergy medicines?'</i>",
      matchedProducts: []
    };
  }

  // HELPER METHODS FOR NLP MATCHING
  matchesAny(text, keywords) {
    return keywords.some(k => text.includes(k));
  }

  findProductMatch(query) {
    let translatedQuery = query;
    const translationMap = {
      // Paracetamol variations
      "पेरासिटामोल": "paracetamol",
      "पेरासिटामॉल": "paracetamol",
      "पैरासिटामोल": "paracetamol",
      "पैरासिटामॉल": "paracetamol",
      
      // Ibuprofen variations
      "आइबुप्रोफेन": "ibuprofen",
      "आइबूप्रोफेन": "ibuprofen",
      "इबूप्रोफेन": "ibuprofen",
      "इबुप्रोफेन": "ibuprofen",
      "आईबूप्रोफेन": "ibuprofen",
      "आईबुप्रोफेन": "ibuprofen",
      "इब्युप्रोफेन": "ibuprofen",
      "आइब्युप्रोफेन": "ibuprofen",
      
      // Cetirizine variations
      "सिटिजन": "cetirizine",
      "सिटीजन": "cetirizine",
      "सेटिरिजिन": "cetirizine",
      "सेटी्रीजीन": "cetirizine",
      "सिट्रीजीन": "cetirizine",
      "सिट्रिजिन": "cetirizine",
      "सेट्रीजीन": "cetirizine",
      "ज़ीरटेक": "zyrtec",
      "जिरटेक": "zyrtec",
      
      // Loratadine variations
      "लोराटाडिन": "loratadine",
      "लोराटाडीन": "loratadine",
      "लाराटाडिन": "loratadine",
      "क्लैरिटिन": "claritin",
      "क्लेरिटिन": "claritin",
      
      // Vitamin C & Omega 3
      "विटामिन": "vitamin c",
      "ओमेगा": "omega-3",
      "फिश ऑयल": "fish oil",
      
      // Atorvastatin & Amlodipine
      "लिपिटर": "lipitor",
      "अटोर्वास्टेटिन": "atorvastatin",
      "अटोर्वास्टैटिन": "atorvastatin",
      "एटोरवास्टेटिन": "atorvastatin",
      "एटोरवास्टैटिन": "atorvastatin",
      "अम्लोडिपाइन": "amlodipine",
      "एम्लोडिपाइन": "amlodipine",
      
      // Amoxicillin
      "एमोक्सिसिलिन": "amoxicillin",
      "एमोक्सिसिलीन": "amoxicillin",
      "अमोक्सिसिलिन": "amoxicillin",
      "एमाक्सिसिलिन": "amoxicillin"
    };

    for (const [hindi, english] of Object.entries(translationMap)) {
      if (translatedQuery.includes(hindi)) {
        translatedQuery = translatedQuery.replace(new RegExp(hindi, "g"), english);
      }
    }

    return this.products.find(p => {
      const name = p.name.toLowerCase();
      const brand = p.brand.toLowerCase();
      
      const queryWords = translatedQuery.split(/[\s,]+/);
      return queryWords.some(word => 
        (word.length > 3 && (name.includes(word) || brand.includes(word))) ||
        name === word ||
        name.replace(" 500mg", "").replace(" 10mg", "").replace(" 400mg", "").replace(" 5mg", "") === word
      );
    });
  }

  findCategoryMatch(query) {
    const categories = ["pain relief", "allergy", "wellness", "prescription"];
    const match = categories.find(c => query.includes(c) || (c === "pain relief" && query.includes("pain")) || (c === "allergy" && query.includes("allerg")));
    if (match) {
      if (match === "pain relief") return "Pain Relief";
      if (match === "allergy") return "Allergy";
      if (match === "wellness") return "Wellness";
      if (match === "prescription") return "Prescription";
    }
    return null;
  }

  findSymptomMatch(query) {
    const matches = [];
    if (this.matchesAny(query, ["fever", "temperature", "cold", "body ache", "headache", "migraine", "pain", "toothache", "बुखार", "दर्द", "सिरदर्द", "जुकाम", "सर्दी"])) {
      matches.push(this.products.find(p => p.id === "prod-1")); // Paracetamol
      matches.push(this.products.find(p => p.id === "prod-2")); // Ibuprofen
    }
    if (this.matchesAny(query, ["sneezing", "runny nose", "allergy", "itchy", "hives", "dust", "pollen", "एलर्जी", "छींक", "खुजली"])) {
      matches.push(this.products.find(p => p.id === "prod-3")); // Cetirizine
      matches.push(this.products.find(p => p.id === "prod-4")); // Loratadine
    }
    if (this.matchesAny(query, ["immunity", "supplement", "vitamin", "fatigue", "tired", "थकान", "विटामिन", "कमजोरी"])) {
      matches.push(this.products.find(p => p.id === "prod-5")); // Vitamin C
    }
    if (this.matchesAny(query, ["joint", "heart", "cholesterol", "blood pressure", "hypertension", "दिल", "कोलेस्ट्रॉल", "ब्लड प्रेशर"])) {
      matches.push(this.products.find(p => p.id === "prod-6")); // Omega 3
      matches.push(this.products.find(p => p.id === "prod-7")); // Atorvastatin (Statin)
      matches.push(this.products.find(p => p.id === "prod-8")); // Amlodipine (BP)
    }
    if (this.matchesAny(query, ["infection", "throat infection", "pneumonia", "bacterial", "इंफेक्शन", "संक्रमण"])) {
      matches.push(this.products.find(p => p.id === "prod-9")); // Amoxicillin (Antibiotic)
    }
    return matches.filter(Boolean);
  }

  // SPEECH-TO-TEXT AND TEXT-TO-SPEECH API SERVICE METHODS

  /**
   * Speak response out loud using Web Speech Synthesis in English or Hindi.
   */
  speak(text, onStartCallback, onEndCallback) {
    if (!this.speechSynthesizer) return;
    this.stopSpeaking();

    const cleanText = text.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ');

    this.activeUtterance = new SpeechSynthesisUtterance(cleanText);
    this.activeUtterance.lang = this.lang; // Use selected language ('en-US' or 'hi-IN')
    
    // Choose appropriate voice
    const voices = this.speechSynthesizer.getVoices();
    let preferredVoice = null;
    
    if (this.lang.startsWith("hi")) {
      // Find Hindi voice
      preferredVoice = voices.find(v => v.lang.startsWith('hi') || v.name.includes('Hindi') || v.name.includes('Kalpana'));
    } else {
      // Find English voice
      preferredVoice = voices.find(v => v.lang.startsWith('en') && (v.name.includes('Google') || v.name.includes('Natural')));
    }

    if (preferredVoice) {
      this.activeUtterance.voice = preferredVoice;
    }
    
    this.activeUtterance.rate = 1.0;
    this.activeUtterance.pitch = 1.0;

    this.activeUtterance.onstart = () => {
      if (onStartCallback) onStartCallback();
    };

    this.activeUtterance.onend = () => {
      this.activeUtterance = null;
      if (onEndCallback) onEndCallback();
    };

    this.activeUtterance.onerror = () => {
      this.activeUtterance = null;
      if (onEndCallback) onEndCallback();
    };

    this.speechSynthesizer.speak(this.activeUtterance);
  }

  /**
   * Cancel active spoken output.
   */
  stopSpeaking() {
    if (this.speechSynthesizer && this.speechSynthesizer.speaking) {
      this.speechSynthesizer.cancel();
    }
  }

  /**
   * Initialize speech recognition engine for voice dictation.
   */
  initSpeechRecognition(onResultCallback, onEndCallback, onErrorCallback) {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      if (onErrorCallback) onErrorCallback("Web Speech Recognition is not supported in this browser.");
      return;
    }

    this.recognition = new SpeechRecognition();
    this.recognition.continuous = false;
    this.recognition.interimResults = false;
    this.recognition.lang = this.lang; // Speech language maps to selected language

    this.recognition.onstart = () => {
      this.isListening = true;
    };

    this.recognition.onresult = (event) => {
      const resultText = event.results[0][0].transcript;
      if (onResultCallback) onResultCallback(resultText);
    };

    this.recognition.onerror = (event) => {
      console.error("Speech Recognition Error:", event.error);
      if (onErrorCallback) onErrorCallback(event.error);
    };

    this.recognition.onend = () => {
      this.isListening = false;
      if (onEndCallback) onEndCallback();
    };
  }

  /**
   * Start listening to voice input.
   */
  startListening(onResultCallback, onEndCallback, onErrorCallback) {
    if (!this.recognition) {
      this.initSpeechRecognition(onResultCallback, onEndCallback, onErrorCallback);
    }
    if (this.recognition && !this.isListening) {
      // Force match language parameter in case it was toggled since initialization
      this.recognition.lang = this.lang; 
      this.recognition.start();
    }
  }

  /**
   * Stop listening.
   */
  stopListening() {
    if (this.recognition && this.isListening) {
      this.recognition.stop();
    }
  }

  /**
   * Performs a Levenshtein-based fuzzy match against English name, brand,
   * and all Hindi spelling/pronunciation variants, finding the best matches.
   */
  getFuzzyProductMatch(query) {
    const cleanQuery = query.toLowerCase().trim();
    
    // Detailed list of Hindi spellings & dictation transcriptions
    const hindiTerms = [
      // Paracetamol variations
      { term: "पेरासिटामोल", id: "prod-1" },
      { term: "पेरासिटामॉल", id: "prod-1" },
      { term: "पैरासिटामोल", id: "prod-1" },
      { term: "पैरासिटामॉल", id: "prod-1" },
      { term: "पेरा सिटामोल", id: "prod-1" },
      { term: "पैरा सिटामोल", id: "prod-1" },
      { term: "पेरा सिटामॉल", id: "prod-1" },
      { term: "पैरा सिटामॉल", id: "prod-1" },
      
      // Ibuprofen variations
      { term: "आइबूप्रोफेन", id: "prod-2" },
      { term: "इबूप्रोफेन", id: "prod-2" },
      { term: "आइबुप्रोफेन", id: "prod-2" },
      { term: "इबुप्रोफेन", id: "prod-2" },
      { term: "आईबूप्रोफेन", id: "prod-2" },
      { term: "आईबुप्रोफेन", id: "prod-2" },
      { term: "इब्युप्रोफेन", id: "prod-2" },
      { term: "आइब्युप्रोफेन", id: "prod-2" },
      { term: "आइबू प्रोफेन", id: "prod-2" },
      { term: "आइबु प्रोफेन", id: "prod-2" },
      { term: "इबू प्रोफेन", id: "prod-2" },
      { term: "इबु प्रोफेन", id: "prod-2" },
      
      // Cetirizine variations
      { term: "सिटिजन", id: "prod-3" },
      { term: "सिटीजन", id: "prod-3" },
      { term: "सिट्रीजीन", id: "prod-3" },
      { term: "सिट्रिजिन", id: "prod-3" },
      { term: "सेटिरिजिन", id: "prod-3" },
      { term: "ज़ीरटेक", id: "prod-3" },
      { term: "जिरटेक", id: "prod-3" },
      
      // Loratadine variations
      { term: "लोराटाडिन", id: "prod-4" },
      { term: "लोराटाडीन", id: "prod-4" },
      { term: "लोरातडिन", id: "prod-4" },
      { term: "लाराटाडिन", id: "prod-4" },
      { term: "लोरेटो डाइन", id: "prod-4" },
      { term: "लोरेटा डाइन", id: "prod-4" },
      { term: "लॉरेंट डाइन", id: "prod-4" },
      { term: "लोरेटोडाइन", id: "prod-4" },
      { term: "लोरेटाडाइन", id: "prod-4" },
      { term: "क्लैरिटिन", id: "prod-4" },
      { term: "क्लेरिटिन", id: "prod-4" },
      
      // Vitamin C & Omega 3
      { term: "विटामिन", id: "prod-5" },
      { term: "विटामिन सी", id: "prod-5" },
      { term: "ओमेगा", id: "prod-6" },
      { term: "ओमेगा 3", id: "prod-6" },
      { term: "फिश ऑयल", id: "prod-6" },
      { term: "फिश ऑइल", id: "prod-6" },
      
      // Atorvastatin & Amlodipine
      { term: "लिपिटर", id: "prod-7" },
      { term: "अटोर्वास्टेटिन", id: "prod-7" },
      { term: "अटोर्वास्टैटिन", id: "prod-7" },
      { term: "एटोरवास्टेटिन", id: "prod-7" },
      { term: "एटोरवास्टैटिन", id: "prod-7" },
      { term: "अम्लोडिपाइन", id: "prod-8" },
      { term: "एम्लोडिपाइन", id: "prod-8" },
      
      // Amoxicillin
      { term: "एमोक्सिसिलिन", id: "prod-9" },
      { term: "एमोक्सिसिलीन", id: "prod-9" },
      { term: "अमोक्सिसिलिन", id: "prod-9" },
      { term: "एमाक्सिसिलिन", id: "prod-9" }
    ];

    // 1. Scan for direct multi-word substring matches (e.g. "लोरेटो डाइन")
    for (const item of hindiTerms) {
      if (cleanQuery.includes(item.term)) {
        return this.products.find(p => p.id === item.id);
      }
    }
    
    // 2. Check exact matches next
    const exactMatch = this.findProductMatch(cleanQuery);
    if (exactMatch) return exactMatch;

    // 3. Split query into words to check fuzzy similarity
    const queryWords = cleanQuery.split(/[\s,]+/);

    let bestMatch = null;
    let highestScore = 0;
    const threshold = 0.60; // 60% similarity required

    for (const qWord of queryWords) {
      if (qWord.length <= 3) continue; // Skip very short noise words
      
      // A. Compare query word with our Hindi variations list
      for (const item of hindiTerms) {
        const score = this.calculateSimilarity(qWord, item.term);
        if (score > highestScore && score >= threshold) {
          highestScore = score;
          bestMatch = this.products.find(p => p.id === item.id);
        }
      }

      // B. Compare query word with English product names and brand names
      for (const p of this.products) {
        const cleanName = p.name.toLowerCase().replace(" 500mg", "").replace(" 10mg", "").replace(" 400mg", "").replace(" 5mg", "");
        const cleanBrand = p.brand.toLowerCase();
        
        // Match product name
        const nameScore = this.calculateSimilarity(qWord, cleanName);
        if (nameScore > highestScore && nameScore >= threshold) {
          highestScore = nameScore;
          bestMatch = p;
        }

        // Match brand name
        const brandScore = this.calculateSimilarity(qWord, cleanBrand);
        if (brandScore > highestScore && brandScore >= threshold) {
          highestScore = brandScore;
          bestMatch = p;
        }
      }
    }

    return bestMatch;
  }

  /**
   * Calculates similarity between s1 and s2 based on Levenshtein distance
   */
  calculateSimilarity(s1, s2) {
    const dist = this.levenshtein(s1, s2);
    const maxLen = Math.max(s1.length, s2.length);
    if (maxLen === 0) return 1;
    return 1 - (dist / maxLen);
  }

  /**
   * Computes standard edit distance between two strings
   */
  levenshtein(s1, s2) {
    const m = s1.length;
    const n = s2.length;
    const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
    
    for (let i = 0; i <= m; i++) dp[i][0] = i;
    for (let j = 0; j <= n; j++) dp[0][j] = j;
    
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        if (s1[i - 1] === s2[j - 1]) {
          dp[i][j] = dp[i - 1][j - 1];
        } else {
          dp[i][j] = Math.min(
            dp[i - 1][j] + 1,    // deletion
            dp[i][j - 1] + 1,    // insertion
            dp[i - 1][j - 1] + 1 // substitution
          );
        }
      }
    }
    return dp[m][n];
  }
}

// Export check
if (typeof module !== 'undefined' && module.exports) {
  module.exports = PharmaAssistant;
} else {
  window.PharmaAssistant = PharmaAssistant;
}
