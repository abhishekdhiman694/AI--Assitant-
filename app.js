/* ==========================================================================
   PharmaCare AI - Main Application Logic
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  // 1. Core State & Instantiations
  const assistant = new PharmaAssistant(window.products);
  let cart = {}; // maps productId -> quantity
  let currentCategory = "all";
  let searchQuery = "";
  let isVoiceOutputEnabled = true;
  let isPrescriptionUploaded = false;

  // 2. DOM Elements Cache
  const productsGrid = document.getElementById("products-grid");
  const dbTableBody = document.getElementById("db-table-body");
  const catalogSearch = document.getElementById("catalog-search");
  const filterBtns = document.querySelectorAll(".filter-btn");

  const cartToggleBtn = document.getElementById("cart-toggle-btn");
  const cartCloseBtn = document.getElementById("cart-close-btn");
  const cartDrawer = document.getElementById("cart-drawer");
  const cartItemsContainer = document.getElementById("cart-items-container");
  const cartCountBadge = document.getElementById("cart-count-badge");
  const cartSubtotal = document.getElementById("cart-subtotal");
  const cartShipping = document.getElementById("cart-shipping");
  const cartTotal = document.getElementById("cart-total");

  const checkoutBtn = document.getElementById("checkout-btn");
  const checkoutModal = document.getElementById("checkout-modal-overlay");
  const modalCloseBtn = document.getElementById("modal-close-btn");
  const rxUploadSection = document.getElementById("prescription-upload-section");
  const rxBox = document.getElementById("prescription-box");
  const rxFileInput = document.getElementById("prescription-file-input");
  const rxStatusText = document.getElementById("prescription-status-text");
  const simulateOrderBtn = document.getElementById("simulate-order-btn");

  const chatFabBtn = document.getElementById("chat-fab-btn");
  const chatWindowCard = document.getElementById("chat-window-card");
  const chatCloseCardBtn = document.getElementById("chat-close-card-btn");
  const chatMessages = document.getElementById("chat-messages");
  const chatUserInput = document.getElementById("chat-user-input");
  const chatSendBtn = document.getElementById("chat-send-btn");
  const micToggleBtn = document.getElementById("mic-toggle-btn");
  const voiceWaveform = document.getElementById("voice-waveform");
  const speakerToggleBtn = document.getElementById("speaker-toggle-btn");
  const suggestChips = document.querySelectorAll(".suggest-chip");
  const heroSpeakBtn = document.getElementById("hero-speak-btn");
  const chatLangSelect = document.getElementById("chat-lang-select");

  // 3. Render Catalog Grid
  function renderProducts() {
    productsGrid.innerHTML = "";
    
    // Filter by Category and Search query
    const filtered = window.products.filter(p => {
      const matchCat = currentCategory === "all" || p.category === currentCategory;
      const matchSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          p.brand.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          p.activeIngredient.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCat && matchSearch;
    });

    if (filtered.length === 0) {
      productsGrid.innerHTML = `
        <div style="grid-column: 1/-1; text-align: center; padding: 40px; color: var(--text-muted);">
          <p style="font-size: 16px;">No medications found matching your filters.</p>
        </div>
      `;
      return;
    }

    filtered.forEach(p => {
      const card = document.createElement("div");
      card.className = "product-card glassmorphism";
      
      const rxBadgeHtml = p.requiresPrescription ? `<span class="rx-badge">📄 Requires prescription</span>` : "";
      
      card.innerHTML = `
        <div>
          <div class="card-top">
            <span class="prod-icon">${p.imageIcon}</span>
            ${rxBadgeHtml}
          </div>
          <h3 class="prod-name">${p.name}</h3>
          <div class="prod-brand">${p.brand}</div>
          <p class="prod-desc">${p.description}</p>
          <div class="prod-details">
            <span class="detail-line"><strong>Active:</strong> ${p.activeIngredient}</span>
            <span class="detail-line"><strong>Stock:</strong> ${p.stock} units (${p.unit})</span>
          </div>
        </div>
        <div class="card-bottom">
          <span class="prod-price">$${p.price.toFixed(2)}</span>
          <button class="btn btn-primary add-to-cart-btn" data-id="${p.id}">
            Add to Cart
          </button>
        </div>
      `;
      
      // Bind event
      card.querySelector(".add-to-cart-btn").addEventListener("click", () => {
        addToCart(p.id);
      });

      productsGrid.appendChild(card);
    });
  }

  // 4. Render Database Dashboard Table
  function renderDatabaseTable() {
    dbTableBody.innerHTML = "";
    window.products.forEach(p => {
      const row = document.createElement("tr");
      const rxPill = p.requiresPrescription 
        ? `<span class="pill pill-yellow">Prescription (Rx)</span>` 
        : `<span class="pill pill-green">Over-the-Counter</span>`;
        
      row.innerHTML = `
        <td><code>${p.id}</code></td>
        <td style="font-weight: 700; color: #fff;">${p.name}</td>
        <td>${p.category}</td>
        <td>$${p.price.toFixed(2)}</td>
        <td>${p.stock}</td>
        <td>${rxPill}</td>
        <td>${p.activeIngredient}</td>
      `;
      dbTableBody.appendChild(row);
    });
  }

  // 5. E-Commerce Cart Logic
  function addToCart(productId, qty = 1) {
    const product = window.products.find(p => p.id === productId);
    if (!product) return;

    if (cart[productId]) {
      if (cart[productId] + qty > product.stock) {
        alert(`Sorry, only ${product.stock} units of ${product.name} are available.`);
        return;
      }
      cart[productId] += qty;
    } else {
      if (qty > product.stock) {
        alert(`Sorry, only ${product.stock} units are in stock.`);
        return;
      }
      cart[productId] = qty;
    }

    renderCart();
    
    // Animate badge
    cartCountBadge.classList.add("pulse");
    setTimeout(() => cartCountBadge.classList.remove("pulse"), 500);
  }

  function updateCartQty(productId, delta) {
    if (!cart[productId]) return;
    const product = window.products.find(p => p.id === productId);
    
    if (cart[productId] + delta <= 0) {
      delete cart[productId];
    } else {
      if (cart[productId] + delta > product.stock) {
        alert(`Sorry, only ${product.stock} units are in stock.`);
        return;
      }
      cart[productId] += delta;
    }
    renderCart();
  }

  function removeFromCart(productId) {
    delete cart[productId];
    renderCart();
  }

  function renderCart() {
    cartItemsContainer.innerHTML = "";
    let subtotal = 0;
    let itemCount = 0;

    const cartIds = Object.keys(cart);

    if (cartIds.length === 0) {
      cartItemsContainer.innerHTML = `
        <div class="empty-cart-message">
          <p style="font-size: 28px; margin-bottom: 8px;">🛒</p>
          <p>Your cart is empty.</p>
        </div>
      `;
    } else {
      cartIds.forEach(id => {
        const p = window.products.find(prod => prod.id === id);
        const qty = cart[id];
        const itemSum = p.price * qty;
        subtotal += itemSum;
        itemCount += qty;

        const rxPill = p.requiresPrescription ? `<span style="font-size: 10px; color: var(--warning); display: block; margin-top: 2px;">📄 Rx Prescription Required</span>` : "";

        const itemDiv = document.createElement("div");
        itemDiv.className = "cart-item";
        itemDiv.innerHTML = `
          <div class="cart-item-icon">${p.imageIcon}</div>
          <div class="cart-item-details">
            <h4 class="cart-item-name">${p.name}</h4>
            <span class="cart-item-price">$${p.price.toFixed(2)}</span>
            ${rxPill}
            <div class="cart-item-qty">
              <button class="qty-btn dec-qty-btn">-</button>
              <span class="qty-val">${qty}</span>
              <button class="qty-btn inc-qty-btn">+</button>
            </div>
          </div>
          <button class="cart-item-remove" aria-label="Remove item">✕</button>
        `;

        itemDiv.querySelector(".dec-qty-btn").addEventListener("click", () => updateCartQty(p.id, -1));
        itemDiv.querySelector(".inc-qty-btn").addEventListener("click", () => updateCartQty(p.id, 1));
        itemDiv.querySelector(".cart-item-remove").addEventListener("click", () => removeFromCart(p.id));

        cartItemsContainer.appendChild(itemDiv);
      });
    }

    // Update Totals
    const shipping = subtotal > 0 ? (subtotal > 30 ? 0 : 4.99) : 0;
    const total = subtotal + shipping;

    cartCountBadge.textContent = itemCount;
    cartSubtotal.textContent = `$${subtotal.toFixed(2)}`;
    cartShipping.textContent = shipping === 0 ? "FREE" : `$${shipping.toFixed(2)}`;
    cartTotal.textContent = `$${total.toFixed(2)}`;
  }

  // 6. Checkout Process Simulation
  checkoutBtn.addEventListener("click", () => {
    if (Object.keys(cart).length === 0) {
      alert("Your cart is empty. Add items to cart before checkout!");
      return;
    }

    // Check if any cart item requires prescription
    const hasRxItem = Object.keys(cart).some(id => {
      const p = window.products.find(prod => prod.id === id);
      return p.requiresPrescription;
    });

    if (hasRxItem) {
      rxUploadSection.style.display = "block";
      isPrescriptionUploaded = false;
      rxStatusText.textContent = "Click to upload prescription photo";
      rxStatusText.style.color = "var(--primary)";
    } else {
      rxUploadSection.style.display = "none";
      isPrescriptionUploaded = true; // Auto-pass
    }

    cartDrawer.classList.remove("open");
    checkoutModal.classList.add("active");
  });

  // Mock prescription upload click
  rxBox.addEventListener("click", () => {
    rxFileInput.click();
  });

  rxFileInput.addEventListener("change", (e) => {
    if (e.target.files.length > 0) {
      isPrescriptionUploaded = true;
      rxStatusText.textContent = `✓ Prescription Attached: ${e.target.files[0].name}`;
      rxStatusText.style.color = "var(--accent)";
    }
  });

  simulateOrderBtn.addEventListener("click", () => {
    if (!isPrescriptionUploaded) {
      alert("A valid medical prescription upload is required to complete checkout for Rx items!");
      return;
    }

    simulateOrderBtn.disabled = true;
    simulateOrderBtn.textContent = "Processing Payment & Order...";

    setTimeout(() => {
      alert("Order simulation successful! Thank you for purchasing from PharmaCare AI.");
      cart = {};
      renderCart();
      checkoutModal.classList.remove("active");
      simulateOrderBtn.disabled = false;
      simulateOrderBtn.textContent = "Submit Order Request";
    }, 1500);
  });

  modalCloseBtn.addEventListener("click", () => checkoutModal.classList.remove("active"));
  checkoutModal.addEventListener("click", (e) => {
    if (e.target === checkoutModal) checkoutModal.classList.remove("active");
  });

  // 7. Interactive Chat UI Handlers
  chatFabBtn.addEventListener("click", () => {
    chatWindowCard.classList.toggle("open");
    chatFabBtn.classList.toggle("active");
    if (chatWindowCard.classList.contains("open")) {
      chatUserInput.focus();
    }
  });

  chatCloseCardBtn.addEventListener("click", () => {
    chatWindowCard.classList.remove("open");
    chatFabBtn.classList.remove("active");
  });

  // Add Message Bubbles to Log view
  function addMessage(text, sender, productsMatched = []) {
    const bubble = document.createElement("div");
    bubble.className = `msg-bubble ${sender}`;
    bubble.innerHTML = text;

    // Render embedded product cards if matched
    if (productsMatched.length > 0) {
      productsMatched.forEach(p => {
        const embedDiv = document.createElement("div");
        embedDiv.className = "chat-product-embed";
        embedDiv.innerHTML = `
          <div class="embed-info">
            <span class="embed-icon">${p.imageIcon}</span>
            <div class="embed-details">
              <h5>${p.name}</h5>
              <span>$${p.price.toFixed(2)}</span>
            </div>
          </div>
          <button class="btn btn-primary btn-embed-add" data-id="${p.id}">
            Add
          </button>
        `;

        embedDiv.querySelector(".btn-embed-add").addEventListener("click", () => {
          addToCart(p.id);
          addMessage(`Added <b>${p.name}</b> to your cart.`, "bot");
        });

        bubble.appendChild(embedDiv);
      });
    }

    chatMessages.appendChild(bubble);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  // Show simulated assistant loading state
  function showTypingIndicator() {
    const indicator = document.createElement("div");
    indicator.className = "typing-bubble";
    indicator.id = "chat-typing-indicator";
    indicator.innerHTML = `
      <div class="typing-dot"></div>
      <div class="typing-dot"></div>
      <div class="typing-dot"></div>
    `;
    chatMessages.appendChild(indicator);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  function removeTypingIndicator() {
    const indicator = document.getElementById("chat-typing-indicator");
    if (indicator) indicator.remove();
  }

  // Handle Query Submission
  async function handleUserQuery(queryText) {
    if (!queryText.trim()) return;

    // Add user question
    addMessage(queryText, "user");
    chatUserInput.value = "";
    
    // Stop any speaking instantly
    assistant.stopSpeaking();

    // Show loading typing animation
    showTypingIndicator();

    // Get response from AI Engine
    const response = await assistant.getResponse(queryText);

    // Simulate thinking delay
    setTimeout(() => {
      removeTypingIndicator();
      addMessage(response.text, "bot", response.matchedProducts);

      // Trigger Speech synthesis if enabled
      if (isVoiceOutputEnabled) {
        assistant.speak(response.text);
      }
    }, 700);
  }

  // Triggering text queries from inputs
  chatSendBtn.addEventListener("click", () => {
    handleUserQuery(chatUserInput.value);
  });

  chatUserInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      handleUserQuery(chatUserInput.value);
    }
  });

  // Suggestion action chips
  suggestChips.forEach(chip => {
    chip.addEventListener("click", () => {
      handleUserQuery(chip.dataset.query);
    });
  });

  // Hero chips click
  document.querySelectorAll(".hero-prompt-chip").forEach(chip => {
    chip.addEventListener("click", () => {
      // Open chatbot window
      chatWindowCard.classList.add("open");
      chatFabBtn.classList.add("active");
      handleUserQuery(chip.dataset.prompt);
    });
  });

  // 8. Voice Recognition (Speech-to-Text) Controller
  let micActive = false;

  function onSpeechResult(text) {
    chatUserInput.value = text;
    handleUserQuery(text);
  }

  function onSpeechEnd() {
    micActive = false;
    voiceWaveform.classList.remove("active");
    chatUserInput.style.display = "block";
    micToggleBtn.classList.remove("active");
  }

  function onSpeechError(err) {
    console.error("Speech Recognition Error:", err);
    let userMessage = "";
    let hindiMessage = "";

    if (err === "not-allowed" || err === "permission-denied" || err === "service-not-allowed") {
      userMessage = "<b>Microphone Access Blocked:</b> Please allow microphone permissions in your browser settings. <br><br>💡 <i>Tip: If you opened this from WhatsApp, Telegram, or Facebook, tap the three dots or share icon and select <b>'Open in Safari'</b> or <b>'Open in Chrome'</b>. In-app webviews completely block voice microphone access!</i>";
      hindiMessage = "<b>माइक्रोफ़ोन एक्सेस ब्लॉक है:</b> कृपया अपने ब्राउज़र में माइक्रोफ़ोन अनुमति चालू करें। <br><br>💡 <i>सुझाव: यदि आपने इसे व्हाट्सएप या टेलीग्राम से खोला है, तो ऊपर कोने में तीन डॉट्स या शेयर बटन पर क्लिक करके <b>'Open in Safari'</b> या <b>'Open in Chrome'</b> चुनें। इन-ऐप ब्राउज़र वॉयस इनपुट को ब्लॉक करते हैं!</i>";
    } else if (err === "no-speech") {
      userMessage = "I couldn't hear anything. Please try speaking closer to your microphone.";
      hindiMessage = "मुझे कोई आवाज़ नहीं सुनाई दी। कृपया माइक्रोफ़ोन के थोड़ा पास आकर बोलें।";
    } else if (err === "audio-capture") {
      userMessage = "No microphone was detected. Please connect a microphone and try again.";
      hindiMessage = "कोई माइक्रोफ़ोन नहीं मिला। कृपया माइक्रोफ़ोन कनेक्ट करें और फिर से प्रयास करें।";
    } else {
      userMessage = `Speech Recognition Error (${err}). Please try typing your question in the box below!`;
      hindiMessage = `आवाज़ पहचान त्रुटि (${err})। कृपया नीचे दिए गए बॉक्स में अपना प्रश्न टाइप करके पूछें!`;
    }

    const isHindi = chatLangSelect.value === "hi-IN";
    addMessage(isHindi ? hindiMessage : userMessage, "bot");
    
    if (isVoiceOutputEnabled) {
      assistant.speak(isHindi ? "माइक्रोफ़ोन अनुमति समस्या" : "Microphone permission error");
    }
    
    onSpeechEnd();
  }

  micToggleBtn.addEventListener("click", () => {
    if (!micActive) {
      micActive = true;
      voiceWaveform.classList.add("active");
      chatUserInput.style.display = "none";
      micToggleBtn.classList.add("active");
      
      assistant.startListening(
        onSpeechResult,
        onSpeechEnd,
        onSpeechError
      );
    } else {
      assistant.stopListening();
      onSpeechEnd();
    }
  });

  // Hero click mic search
  heroSpeakBtn.addEventListener("click", () => {
    chatWindowCard.classList.add("open");
    chatFabBtn.classList.add("active");
    
    // Simulate mic button click inside card
    micToggleBtn.click();
  });

  // 9. Voice Synthesis Output (Text-to-Speech) Toggle
  speakerToggleBtn.addEventListener("click", () => {
    isVoiceOutputEnabled = !isVoiceOutputEnabled;
    speakerToggleBtn.classList.toggle("active", isVoiceOutputEnabled);
    if (!isVoiceOutputEnabled) {
      assistant.stopSpeaking();
    }
  });

  // Language Selection Dropdown change
  chatLangSelect.addEventListener("change", (e) => {
    assistant.setLanguage(e.target.value);
    
    // Welcome message in selected language
    if (e.target.value === "hi-IN") {
      addMessage("नमस्ते! मैं फार्माकेयर वॉयस एआई हूं। मैं आपकी सहायता कैसे कर सकता हूं?", "bot");
      if (isVoiceOutputEnabled) {
        assistant.speak("नमस्ते! मैं फार्माकेयर वॉयस एआई हूं। मैं आपकी सहायता कैसे कर सकता हूं?");
      }
    } else {
      addMessage("Hi! I am PharmaCare Voice AI. How can I help you?", "bot");
      if (isVoiceOutputEnabled) {
        assistant.speak("Hi! I am PharmaCare Voice AI. How can I help you?");
      }
    }
  });

  // 10. Drawer Open/Close Hooks
  cartToggleBtn.addEventListener("click", () => {
    cartDrawer.classList.add("open");
  });

  cartCloseBtn.addEventListener("click", () => {
    cartDrawer.classList.remove("open");
  });

  // Filters setup
  filterBtns.forEach(btn => {
    btn.addEventListener("click", (e) => {
      filterBtns.forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      currentCategory = btn.dataset.category;
      renderProducts();
    });
  });

  // Search input setup
  catalogSearch.addEventListener("input", (e) => {
    searchQuery = e.target.value;
    renderProducts();
  });

  // Initial Load calls
  renderProducts();
  renderDatabaseTable();
  renderCart();
});
