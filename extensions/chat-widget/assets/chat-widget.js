(function () {
  'use strict';

  var ICONS = {
    chat: '<svg viewBox="0 0 24 24"><path d="M20 2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h3l3.5 3.5a1 1 0 0 0 1.41 0L15.41 18H20a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2zm0 14h-5.17L12 18.83 9.17 16H4V4h16v12z"/></svg>',
    shopping: '<svg viewBox="0 0 24 24"><path d="M18 6h-2c0-2.21-1.79-4-4-4S8 3.79 8 6H6c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zm-6-2c1.1 0 2 .9 2 2h-4c0-1.1.9-2 2-2zm6 16H6V8h2v2a1 1 0 0 0 2 0V8h4v2a1 1 0 0 0 2 0V8h2v12z"/></svg>',
    sparkle: '<svg viewBox="0 0 24 24"><path d="M12 2l2.09 6.26L20 10.27l-4.91 3.82L16.18 21 12 17.27 7.82 21l1.09-6.91L4 10.27l5.91-2.01L12 2z"/></svg>',
    close: '<svg viewBox="0 0 24 24"><path d="M18.3 5.71a1 1 0 0 0-1.41 0L12 10.59 7.11 5.7A1 1 0 0 0 5.7 7.11L10.59 12 5.7 16.89a1 1 0 1 0 1.41 1.41L12 13.41l4.89 4.89a1 1 0 0 0 1.41-1.41L13.41 12l4.89-4.89a1 1 0 0 0 0-1.4z"/></svg>',
    send: '<svg viewBox="0 0 24 24"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>',
    search: '<svg viewBox="0 0 24 24"><path d="M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>',
    user: '<svg viewBox="0 0 24 24"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>',
    bot: '<svg viewBox="0 0 24 24"><path d="M12 2l2.09 6.26L20 10.27l-4.91 3.82L16.18 21 12 17.27 7.82 21l1.09-6.91L4 10.27l5.91-2.01L12 2z"/></svg>',
    cart: '<svg viewBox="0 0 24 24"><path d="M7 18c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm10 0c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zM7.16 14.26l.04-.12.94-1.7h7.45c.75 0 1.41-.41 1.75-1.03l3.58-6.49A1 1 0 0 0 20.04 4H5.21l-.94-2H1v2h2l3.6 7.59-1.35 2.44C4.52 15.37 5.48 17 7 17h12v-2H7l1.16-2.74z"/></svg>',
    heart: '<svg viewBox="0 0 24 24"><path d="M16.5 3c-1.74 0-3.41.81-4.5 2.09C10.91 3.81 9.24 3 7.5 3 4.42 3 2 5.42 2 8.5c0 3.78 3.4 6.86 8.55 11.54L12 21.35l1.45-1.32C18.6 15.36 22 12.28 22 8.5 22 5.42 19.58 3 16.5 3z"/></svg>',
    arrow: '<svg viewBox="0 0 24 24"><path d="M5 12h14m-7-7 7 7-7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };

  var container = document.getElementById('ai-chat-widget');
  if (!container) return;

  var CONFIG = {
    shopDomain: container.getAttribute('data-shop-domain') || '',
    appUrl: (container.getAttribute('data-app-url') || '').replace(/\/+$/, ''),
    welcomeMessage: container.getAttribute('data-welcome-message') || 'Search for any product — I\'ll find the best options for you.',
    primaryColor: container.getAttribute('data-primary-color') || '#00D26A',
    position: container.getAttribute('data-position') || 'bottom-right',
    bubbleIcon: container.getAttribute('data-bubble-icon') || 'chat',
    storageKey: 'aichat_session',
    maxStoredMessages: 50,
    sessionTTL: 24 * 60 * 60 * 1000
  };

  var state = { isOpen: false, isLoading: false, sessionId: '', messages: [] };

  // Utilities
  function generateId() {
    return typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() :
      'xxxx-xxxx-4xxx-yxxx'.replace(/[xy]/g, function(c) { var r = (Math.random()*16)|0; return (c==='x'?r:(r&0x3)|0x8).toString(16); });
  }
  function escapeHtml(s) { var d = document.createElement('div'); d.appendChild(document.createTextNode(s)); return d.innerHTML; }
  function formatPrice(a, c) {
    try { return new Intl.NumberFormat('en-US', { style:'currency', currency: c||'USD' }).format(a); } catch(e) { return '$'+parseFloat(a).toFixed(2); }
  }
  function simpleMarkdown(t) {
    return escapeHtml(t).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\*(.+?)\*/g,'<em>$1</em>').replace(/\n/g,'<br>');
  }
  function timeAgo(ts) {
    var diff = Math.floor((Date.now() - ts) / 60000);
    if (diff < 1) return 'just now';
    if (diff < 60) return diff + 'm ago';
    return Math.floor(diff/60) + 'h ago';
  }
  function el(tag, cls, attrs) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (attrs) Object.keys(attrs).forEach(function(k) {
      if (k === 'innerHTML') e.innerHTML = attrs[k];
      else if (k === 'textContent') e.textContent = attrs[k];
      else if (k.indexOf('on') === 0) e.addEventListener(k.slice(2).toLowerCase(), attrs[k]);
      else e.setAttribute(k, attrs[k]);
    });
    return e;
  }
  var isMobile = function() { return window.innerWidth < 768; };

  // Persistence
  function loadSession() {
    try { var r = localStorage.getItem(CONFIG.storageKey); if (!r) return null; var d = JSON.parse(r); return Date.now()-d.timestamp > CONFIG.sessionTTL ? (localStorage.removeItem(CONFIG.storageKey), null) : d; } catch(e) { return null; }
  }
  function saveSession() {
    try { localStorage.setItem(CONFIG.storageKey, JSON.stringify({ sessionId: state.sessionId, messages: state.messages.slice(-CONFIG.maxStoredMessages), timestamp: Date.now() })); } catch(e) {}
  }

  // DOM
  var dom = {};

  function buildUI() {
    // Bubble
    dom.bubble = el('button', 'aichat-bubble aichat-bubble--pulse', {
      'aria-label': 'Open shopping assistant', 'aria-expanded': 'false',
      'data-position': CONFIG.position,
      innerHTML: ICONS[CONFIG.bubbleIcon] || ICONS.chat,
      onClick: toggleChat
    });
    container.appendChild(dom.bubble);

    // Window
    dom.window = el('div', 'aichat-window', { 'role':'dialog', 'aria-hidden':'true', 'data-position': CONFIG.position });

    // Search bar (top)
    var searchBar = el('div', 'aichat-search-bar');
    var inputWrap = el('div', 'aichat-search-bar__input-wrap');
    inputWrap.appendChild(el('div', 'aichat-search-bar__icon', { innerHTML: ICONS.search }));
    dom.input = el('textarea', 'aichat-search-bar__input', {
      'placeholder': 'Search for products, categories, or trends...',
      'rows': '1', 'aria-label': 'Search',
      onKeydown: handleKeydown, onInput: autoResize
    });
    inputWrap.appendChild(dom.input);
    searchBar.appendChild(inputWrap);
    searchBar.appendChild(el('button', 'aichat-search-bar__close', {
      'aria-label': 'Close', innerHTML: ICONS.close, onClick: toggleChat
    }));
    dom.window.appendChild(searchBar);

    // Content area
    dom.content = el('div', 'aichat-content');
    dom.window.appendChild(dom.content);

    // Hints
    var hints = el('div', 'aichat-hints');
    var h1 = el('span', 'aichat-hint');
    h1.appendChild(el('span', 'aichat-hint__key', { textContent: 'Esc' }));
    h1.appendChild(document.createTextNode(' to close'));
    var h2 = el('span', 'aichat-hint');
    h2.appendChild(el('span', 'aichat-hint__key', { textContent: 'Enter' }));
    h2.appendChild(document.createTextNode(' to search'));
    hints.appendChild(h1); hints.appendChild(h2);
    dom.window.appendChild(hints);

    container.appendChild(dom.window);
  }

  function autoResize() {
    dom.input.style.height = 'auto';
    dom.input.style.height = Math.min(dom.input.scrollHeight, 60) + 'px';
  }

  function toggleChat() {
    state.isOpen = !state.isOpen;
    dom.window.setAttribute('aria-hidden', state.isOpen ? 'false' : 'true');
    dom.bubble.setAttribute('aria-expanded', state.isOpen ? 'true' : 'false');
    dom.bubble.classList.remove('aichat-bubble--pulse');
    if (state.isOpen) {
      if (isMobile()) document.body.classList.add('aichat-body-locked');
      setTimeout(function() { dom.input.focus(); }, 350);
    } else {
      document.body.classList.remove('aichat-body-locked');
    }
  }

  // ---- Render functions ----

  function showWelcome() {
    dom.content.innerHTML = '';
    var w = el('div', 'aichat-welcome');
    w.appendChild(el('div', 'aichat-welcome__icon', { innerHTML: ICONS.sparkle }));
    w.appendChild(el('div', 'aichat-welcome__title', { textContent: 'What are you looking for?' }));
    w.appendChild(el('div', 'aichat-welcome__subtitle', { textContent: CONFIG.welcomeMessage }));
    dom.content.appendChild(w);
  }

  function renderTimeline(question, answer, questionTs, answerTs) {
    // Remove welcome if present
    var welcome = dom.content.querySelector('.aichat-welcome');
    if (welcome) welcome.remove();

    // Remove old timeline
    var old = dom.content.querySelector('.aichat-timeline');
    if (old) old.remove();

    var tl = el('div', 'aichat-timeline');

    // Label
    tl.appendChild(el('div', 'aichat-timeline__label', { textContent: 'Search History & Logic' }));

    // User message
    var userRow = el('div', 'aichat-tl-user');
    userRow.appendChild(el('div', 'aichat-tl-user__avatar', { innerHTML: ICONS.user }));
    var userContent = el('div', 'aichat-tl-user__content');
    var userText = el('div', 'aichat-tl-user__text');
    userText.innerHTML = '"' + simpleMarkdown(question) + '"';
    userContent.appendChild(userText);
    userRow.appendChild(userContent);
    userRow.appendChild(el('div', 'aichat-tl-user__time', { textContent: timeAgo(questionTs || Date.now()) }));
    tl.appendChild(userRow);

    // Bot response
    if (answer) {
      var botRow = el('div', 'aichat-tl-bot');
      botRow.appendChild(el('div', 'aichat-tl-bot__avatar', { innerHTML: ICONS.bot }));
      var botContent = el('div', 'aichat-tl-bot__content');
      var botText = el('div', 'aichat-tl-bot__text');
      botText.innerHTML = simpleMarkdown(stripUrls(answer));
      botContent.appendChild(botText);
      botRow.appendChild(botContent);
      botRow.appendChild(el('div', 'aichat-tl-bot__time', { textContent: timeAgo(answerTs || Date.now()) }));
      tl.appendChild(botRow);
    }

    // Insert at beginning of content
    dom.content.insertBefore(tl, dom.content.firstChild);
  }

  function showTyping() {
    var old = dom.content.querySelector('.aichat-typing');
    if (old) old.remove();
    var tl = dom.content.querySelector('.aichat-timeline');
    if (!tl) return;
    var typing = el('div', 'aichat-typing');
    for (var i = 0; i < 3; i++) typing.appendChild(el('span', 'aichat-typing__dot'));
    tl.appendChild(typing);
  }

  function hideTyping() {
    var t = dom.content.querySelector('.aichat-typing');
    if (t) t.remove();
  }

  function renderProducts(products) {
    // Remove old products section
    var oldHeader = dom.content.querySelector('.aichat-results-header');
    var oldGrid = dom.content.querySelector('.aichat-product-grid');
    if (oldHeader) oldHeader.remove();
    if (oldGrid) oldGrid.remove();

    if (!products || !products.length) return;

    // Header
    var header = el('div', 'aichat-results-header');
    var titleWrap = el('span', '');
    titleWrap.innerHTML = '<span class="aichat-results-header__title">Recommended Results</span><span class="aichat-results-header__count">' + products.length + ' items found</span>';
    header.appendChild(titleWrap);
    dom.content.appendChild(header);

    // Grid
    var grid = el('div', 'aichat-product-grid');

    products.forEach(function(product) {
      var card = el('div', 'aichat-product');

      if (product.image) {
        var imgWrap = el('div', 'aichat-product__image-wrap');
        imgWrap.appendChild(el('img', 'aichat-product__image', { 'src': product.image, 'alt': product.title || '', 'loading': 'lazy' }));
        // Fav button
        var fav = el('button', 'aichat-product__fav', { innerHTML: ICONS.heart, 'aria-label': 'Favorite' });
        imgWrap.appendChild(fav);
        card.appendChild(imgWrap);
      }

      var body = el('div', 'aichat-product__body');
      body.appendChild(el('div', 'aichat-product__title', { textContent: product.title || 'Product' }));

      var priceRow = el('div', 'aichat-product__price-row');
      var price = el('span', 'aichat-product__price', { textContent: formatPrice(product.price, product.currency) });
      priceRow.appendChild(price);
      if (product.compareAtPrice && parseFloat(product.compareAtPrice) > parseFloat(product.price)) {
        priceRow.appendChild(el('span', 'aichat-product__compare-price', { textContent: formatPrice(product.compareAtPrice, product.currency) }));
        var pct = Math.round((1 - product.price / product.compareAtPrice) * 100);
        priceRow.appendChild(el('span', 'aichat-product__sale-badge', { textContent: pct + '% off' }));
      }
      body.appendChild(priceRow);

      // Variants (if present)
      var selectedVariant = { id: product.variantId || null };
      if (product.variants && product.variants.length > 1) {
        var vWrap = el('div', 'aichat-product__variants');
        var optNames = [];
        product.variants.forEach(function(v) {
          if (v.options) v.options.forEach(function(o) { if (optNames.indexOf(o.name)===-1) optNames.push(o.name); });
        });
        if (optNames.length > 0) {
          optNames.forEach(function(name) {
            var g = el('div', 'aichat-product__variant-group');
            g.appendChild(el('label', 'aichat-product__variant-label', { textContent: name }));
            var sel = el('select', 'aichat-product__variant-select', { 'aria-label': name });
            var vals = [];
            product.variants.forEach(function(v) {
              if (v.options) v.options.forEach(function(o) { if (o.name===name && vals.indexOf(o.value)===-1) vals.push(o.value); });
            });
            vals.forEach(function(v) { sel.appendChild(el('option','',{textContent:v,'value':v})); });
            sel.addEventListener('change', function() {
              var m = findVariant(product, card);
              if (m) { selectedVariant.id = m.id; if (m.price!=null) price.textContent=formatPrice(m.price,product.currency); }
            });
            g.appendChild(sel); vWrap.appendChild(g);
          });
        }
        body.appendChild(vWrap);
      }

      // ATC
      body.appendChild(el('button', 'aichat-product__atc', {
        innerHTML: ICONS.cart + ' Add to Cart',
        onClick: function() {
          var msg = 'Add ' + (product.title||'this') + ' to cart';
          if (selectedVariant.id) msg += ' (variant: ' + selectedVariant.id + ')';
          handleUserMessage(msg);
        }
      }));

      card.appendChild(body);
      grid.appendChild(card);
    });

    dom.content.appendChild(grid);
    scrollBottom();
  }

  function renderCartBar(url) {
    // Remove any existing cart bars
    var olds = dom.window.querySelectorAll('.aichat-cart-bar');
    olds.forEach(function(o) { o.remove(); });
    if (!url) return;

    var bar = el('div', 'aichat-cart-bar');
    var info = el('div', 'aichat-cart-bar__info');
    var text = el('div', 'aichat-cart-bar__text');
    text.appendChild(el('div', 'aichat-cart-bar__label', { textContent: 'Items in Cart' }));
    text.appendChild(el('div', 'aichat-cart-bar__total', { textContent: 'Ready to checkout' }));
    info.appendChild(text);
    bar.appendChild(info);

    bar.appendChild(el('a', 'aichat-cart-bar__checkout', {
      'href': url, 'target': '_blank', 'rel': 'noopener',
      innerHTML: 'Proceed to Checkout ' + ICONS.arrow
    }));

    // Insert before hints
    var hints = dom.window.querySelector('.aichat-hints');
    dom.window.insertBefore(bar, hints);
  }

  // Also strip URLs from bot text as safety net
  function stripUrls(text) {
    return text
      .replace(/!\[.*?\]\(.*?\)/g, '')
      .replace(/\[.*?\]\(.*?\)/g, '')
      .replace(/https?:\/\/\S+/g, '')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  function findVariant(product, card) {
    var sels = card.querySelectorAll('.aichat-product__variant-select');
    var picked = {};
    sels.forEach(function(s) { picked[s.getAttribute('aria-label')] = s.value; });
    for (var i = 0; i < product.variants.length; i++) {
      var v = product.variants[i]; if (!v.options) continue;
      var ok = true;
      v.options.forEach(function(o) { if (picked[o.name] && picked[o.name]!==o.value) ok=false; });
      if (ok) return v;
    }
    return product.variants[0] || null;
  }

  function scrollBottom() {
    requestAnimationFrame(function() { dom.content.scrollTop = dom.content.scrollHeight; });
  }

  // ---- API ----

  function sendToApi(text, retry) {
    if (!CONFIG.appUrl) { showError('App URL not configured.'); return Promise.resolve(); }
    retry = retry || 0;
    state.isLoading = true;
    dom.input.disabled = true;
    showTyping();

    return fetch(CONFIG.appUrl + '/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: text, sessionId: state.sessionId, shopDomain: CONFIG.shopDomain })
    })
    .then(function(r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function(data) {
      hideTyping();
      state.isLoading = false;
      dom.input.disabled = false;

      if (data.message) {
        state.messages.push({ role: 'assistant', content: data.message, timestamp: Date.now() });
        saveSession();
        var lastQ = ''; var lastQTs = Date.now();
        for (var i = state.messages.length-1; i >= 0; i--) {
          if (state.messages[i].role === 'user') { lastQ = state.messages[i].content; lastQTs = state.messages[i].timestamp; break; }
        }
        renderTimeline(lastQ, data.message, lastQTs, Date.now());
      }
      if (data.products && data.products.length > 0) renderProducts(data.products);
      if (data.checkoutUrl) renderCartBar(data.checkoutUrl);
      dom.input.focus();
    })
    .catch(function() {
      hideTyping();
      if (retry < 1) return sendToApi(text, retry + 1);
      state.isLoading = false;
      dom.input.disabled = false;
      showError('Something went wrong. Try again.');
      dom.input.focus();
    });
  }

  function showError(msg) {
    dom.content.appendChild(el('div', 'aichat-error', { textContent: msg }));
  }

  // ---- Handlers ----

  function handleKeydown(e) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  }

  function handleSend() {
    var text = dom.input.value.trim();
    if (!text || state.isLoading) return;
    dom.input.value = ''; dom.input.style.height = 'auto';
    state.messages.push({ role: 'user', content: text, timestamp: Date.now() });
    saveSession();
    renderTimeline(text, null, Date.now());
    // Clear old products
    var oldH = dom.content.querySelector('.aichat-results-header');
    var oldG = dom.content.querySelector('.aichat-product-grid');
    if (oldH) oldH.remove(); if (oldG) oldG.remove();
    var oldBar = dom.window.querySelector('.aichat-cart-bar');
    if (oldBar) oldBar.remove();
    sendToApi(text);
  }

  function handleUserMessage(text) {
    if (!text || state.isLoading) return;
    state.messages.push({ role: 'user', content: text, timestamp: Date.now() });
    saveSession();
    renderTimeline(text, null, Date.now());
    sendToApi(text);
  }

  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape' && state.isOpen) { toggleChat(); dom.bubble.focus(); }
  });

  window.addEventListener('resize', function() {
    if (state.isOpen && !isMobile()) document.body.classList.remove('aichat-body-locked');
    else if (state.isOpen && isMobile()) document.body.classList.add('aichat-body-locked');
  });

  // ---- Init ----

  function init() {
    var saved = loadSession();
    if (saved) { state.sessionId = saved.sessionId; state.messages = saved.messages || []; }
    else { state.sessionId = generateId(); }

    buildUI();

    // Restore last Q&A or show welcome
    var lastU = null, lastUTs = null, lastB = null, lastBTs = null;
    for (var i = state.messages.length-1; i >= 0; i--) {
      if (!lastB && state.messages[i].role === 'assistant') { lastB = state.messages[i].content; lastBTs = state.messages[i].timestamp; }
      if (!lastU && state.messages[i].role === 'user') { lastU = state.messages[i].content; lastUTs = state.messages[i].timestamp; }
      if (lastU && lastB) break;
    }
    if (lastU) renderTimeline(lastU, lastB, lastUTs, lastBTs);
    else showWelcome();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
