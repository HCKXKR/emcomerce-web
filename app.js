// --- Product Database with Premium Image Assets ---
const PRODUCTS = [
  {
    id: 1,
    name: "Lumina Fern",
    price: 45.00,
    category: "Bioluminescent",
    description: "Lush fern engineered to emit a rich, emerald-green glow in the dark.",
    glowColor: "#00ff66",
    light: "LOW / INDIRECT",
    water: "WEEKLY (MODERATE)",
    lumens: "450 lm (GREEN)",
    image: "assets/lumina_fern.png"
  },
  {
    id: 2,
    name: "Aura Orchid",
    price: 55.00,
    category: "Bioluminescent",
    description: "Elegant orchid with petals that fluoresce a soothing, ambient cyan-blue.",
    glowColor: "#00f0ff",
    light: "MEDIUM FILTERED",
    water: "WEEKLY (MODERATE)",
    lumens: "520 lm (CYAN)",
    image: "assets/aura_orchid.png"
  },
  {
    id: 3,
    name: "CytoLily",
    price: 49.00,
    category: "Bioluminescent",
    description: "A peace lily that glows with a warm, gentle amber light, acting as a natural nightlight.",
    glowColor: "#ffb700",
    light: "LOW LIGHT",
    water: "WEEKLY (MODERATE)",
    lumens: "380 lm (AMBER)",
    image: "assets/cyto_lily.png"
  },
  {
    id: 4,
    name: "TerraPulse Planter",
    price: 39.00,
    category: "Smart Planter",
    description: "Sleek smart planter equipped with advanced soil moisture, light, and temperature sensors.",
    glowColor: "#00f0ff",
    light: "ANY ENVIRONMENT",
    water: "INTELLIGENT SELF-WATER",
    lumens: "N/A (ACTIVE SENSORS)",
    image: "assets/terrapulse_planter.png"
  },
  {
    id: 5,
    name: "MycoGlow Terrarium",
    price: 65.00,
    category: "Bioluminescent",
    description: "Self-contained glass dome housing vibrant, glowing neon-pink mushrooms and rich forest moss.",
    glowColor: "#ff007f",
    light: "LOW LIGHT / SHADE",
    water: "MONTHLY (MINIMAL)",
    lumens: "350 lm (PINK)",
    image: "assets/mycoglow_terrarium.png"
  }
];

// --- Audio Engine (Web Audio API Synthesizer) ---
let audioCtx = null;
let ambientOsc = null;
let ambientGain = null;
let isAudioEnabled = false;

function initAudioContext() {
  if (audioCtx) return;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  audioCtx = new AudioContext();
}

function playBeep(freq = 600, duration = 0.08, type = 'sine', volume = 0.04) {
  if (!isAudioEnabled) return;
  initAudioContext();
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  
  osc.type = type;
  osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
  
  gain.gain.setValueAtTime(volume, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
  
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  
  osc.start();
  osc.stop(audioCtx.currentTime + duration);
}

function playChime() {
  if (!isAudioEnabled) return;
  const notes = [261.63, 329.63, 392.00, 523.25]; // C4, E4, G4, C5
  notes.forEach((freq, idx) => {
    setTimeout(() => {
      playBeep(freq, 0.4, 'sine', 0.03);
    }, idx * 100);
  });
}

function playSweep() {
  if (!isAudioEnabled) return;
  initAudioContext();
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(150, audioCtx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(700, audioCtx.currentTime + 0.35);
  
  gain.gain.setValueAtTime(0.04, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.35);
  
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  
  osc.start();
  osc.stop(audioCtx.currentTime + 0.35);
}

function startAmbientHum() {
  if (!isAudioEnabled) return;
  initAudioContext();
  if (ambientOsc) return;

  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }

  ambientOsc = audioCtx.createOscillator();
  ambientGain = audioCtx.createGain();

  ambientOsc.type = 'sine';
  ambientOsc.frequency.setValueAtTime(60, audioCtx.currentTime); // 60Hz mains hum / space-y drone

  // Add LFO to the hum for a pulsing effect
  const lfo = audioCtx.createOscillator();
  const lfoGain = audioCtx.createGain();
  lfo.frequency.value = 0.4; // 0.4Hz
  lfoGain.gain.value = 3.0; // +/- 3Hz
  lfo.connect(lfoGain);
  lfoGain.connect(ambientOsc.frequency);

  ambientGain.gain.setValueAtTime(0, audioCtx.currentTime);
  ambientGain.gain.linearRampToValueAtTime(0.03, audioCtx.currentTime + 1.5);

  ambientOsc.connect(ambientGain);
  ambientGain.connect(audioCtx.destination);

  lfo.start();
  ambientOsc.start();
}

function stopAmbientHum() {
  if (ambientOsc) {
    try {
      ambientGain.gain.setValueAtTime(ambientGain.gain.value, audioCtx.currentTime);
      ambientGain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.5);
      const tempOsc = ambientOsc;
      setTimeout(() => {
        try { tempOsc.stop(); } catch(e) {}
      }, 600);
    } catch(e) {}
  }
  ambientOsc = null;
  ambientGain = null;
}

// --- Application State ---
let cart = [];
let activeIndex = 0;
let currentRotation = 0;
let isDayMode = false;
let userAnswers = {};

// Customization parameters for the currently active item
let activeCustomGlow = null; 
let activeCustomAlloy = 'slate'; 

// --- Initialize App ---
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  setupCarousel();
  initCart();
  initQuiz();
  setupCustomizer();
  startTelemetrySim();
  setupSoundHovers();
  initAudioToggle();

  addLog("System initialized. Quantum bio-matrix loaded.");
  lucide.createIcons();
});

// Audio Toggle Button
function initAudioToggle() {
  const audioBtn = document.getElementById('audio-toggle');
  const audioStatus = document.getElementById('audio-status');
  const audioWave = document.getElementById('audio-wave');

  audioBtn.addEventListener('click', () => {
    isAudioEnabled = !isAudioEnabled;
    if (isAudioEnabled) {
      initAudioContext();
      audioStatus.textContent = 'ON';
      audioStatus.classList.add('neon-green');
      audioWave.style.display = 'inline-flex';
      playSweep();
      if (!isDayMode) {
        startAmbientHum();
      }
    } else {
      audioStatus.textContent = 'OFF';
      audioStatus.classList.remove('neon-green');
      audioWave.style.display = 'none';
      stopAmbientHum();
    }
  });
}

// Attach hover sound to interactable items
function setupSoundHovers() {
  const hoverSelector = '.btn, .mode-btn, .btn-quiz-opt, .nav-arrow, .opt-btn, .color-dot, .btn-qty, .btn-remove';
  
  document.addEventListener('mouseenter', (e) => {
    if (e.target.matches && e.target.matches(hoverSelector)) {
      playBeep(900, 0.02, 'sine', 0.02);
    }
  }, true);
}

// --- Theme Management ---
function initTheme() {
  const body = document.body;
  const toggleBtn = document.getElementById('theme-toggle');
  const statusLbl = document.getElementById('mode-status');

  // Start in dark mode (Nightglow is the default)
  body.classList.remove('daylight-mode');
  statusLbl.textContent = 'NIGHTGLOW';
  statusLbl.className = 'mode-value neon-green';

  toggleBtn.addEventListener('click', () => {
    isDayMode = !isDayMode;
    playSweep();
    if (isDayMode) {
      body.classList.add('daylight-mode');
      statusLbl.textContent = 'DAYLIGHT';
      statusLbl.classList.remove('neon-green');
      stopAmbientHum();
      addLog("Sensors detecting high ambient light. Entering Daylight mode.");
    } else {
      body.classList.remove('daylight-mode');
      statusLbl.textContent = 'NIGHTGLOW';
      statusLbl.classList.add('neon-green');
      if (isAudioEnabled) {
        startAmbientHum();
      }
      addLog("Ambient lux levels drop below 10%. Activating bioluminescent grids.");
    }
  });
}

// --- 3D Carousel Setup & Controls with Dragging ---
function setupCarousel() {
  const stage = document.getElementById('carousel-stage');
  const container = document.querySelector('.carousel-container');
  const total = PRODUCTS.length;
  const angleUnit = 360 / total;

  let isDragging = false;
  let wasDragged = false;
  let startX = 0;
  let dragRotation = 0;

  // Render items onto the 3D ring
  PRODUCTS.forEach((product, index) => {
    const item = document.createElement('div');
    item.className = 'carousel-item';
    if (index === 0) item.classList.add('active');
    
    // Position on a circle
    const rotateY = angleUnit * index;
    const translateZ = 280; // distance from center of cylinder
    item.style.transform = `rotateY(${rotateY}deg) translateZ(${translateZ}px)`;
    item.style.setProperty('--plant-glow-color', product.glowColor);
    
    item.innerHTML = `
      <div class="dome-chamber">
        <div class="dome-glass"></div>
        <div class="dome-platform"></div>
        <div class="dome-particles">
          <span class="p-dot" style="--d: 1.2s; --l: 15%;"></span>
          <span class="p-dot" style="--d: 0.8s; --l: 45%;"></span>
          <span class="p-dot" style="--d: 2.2s; --l: 75%;"></span>
          <span class="p-dot" style="--d: 1.6s; --l: 30%;"></span>
          <span class="p-dot" style="--d: 2.8s; --l: 60%;"></span>
        </div>
        <img src="${product.image}" class="dome-img" alt="${product.name}" />
      </div>
      <div class="dome-pedestal"></div>
      <div class="carousel-item-title">${product.name}</div>
    `;

    item.addEventListener('click', (e) => {
      // Prevent clicking item from changing index if dragging was occurring
      if (wasDragged) return;
      navigateTo(index);
    });

    stage.appendChild(item);
  });

  const getEventX = (e) => e.touches ? e.touches[0].clientX : e.clientX;

  const dragStart = (e) => {
    isDragging = true;
    wasDragged = false;
    startX = getEventX(e);
    dragRotation = currentRotation;
    stage.style.transition = 'none'; // Disable transition during drag
  };

  const dragMove = (e) => {
    if (!isDragging) return;
    const currentX = getEventX(e);
    const deltaX = currentX - startX;
    if (Math.abs(deltaX) > 6) {
      wasDragged = true;
    }
    // Map pixels to rotation degrees
    const rotationFactor = 0.25; 
    currentRotation = dragRotation - (deltaX * rotationFactor);
    stage.style.transform = `rotateY(${currentRotation}deg)`;
  };

  const dragEnd = () => {
    if (!isDragging) return;
    isDragging = false;
    
    // Clear wasDragged on a slight delay so the immediate click event can check it
    setTimeout(() => {
      wasDragged = false;
    }, 80);

    stage.style.transition = 'transform 0.8s cubic-bezier(0.2, 0.8, 0.2, 1.0)';
    
    // Snap to nearest 72-degree angle
    const angleUnit = 360 / total;
    const index = Math.round(currentRotation / angleUnit);
    currentRotation = index * angleUnit;
    stage.style.transform = `rotateY(${currentRotation}deg)`;
    
    // Calculate new active index
    let newIndex = index % total;
    if (newIndex < 0) newIndex += total;
    
    activeIndex = newIndex;
    updateSelectedDetails();
    playBeep(450, 0.05, 'triangle');
  };

  // Attach mouse listeners
  container.addEventListener('mousedown', dragStart);
  window.addEventListener('mousemove', dragMove);
  window.addEventListener('mouseup', dragEnd);

  // Attach touch listeners for mobile
  container.addEventListener('touchstart', dragStart, { passive: true });
  window.addEventListener('touchmove', dragMove, { passive: true });
  window.addEventListener('touchend', dragEnd);

  updateSelectedDetails();

  document.getElementById('prev-btn').addEventListener('click', () => {
    navigateCarousel(-1);
  });

  document.getElementById('next-btn').addEventListener('click', () => {
    navigateCarousel(1);
  });
}

function navigateCarousel(direction) {
  const total = PRODUCTS.length;
  activeIndex = (activeIndex + direction + total) % total;
  currentRotation -= direction * (360 / total);
  
  const stage = document.getElementById('carousel-stage');
  stage.style.transition = 'transform 0.8s cubic-bezier(0.2, 0.8, 0.2, 1.0)';
  stage.style.transform = `rotateY(${currentRotation}deg)`;

  playBeep(500, 0.06, 'triangle');
  updateSelectedDetails();
}

function navigateTo(index) {
  const total = PRODUCTS.length;
  const diff = index - activeIndex;
  if (diff === 0) return;
  navigateCarousel(diff);
}

function updateSelectedDetails() {
  const items = document.querySelectorAll('.carousel-item');
  items.forEach((item, idx) => {
    if (idx === activeIndex) {
      item.classList.add('active');
    } else {
      item.classList.remove('active');
    }
  });

  const product = PRODUCTS[activeIndex];
  const titleEl = document.getElementById('active-title');
  
  titleEl.textContent = product.name;
  titleEl.setAttribute('data-text', product.name);
  document.getElementById('active-price').textContent = `$${product.price.toFixed(2)}`;
  document.getElementById('active-desc').textContent = product.description;

  document.getElementById('spec-light').textContent = product.light;
  document.getElementById('spec-water').textContent = product.water;
  document.getElementById('spec-lumens').textContent = product.lumens;

  document.getElementById('carousel-indicator').textContent = `${activeIndex + 1} / ${PRODUCTS.length}`;
  
  // Restore customizer settings if previously customized, otherwise use defaults
  activeCustomGlow = product.customGlow || product.glowColor;
  activeCustomAlloy = product.customAlloy || 'slate';
  
  // Render customizer color options
  renderCustomizerUI();
  applyCustomizations();

  addLog(`Focused bio-signature: ${product.name}`);
}

// --- Product Customizer Logic ---
function renderCustomizerUI() {
  const spectrumContainer = document.getElementById('spectrum-select');
  spectrumContainer.innerHTML = '';

  // 5 glow colors
  const colors = [
    { name: 'Emerald', value: '#00ff66' },
    { name: 'Cyan', value: '#00f0ff' },
    { name: 'Amber', value: '#ffb700' },
    { name: 'Quantum Pink', value: '#ff007f' },
    { name: 'Cobalt', value: '#3b82f6' }
  ];

  colors.forEach(color => {
    const dot = document.createElement('button');
    dot.className = 'color-dot';
    dot.style.backgroundColor = color.value;
    dot.style.color = color.value;
    dot.title = color.name;
    if (color.value === activeCustomGlow) {
      dot.classList.add('active');
    }

    dot.addEventListener('click', () => {
      document.querySelectorAll('.color-dot').forEach(d => d.classList.remove('active'));
      dot.classList.add('active');
      activeCustomGlow = color.value;
      applyCustomizations();
      playBeep(700, 0.05, 'sine');
      addLog(`Spectrum modulation: ${color.name} wavelength active.`);
    });

    spectrumContainer.appendChild(dot);
  });

  // Set active alloy button state
  document.querySelectorAll('#alloy-select .opt-btn').forEach(btn => {
    if (btn.dataset.alloy === activeCustomAlloy) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });
}

function setupCustomizer() {
  const alloySelect = document.getElementById('alloy-select');
  alloySelect.addEventListener('click', (e) => {
    const btn = e.target.closest('.opt-btn');
    if (!btn) return;

    document.querySelectorAll('#alloy-select .opt-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    activeCustomAlloy = btn.dataset.alloy;
    applyCustomizations();
    playBeep(650, 0.05, 'sine');
    addLog(`Containment structural alloy shifted to ${activeCustomAlloy.toUpperCase()}.`);
  });
}

const HUE_ANGLES = {
  '#00ff66': 120,    // Emerald (Green base)
  '#00f0ff': 180,    // Cyan
  '#ffb700': 40,     // Amber
  '#ff007f': 330,    // Pink
  '#3b82f6': 220     // Cobalt
};

function getRelativeHueShift(defaultGlow, targetGlow) {
  const defaultAngle = HUE_ANGLES[defaultGlow] || 120;
  const targetAngle = HUE_ANGLES[targetGlow] || 120;
  let shift = targetAngle - defaultAngle;
  if (shift < 0) shift += 360;
  return shift;
}

function applyCustomizations() {
  const activeItem = document.querySelector('.carousel-item.active');
  const product = PRODUCTS[activeIndex];
  if (!product) return;

  // Save choices to in-memory product db
  product.customGlow = activeCustomGlow;
  product.customAlloy = activeCustomAlloy;

  if (activeItem) {
    activeItem.style.setProperty('--plant-glow-color', activeCustomGlow);
  }

  // Get colors from selected alloy
  const activeAlloyBtn = document.querySelector('#alloy-select .opt-btn.active');
  const color1 = activeAlloyBtn ? activeAlloyBtn.dataset.color1 : '#1e293b';
  const color2 = activeAlloyBtn ? activeAlloyBtn.dataset.color2 : '#0f172a';

  // Apply to active pedestal
  if (activeItem) {
    const pedestal = activeItem.querySelector('.dome-pedestal');
    if (pedestal) {
      pedestal.style.background = `linear-gradient(90deg, ${color1} 0%, ${color2} 50%, ${color1} 100%)`;
      pedestal.style.borderColor = activeCustomGlow;
    }
    
    // Apply relative hue-rotate filter to the dome plant photo
    const domeImg = activeItem.querySelector('.dome-img');
    if (domeImg) {
      const shift = getRelativeHueShift(product.glowColor, activeCustomGlow);
      domeImg.style.filter = `hue-rotate(${shift}deg) saturate(1.1) brightness(1.05)`;
    }
  }

  // Update text label color of price
  document.getElementById('active-price').style.color = activeCustomGlow;
  document.getElementById('active-price').style.textShadow = `0 0 10px ${activeCustomGlow}44`;
}

// --- Cart System ---
function initCart() {
  const savedCart = localStorage.getItem('flora_glow_cart_2');
  if (savedCart) {
    try {
      cart = JSON.parse(savedCart);
      if (!Array.isArray(cart)) {
        cart = [];
      }
    } catch (e) {
      cart = [];
    }
    updateCartUI();
  }

  // Add active item button
  document.querySelector('.add-active-btn').addEventListener('click', () => {
    const activeProduct = PRODUCTS[activeIndex];
    addToCart(activeProduct);
  });

  // Checkout button click (open modal)
  document.getElementById('checkout-btn').addEventListener('click', () => {
    if (cart.length === 0) {
      playBeep(300, 0.15, 'sawtooth');
      addLog("ERROR: Cannot dispatch empty cargo bay.");
      return;
    }
    openCheckoutModal();
  });

  // Modal Close Buttons
  document.getElementById('close-modal-btn').addEventListener('click', closeCheckoutModal);

  // Close when clicking overlay backdrop
  document.getElementById('checkout-modal').addEventListener('click', (e) => {
    if (e.target.id === 'checkout-modal') {
      closeCheckoutModal();
    }
  });

  // Modal confirm checkout
  document.getElementById('confirm-extraction-btn').addEventListener('click', runOrbitalExtraction);
}

// Open Checkout Modal
function openCheckoutModal() {
  const modal = document.getElementById('checkout-modal');
  const manifest = document.getElementById('modal-manifest-list');
  const totalVal = document.getElementById('modal-total-val');
  const progBar = document.getElementById('orbital-progress');
  const statusTxt = document.getElementById('orbital-status-text');
  const confirmBtn = document.getElementById('confirm-extraction-btn');

  if (!modal || !manifest || !totalVal || !progBar || !statusTxt || !confirmBtn) return;

  // Render cargo manifest list
  manifest.innerHTML = '';
  let subtotal = 0;
  cart.forEach(item => {
    subtotal += item.price * item.quantity;
    const div = document.createElement('div');
    div.className = 'manifest-item';
    div.innerHTML = `
      <span>${item.name} (${item.alloyName}) x${item.quantity}</span>
      <span>$${(item.price * item.quantity).toFixed(2)}</span>
    `;
    manifest.appendChild(div);
  });

  totalVal.textContent = `$${subtotal.toFixed(2)}`;

  // Reset telemetry elements
  progBar.style.width = '0%';
  statusTxt.textContent = 'WAITING FOR CORRELATION LOCK...';
  statusTxt.style.color = 'var(--neon-blue)';
  confirmBtn.disabled = false;
  confirmBtn.style.opacity = '1';
  confirmBtn.innerHTML = '<i data-lucide="zap"></i> AUTHORIZE ORBITAL EXTRACTION';
  lucide.createIcons();

  modal.style.display = 'flex';
  playSweep();
}

function closeCheckoutModal() {
  const modal = document.getElementById('checkout-modal');
  if (modal) {
    modal.style.display = 'none';
    playBeep(400, 0.08, 'triangle');
  }
}

function runOrbitalExtraction() {
  const progBar = document.getElementById('orbital-progress');
  const statusTxt = document.getElementById('orbital-status-text');
  const confirmBtn = document.getElementById('confirm-extraction-btn');

  if (!progBar || !statusTxt || !confirmBtn) return;

  confirmBtn.disabled = true;
  confirmBtn.style.opacity = '0.5';
  confirmBtn.innerHTML = 'TRANSACTION AUTHORIZED...';

  let progress = 0;
  playSweep();

  const interval = setInterval(() => {
    progress += 2;
    progBar.style.width = `${progress}%`;

    // Telemetry updates
    if (progress < 25) {
      statusTxt.textContent = 'ALIGNING SATELLITE RADIALS...';
      statusTxt.style.color = 'var(--neon-blue)';
    } else if (progress < 55) {
      statusTxt.textContent = 'WARPING CONTAINMENT MATRIX...';
      statusTxt.style.color = 'var(--neon-green)';
      if (progress % 10 === 0) playBeep(580, 0.02, 'sine', 0.02);
    } else if (progress < 90) {
      statusTxt.textContent = 'STABILIZING ORBITAL POD TRAJECTORY...';
      statusTxt.style.color = 'var(--neon-yellow)';
      if (progress % 10 === 0) playBeep(640, 0.02, 'sine', 0.02);
    } else if (progress < 100) {
      statusTxt.textContent = 'SECURING EXTRACTION VECTOR...';
      statusTxt.style.color = 'var(--neon-pink)';
    } else {
      clearInterval(interval);
      statusTxt.textContent = 'EXTRACTION SECURED! CARGO DISPATCHED.';
      statusTxt.style.color = 'var(--neon-green)';
      
      playChime();
      
      // Clear Cart
      cart = [];
      saveCart();
      updateCartUI();
      addLog("Transaction Authorized. Orbital extraction capsule dispatched.");

      setTimeout(() => {
        closeCheckoutModal();
      }, 1500);
    }
  }, 50);
}

function addToCart(product) {
  // Store customization details with the cart item
  const itemKey = `${product.id}_${activeCustomGlow}_${activeCustomAlloy}`;
  const item = cart.find(i => i.key === itemKey);
  
  if (item) {
    item.quantity += 1;
  } else {
    // Map alloy to clean name
    let alloyName = "Slate";
    if (activeCustomAlloy === 'carbon') alloyName = "Carbon Fiber";
    if (activeCustomAlloy === 'clay') alloyName = "Clay Terracotta";
    if (activeCustomAlloy === 'chrome') alloyName = "Polished Chrome";

    const shift = getRelativeHueShift(product.glowColor, activeCustomGlow);

    cart.push({ 
      ...product, 
      key: itemKey,
      glowColor: activeCustomGlow,
      alloyName: alloyName,
      hueRotate: shift,
      quantity: 1 
    });
  }
  
  playBeep(880, 0.12, 'sine');
  updateCartUI();
  saveCart();
  addLog(`Unit Cargo Loaded: ${product.name} (${activeCustomAlloy.toUpperCase()})`);
}

function updateCartUI() {
  const container = document.getElementById('cart-list');
  const countLabels = document.querySelectorAll('.cart-qty-num');
  const subtotalEl = document.getElementById('cart-subtotal-val');
  const checkoutBtn = document.getElementById('checkout-btn');

  if (cart.length === 0) {
    container.innerHTML = `<div class="empty-cart-msg">NO ITEMS REGISTERED IN CARGO BAY</div>`;
    countLabels.forEach(el => el.textContent = '0');
    subtotalEl.textContent = '$0.00';
    if (checkoutBtn) {
      checkoutBtn.classList.remove('ready-to-dispatch');
    }
    return;
  }

  if (checkoutBtn) {
    checkoutBtn.classList.add('ready-to-dispatch');
  }

  let count = 0;
  let subtotal = 0;
  container.innerHTML = '';

  cart.forEach((item, index) => {
    count += item.quantity;
    subtotal += item.price * item.quantity;

    const itemEl = document.createElement('div');
    itemEl.className = 'cart-item';
    itemEl.innerHTML = `
      <div class="cart-item-img">
        <img src="${item.image}" style="filter: hue-rotate(${item.hueRotate}deg) saturate(1.1); width: 100%; height: 100%; object-fit: cover; border-radius: 4px;" alt="${item.name}" />
      </div>
      <div class="cart-item-details">
        <h4>${item.name}</h4>
        <div style="font-size: 0.7rem; color: var(--border-bright)">Alloy: ${item.alloyName}</div>
        <div class="cart-item-controls">
          <button class="btn-qty dec-btn" data-index="${index}">-</button>
          <span>${item.quantity}</span>
          <button class="btn-qty inc-btn" data-index="${index}">+</button>
        </div>
      </div>
      <div class="cart-item-price-col">
        <span class="cart-item-price">$${(item.price * item.quantity).toFixed(2)}</span>
        <button class="btn-remove remove-btn" data-index="${index}">
          <i data-lucide="x" style="width: 14px; height: 14px;"></i>
        </button>
      </div>
    `;

    itemEl.querySelector('.dec-btn').addEventListener('click', () => adjustQty(index, -1));
    itemEl.querySelector('.inc-btn').addEventListener('click', () => adjustQty(index, 1));
    itemEl.querySelector('.remove-btn').addEventListener('click', () => removeItem(index));

    container.appendChild(itemEl);
  });

  countLabels.forEach(el => el.textContent = count);
  subtotalEl.textContent = `$${subtotal.toFixed(2)}`;
  lucide.createIcons();
}

function adjustQty(index, amount) {
  playBeep(600, 0.04, 'sine');
  cart[index].quantity += amount;
  if (cart[index].quantity <= 0) {
    removeItem(index);
  } else {
    updateCartUI();
    saveCart();
  }
}

function removeItem(index) {
  playBeep(300, 0.08, 'sawtooth');
  addLog(`Unit De-registered: ${cart[index].name}`);
  cart.splice(index, 1);
  updateCartUI();
  saveCart();
}

function saveCart() {
  localStorage.setItem('flora_glow_cart_2', JSON.stringify(cart));
}

// --- Diagnostic Quiz ---
function initQuiz() {
  const startBtn = document.getElementById('start-diagnostic-btn');
  const optionButtons = document.querySelectorAll('.btn-quiz-opt');
  const addMatchBtn = document.getElementById('add-match-btn');
  const resetBtn = document.getElementById('reset-diagnostic-btn');

  startBtn.addEventListener('click', () => {
    userAnswers = {};
    playBeep(600, 0.1, 'sine');
    showQuizStep(1);
    addLog("System diagnostic sequence: INITIATED.");
  });

  optionButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.key;
      const val = btn.dataset.val;
      userAnswers[key] = val;
      
      const currentStep = parseInt(btn.closest('.quiz-step').id.split('-').pop());
      playBeep(650, 0.05, 'sine');
      
      // Add fake scanner delay effect
      showScanningAnimation(() => {
        if (currentStep < 3) {
          showQuizStep(currentStep + 1);
        } else {
          calculateMatch();
        }
      });
    });
  });

  resetBtn.addEventListener('click', () => {
    userAnswers = {};
    playBeep(400, 0.1, 'triangle');
    showQuizStep(0);
    addLog("Diagnostic logs cleared.");
  });
}

function showScanningAnimation(callback) {
  // Temporary log addition to simulate scanning
  addLog("CALIBRATING SENSORS...");
  setTimeout(callback, 300);
}

function showQuizStep(stepIndex) {
  const steps = document.querySelectorAll('.quiz-step');
  steps.forEach(s => s.classList.remove('active'));
  
  if (stepIndex === 0) {
    document.getElementById('q-step-0').classList.add('active');
  } else if (stepIndex === 1) {
    document.getElementById('q-step-1').classList.add('active');
  } else if (stepIndex === 2) {
    document.getElementById('q-step-2').classList.add('active');
  } else if (stepIndex === 3) {
    document.getElementById('q-step-3').classList.add('active');
  } else {
    document.getElementById('q-step-result').classList.add('active');
  }
}

function calculateMatch() {
  const { light, water, space } = userAnswers;
  let match = PRODUCTS[0];

  if (light === 'low' && water === 'forgetful') {
    match = PRODUCTS.find(p => p.id === 5); // MycoGlow
  } else if (light === 'bright' && water === 'moderate') {
    match = PRODUCTS.find(p => p.id === 2); // Aura Orchid
  } else if (water === 'attentive' && space === 'large') {
    match = PRODUCTS.find(p => p.id === 1); // Lumina Fern
  } else if (light === 'low' && water === 'attentive') {
    match = PRODUCTS.find(p => p.id === 3); // CytoLily
  } else {
    match = PRODUCTS.find(p => p.id === 4); // TerraPulse Planter
  }

  document.getElementById('match-name').textContent = match.name.toUpperCase();
  playChime();
  showQuizStep(4);
  addLog(`Optimal matching complete: ${match.name}`);

  const addMatchBtn = document.getElementById('add-match-btn');
  const newBtn = addMatchBtn.cloneNode(true);
  addMatchBtn.parentNode.replaceChild(newBtn, addMatchBtn);
  newBtn.addEventListener('click', () => {
    const matchedIndex = PRODUCTS.findIndex(p => p.id === match.id);
    if (matchedIndex !== -1) {
      navigateTo(matchedIndex);
    }
    
    setTimeout(() => {
      addToCart(match);
    }, 450);

    showQuizStep(0);
  });
}

// --- Live Telemetry Simulator ---
function setCirclePercentage(circleId, textId, statusId, value, isTemp = false) {
  const bar = document.getElementById(circleId);
  const text = document.getElementById(textId);
  const statusEl = document.getElementById(statusId);
  if (!bar || !text) return;

  const r = 38;
  const circ = 2 * Math.PI * r;
  bar.style.strokeDasharray = circ;

  let percent = value;
  if (isTemp) {
    percent = ((value - 10) / 25) * 100;
    percent = Math.min(100, Math.max(0, percent));
    text.textContent = `${Number(value).toFixed(1)}°C`;
  } else {
    text.textContent = `${Math.round(value)}%`;
  }

  const offset = circ - (circ * percent / 100);
  bar.style.strokeDashoffset = offset;

  if (statusEl) {
    if (circleId === 'dial-moisture') {
      if (value < 60) {
        statusEl.textContent = 'STATUS: DEHYDRATED';
        statusEl.className = 'dial-status text-pink';
      } else if (value > 85) {
        statusEl.textContent = 'STATUS: SATURATED';
        statusEl.className = 'dial-status text-pink';
      } else {
        statusEl.textContent = 'STATUS: NOMINAL';
        statusEl.className = 'dial-status text-green';
      }
    } else if (circleId === 'dial-light') {
      if (value < 40) {
        statusEl.textContent = 'STATUS: LOW_LUX';
        statusEl.className = 'dial-status text-pink';
      } else if (value > 90) {
        statusEl.textContent = 'STATUS: OVEREXPOSED';
        statusEl.className = 'dial-status text-pink';
      } else {
        statusEl.textContent = 'STATUS: NOMINAL';
        statusEl.className = 'dial-status text-blue';
      }
    } else if (circleId === 'dial-temp') {
      if (value < 18 || value > 28) {
        statusEl.textContent = 'STATUS: ALERT';
        statusEl.className = 'dial-status text-pink';
      } else {
        statusEl.textContent = 'STATUS: STABLE';
        statusEl.className = 'dial-status text-green';
      }
    }
  }
}

function updateTelemetryValues() {
  const moisture = Math.round(65 + Math.random() * 12);
  const light = Math.round(70 + Math.random() * 14);
  const temp = Number((23.5 + Math.random() * 2.5).toFixed(1));

  setCirclePercentage('dial-moisture', 'dial-moisture-val', 'dial-moisture-status', moisture);
  setCirclePercentage('dial-light', 'dial-light-val', 'dial-light-status', light);
  setCirclePercentage('dial-temp', 'dial-temp-val', 'dial-temp-status', temp, true);

  const statusHeader = document.querySelector('.header-status span:nth-child(3)');
  if (statusHeader) statusHeader.textContent = `SYSTEM_TEMP: ${temp}°C`;
}

function startTelemetrySim() {
  updateTelemetryValues();
  setInterval(() => {
    updateTelemetryValues();
    if (Math.random() > 0.7) {
      const logs = [
        "Re-indexing root bio-cells...",
        "Calibrating chlorophyll response...",
        "Measuring Soil electrical pulse...",
        "Luminescence output: STABLE",
        "Self-hydration valves: SECURE"
      ];
      const randomLog = logs[Math.floor(Math.random() * logs.length)];
      addLog(randomLog);
    }
  }, 3000);
}

// --- Helper: Add system log ---
function addLog(message) {
  const logsContainer = document.getElementById('sys-log-entries');
  if (!logsContainer) return;
  const now = new Date();
  const timeStr = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}`;
  
  const logDiv = document.createElement('div');
  logDiv.innerHTML = `<span class="log-pulse"></span>[${timeStr}] ${message}`;
  logsContainer.appendChild(logDiv);
  logsContainer.scrollTop = logsContainer.scrollHeight;
}
