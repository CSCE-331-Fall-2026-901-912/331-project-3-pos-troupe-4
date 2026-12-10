import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { getMenuItems } from '../../api';
import { useCustomerCart } from './CustomerCartContext';
import DrinkIcon from '../Kiosk/DrinkIcon';
import CustomerCustomizationModal from './CustomerCustomizationModal';
import CustomerCartDrawer from './CustomerCartDrawer';
import CustomerProfileModal from './CustomerProfileModal';
import OrderNotificationSystem from './OrderNotificationSystem';
import DrinkRecommendationModal from '../Recommendation/DrinkRecommendationModal';
import RecommendationFeedbackCard from '../Recommendation/RecommendationFeedbackCard';
import AIAssistant from '../Kiosk/AIAssistant/AIAssistant';
import {
  matchesDrinkCategory,
  MENU_CATEGORIES,
  getDrinkBadges,
  LARGE_SIZE_SURCHARGE,
  isNonCustomizable,
  buildNonCustomizableCartItem,
} from '../../utils/drinkCategories';
import './CustomerOrderView.css';

export default function CustomerOrderView({ isMobile = false, isSimulated = false }) {
  const navigate = useNavigate();
  const {
    items,
    addItem,
    updateItem,
    totalItemCount,
    subtotal,
    profile,
    toggleFavorite
  } = useCustomerCart();

  const [menuItems, setMenuItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filtering & Sorting
  const [activeCategory, setActiveCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('default');

  // Modals state
  const [customizingItem, setCustomizingItem] = useState(null);
  const [editingCartIndex, setEditingCartIndex] = useState(null);
  const [initialCustomData, setInitialCustomData] = useState(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isRecommendationModalOpen, setIsRecommendationModalOpen] = useState(false);
  const [lastQuizTraits, setLastQuizTraits] = useState(null);
  const [quickToast, setQuickToast] = useState('');

  // Order Confirmed State (persisted across page switches/kitchen view)
  const [lastOrderPlaced, setLastOrderPlaced] = useState(() => {
    try {
      const saved = localStorage.getItem('active_customer_order');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [liveOrderStatus, setLiveOrderStatus] = useState(() => {
    try {
      const saved = localStorage.getItem('active_customer_order');
      if (saved) {
        const parsed = JSON.parse(saved);
        return parsed.orderStatus || 'In Queue';
      }
      return 'In Queue';
    } catch {
      return 'In Queue';
    }
  });

  // Sync active order state to localStorage
  useEffect(() => {
    try {
      if (lastOrderPlaced) {
        localStorage.setItem(
          'active_customer_order',
          JSON.stringify({ ...lastOrderPlaced, orderStatus: liveOrderStatus })
        );
      } else {
        localStorage.removeItem('active_customer_order');
      }
    } catch (err) {
      console.warn('Could not persist active order:', err);
    }
  }, [lastOrderPlaced, liveOrderStatus]);

  useEffect(() => {
    let active = true;
    async function fetchMenu() {
      try {
        const data = await getMenuItems();
        if (active) setMenuItems(data || []);
      } catch (err) {
        console.error('Menu load error:', err);
        if (active) setError('Could not load current drink menu.');
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchMenu();
    return () => { active = false; };
  }, []);

  // Filter & Sort Logic
  const filteredMenu = useMemo(() => {
    let result = menuItems.filter((item) => !/^(test|tester)$/i.test(item.name));

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter((item) => item.name.toLowerCase().includes(q));
    }

    if (activeCategory === 'favorites') {
      result = result.filter((item) => profile.favorites?.includes(item.name));
    } else if (activeCategory !== 'all') {
      result = result.filter((item) => matchesDrinkCategory(item.name, activeCategory));
    }

    if (sortBy === 'name-asc') {
      result.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortBy === 'name-desc') {
      result.sort((a, b) => b.name.localeCompare(a.name));
    } else if (sortBy === 'price-asc') {
      result.sort((a, b) => Number(a.price) - Number(b.price));
    } else if (sortBy === 'price-desc') {
      result.sort((a, b) => Number(b.price) - Number(a.price));
    }

    return result;
  }, [menuItems, activeCategory, searchQuery, sortBy, profile.favorites]);

  function handleStartCustomize(drinkItem) {
    if (isNonCustomizable(drinkItem?.name)) {
      addItem(buildNonCustomizableCartItem(drinkItem));
      setQuickToast(`Added ${drinkItem.name} to your bag`);
      setTimeout(() => setQuickToast(''), 2500);
      return;
    }
    setCustomizingItem(drinkItem);
    setInitialCustomData(null);
    setEditingCartIndex(null);
  }

  function handleEditCartItem(cartItem, index) {
    const qty = cartItem.quantity || 1;
    const unit = Number(cartItem.unitPrice) || ((Number(cartItem.itemTotal) || 0) / qty);
    const derivedBase = Math.max(
      0,
      unit - (cartItem.addOns?.length || 0) * 0.50 - (cartItem.size === 'Large' ? LARGE_SIZE_SURCHARGE : 0)
    );
    const rawMenu = menuItems.find((m) => m.name === cartItem.productName) || {
      name: cartItem.productName,
      price: cartItem.basePrice || derivedBase,
      constituentItems: cartItem.constituentItems || []
    };
    setCustomizingItem(rawMenu);
    setInitialCustomData(cartItem);
    setEditingCartIndex(index);
  }

  function handleSaveCustomization(customizedPayload) {
    if (editingCartIndex !== null) {
      updateItem(editingCartIndex, customizedPayload);
      setEditingCartIndex(null);
      setIsCartOpen(true);
    } else {
      addItem(customizedPayload);
    }
    setCustomizingItem(null);
    setInitialCustomData(null);
  }

  function handleSelectRecommendedDrink(rawDrink, customizedPayload, quizTraits) {
    setLastQuizTraits(quizTraits);
    const itemToCustomize = rawDrink || menuItems.find((m) => m.name === customizedPayload.productName) || {
      name: customizedPayload.productName,
      price: customizedPayload.basePrice || customizedPayload.itemTotal,
      constituentItems: []
    };
    setCustomizingItem(itemToCustomize);
    setInitialCustomData(customizedPayload);
    setEditingCartIndex(null);
  }

  function handleDirectAddToCart(customizedPayload, quizTraits) {
    setLastQuizTraits(quizTraits);
    addItem(customizedPayload);
    setIsCartOpen(true);
  }

  return (
    <div className={`customer-order-root ${isMobile ? 'is-mobile-view' : 'is-desktop-view'} ${isSimulated ? 'is-simulated-view' : ''}`}>
      {/* Brand Header */}
      <header className="customer-nav-header">
        <div
          className="nav-brand-wrap"
          onClick={() => {
            if (!isSimulated) {
              navigate('/');
            }
          }}
          style={{ cursor: isSimulated ? 'default' : 'pointer' }}
          role={isSimulated ? undefined : "button"}
          tabIndex={isSimulated ? undefined : 0}
          onKeyDown={(e) => {
            if (!isSimulated && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              navigate('/');
            }
          }}
          title={isSimulated ? undefined : "Return to Portal"}
        >
          <span className="brand-logo-icon">🧋</span>
          <div>
            <h1 className="brand-heading">Troupe 04 Boba</h1>
            <span className="brand-sub">Handcrafted · Online Ordering</span>
          </div>
        </div>

        <div className="nav-actions-wrap">
          <button
            type="button"
            className="nav-profile-btn"
            onClick={() => setIsProfileOpen(true)}
            aria-label="Customer Profile & Past Orders"
          >
            <span className="profile-btn-icon">👤</span>
            <span className="profile-btn-name">
              {profile.name ? profile.name.split(' ')[0] : 'My Account'}
            </span>
          </button>

          <button
            type="button"
            className="nav-cart-btn"
            onClick={() => setIsCartOpen(true)}
            aria-label="View Shopping Bag"
          >
            <span className="cart-btn-icon">🛍️</span>
            {totalItemCount > 0 && (
              <span className="cart-badge-count">{totalItemCount}</span>
            )}
            {!isMobile && (
              <span className="cart-btn-subtotal">${subtotal.toFixed(2)}</span>
            )}
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main className="customer-main-content">
        {/* Order Confirmation Screen */}
        {lastOrderPlaced ? (
          <section className="customer-confirmed-screen">
            <div className="confirmed-badge-icon">✓</div>
            <h2 className="confirmed-title">Order Received!</h2>
            <p className="confirmed-tagline">
              Thanks <strong>{lastOrderPlaced.customerName}</strong>, our baristas are preparing your drink fresh.
            </p>

            <div className="confirmed-ticket-card">
              <div className="ticket-header-row">
                <span className="ticket-label">Order Number</span>
                <span className="ticket-id">#{lastOrderPlaced.orderId}</span>
              </div>
              <div className="ticket-pickup-row">
                <span className="pickup-tag-title">Estimated Pickup Time</span>
                <span className="pickup-tag-time">{lastOrderPlaced.pickupTime}</span>
              </div>
              <div className="ticket-items-list">
                {lastOrderPlaced.itemsPlaced?.map((item, i) => (
                  <div key={i} className="ticket-item-row">
                    <span>1× {item.productName} ({item.size})</span>
                    <span>${Number(item.itemTotal || 0).toFixed(2)}</span>
                  </div>
                ))}
                <div className="ticket-total-row">
                  <strong>Total Paid</strong>
                  <strong>${Number(lastOrderPlaced.total || 0).toFixed(2)}</strong>
                </div>
              </div>

              {/* Live Status Tracker */}
              {(() => {
                const norm = (liveOrderStatus || 'in queue').toLowerCase();
                const isReceived = true;
                const isBrewing = norm === 'preparing' || norm === 'in progress' || norm === 'brewing' || norm === 'ready' || norm === 'completed';
                const isReady = norm === 'ready' || norm === 'completed';

                return (
                  <>
                    <div className="order-live-tracker">
                      <div className={`tracker-step ${isReceived ? 'completed' : ''}`}>
                        <span className="step-circle">✓</span>
                        <span className="step-label">Received</span>
                      </div>
                      <div className={`tracker-line ${isBrewing ? 'active' : ''}`} />
                      <div className={`tracker-step ${isReady ? 'completed' : isBrewing ? 'in-progress' : ''}`}>
                        <span className="step-circle">{isReady ? '✓' : '🧋'}</span>
                        <span className="step-label">Brewing</span>
                      </div>
                      <div className={`tracker-line ${isReady ? 'active' : ''}`} />
                      <div className={`tracker-step ${isReady ? 'completed' : ''}`}>
                        <span className="step-circle">{isReady ? '🎉' : '🛍️'}</span>
                        <span className="step-label">{isReady ? 'Ready for Pickup!' : 'Counter Pickup'}</span>
                      </div>
                    </div>

                    {/* Live Order Status, SMS Text & Email Notification Updates */}
                    <OrderNotificationSystem
                      orderId={lastOrderPlaced.orderId}
                      customerPhone={lastOrderPlaced.customerPhone}
                      customerEmail={lastOrderPlaced.customerEmail}
                      smsConsent={lastOrderPlaced.smsConsent}
                      emailConsent={lastOrderPlaced.emailConsent}
                      currentStatus={liveOrderStatus}
                      onStatusChange={(status) => setLiveOrderStatus(status)}
                      isMobile={isMobile}
                      isSimulated={isSimulated}
                    />

                    {/* Beyond Feature 2: Post-Order Recommendation Feedback Loop */}
                    <RecommendationFeedbackCard
                      orderedDrinks={lastOrderPlaced.itemsPlaced || []}
                      quizTraits={lastQuizTraits}
                      orderId={lastOrderPlaced.orderId}
                    />
                  </>
                );
              })()}
            </div>

            <button
              type="button"
              className="new-order-btn"
              onClick={() => {
                setLastOrderPlaced(null);
                setLiveOrderStatus('In Queue');
                try {
                  localStorage.removeItem('active_customer_order');
                } catch {}
              }}
            >
              Order Another Drink
            </button>
          </section>
        ) : (
          <>
            {/* Promo Banner */}
            <section className="customer-promo-banner">
              <div className="promo-text-wrap">
                <span className="promo-pill">⚡ Order Ahead Online</span>
                <h2>Skip the Line &amp; Pick Up Fast</h2>
                <p>Customize sweetness, ice, and premium toppings with instant counter pickup.</p>
              </div>
            </section>

            {/* Search & Categories Bar */}
            <div className="customer-filter-toolbar">
              <div className="customer-search-input-wrap">
                <span className="search-icon">🔍</span>
                <input
                  type="text"
                  placeholder="Search boba, matcha, teas..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="customer-search-input"
                />
                {searchQuery && (
                  <button
                    type="button"
                    className="search-clear-btn"
                    onClick={() => setSearchQuery('')}
                  >
                    ✕
                  </button>
                )}
              </div>

              <div className="customer-categories-scroll">
                <button
                  type="button"
                  className="category-pill"
                  onClick={() => setIsRecommendationModalOpen(true)}
                  style={{
                    background: '#d9f0e1',
                    borderColor: '#2e6f5e',
                    color: '#2e6f5e',
                    fontWeight: 800
                  }}
                >
                  ✨ Find Me a Drink
                </button>
                {MENU_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    className={`category-pill ${activeCategory === cat.id ? 'active' : ''}`}
                    onClick={() => setActiveCategory(cat.id)}
                  >
                    {cat.icon} {cat.label}
                  </button>
                ))}
                {profile.favorites && profile.favorites.length > 0 && (
                  <button
                    type="button"
                    className={`category-pill ${activeCategory === 'favorites' ? 'active' : ''}`}
                    onClick={() => setActiveCategory('favorites')}
                  >
                    ❤️ Favorites ({profile.favorites.length})
                  </button>
                )}
              </div>

              <div className="customer-sort-wrap">
                <label htmlFor="customer-sort-select">Sort:</label>
                <select
                  id="customer-sort-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="customer-sort-dropdown"
                >
                  <option value="default">Featured</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="name-asc">Name (A → Z)</option>
                  <option value="name-desc">Name (Z → A)</option>
                </select>
              </div>
            </div>

            {/* Live Ordered Already Banner (Desktop & Mobile) */}
            {items.length > 0 && (
              <div className="customer-ordered-already-bar" role="region" aria-label="Items already in your order">
                <div className="ordered-already-info">
                  <strong>Your Order So Far ({totalItemCount} {totalItemCount === 1 ? 'item' : 'items'} · ${subtotal.toFixed(2)}):</strong>{' '}
                  <span className="ordered-already-items">
                    {items
                      .map((it) => `${(it.quantity || 1) > 1 ? `${it.quantity}x ` : ''}${it.productName}`)
                      .join(' • ')}
                  </span>
                </div>
                <button
                  type="button"
                  className="ordered-already-btn"
                  onClick={() => setIsCartOpen(true)}
                >
                  Review &amp; Pay →
                </button>
              </div>
            )}

            {quickToast && (
              <div className="customer-quick-toast" role="status">
                ✓ {quickToast}
              </div>
            )}

            {/* Menu Grid */}
            {loading ? (
              <div className="customer-loading-grid">
                <p>Brewing our drink list...</p>
              </div>
            ) : error ? (
              <div className="customer-error-grid">
                <p>{error}</p>
              </div>
            ) : (
              <div className="customer-drinks-grid">
                {filteredMenu.map((drink) => {
                  const isFav = profile.favorites?.includes(drink.name);
                  const badges = getDrinkBadges(drink.name);
                  const nonCust = isNonCustomizable(drink.name);
                  return (
                    <article key={drink.id || drink.name} className="drink-card">
                      {badges.length > 0 && (
                        <div className="drink-card-badges">
                          {badges.map((b, i) => (
                            <span key={i} className={`drink-card-badge drink-card-badge--${b.type}`}>
                              {b.label}
                            </span>
                          ))}
                        </div>
                      )}
                      <button
                        type="button"
                        className={`drink-fav-heart ${isFav ? 'is-fav' : ''}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleFavorite(drink.name);
                        }}
                        title={isFav ? 'Remove from favorites' : 'Add to favorites'}
                        aria-label={`Favorite ${drink.name}`}
                      >
                        {isFav ? '❤️' : '🤍'}
                      </button>

                      <div className="drink-card-visual" onClick={() => handleStartCustomize(drink)}>
                        <DrinkIcon name={drink.name} size={isMobile ? 54 : 68} />
                      </div>

                      <div className="drink-card-body" onClick={() => handleStartCustomize(drink)}>
                        <h3 className="drink-card-name">{drink.name}</h3>
                        <span className="drink-card-price">${Number(drink.price).toFixed(2)}</span>
                      </div>

                      <button
                        type="button"
                        className="drink-card-add-btn"
                        onClick={() => handleStartCustomize(drink)}
                      >
                        {nonCust ? 'Add to Bag' : 'Customize & Add'}
                      </button>
                    </article>
                  );
                })}

                {filteredMenu.length === 0 && (
                  <div className="no-drinks-fallback">
                    <p>No drinks found matching your selection.</p>
                    <button
                      type="button"
                      className="reset-filters-btn"
                      onClick={() => {
                        setSearchQuery('');
                        setActiveCategory('all');
                      }}
                    >
                      Show All Drinks
                    </button>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </main>

      {/* Mobile Sticky Floating Bag Bar */}
      {isMobile && totalItemCount > 0 && !lastOrderPlaced && (
        <aside className="mobile-floating-cart-bar" aria-label="Cart Summary Bar">
          <div className="floating-cart-info">
            <span className="floating-cart-count">{totalItemCount} {totalItemCount === 1 ? 'item' : 'items'}</span>
            <span className="floating-cart-total">${subtotal.toFixed(2)}</span>
          </div>
          <button
            type="button"
            className="floating-cart-btn"
            onClick={() => setIsCartOpen(true)}
          >
            View Bag →
          </button>
        </aside>
      )}

      {/* Modals & Drawers */}
      {customizingItem && (
        <CustomerCustomizationModal
          item={customizingItem}
          initialData={initialCustomData}
          defaultHot={activeCategory === 'hot'}
          onClose={() => {
            setCustomizingItem(null);
            setInitialCustomData(null);
            setEditingCartIndex(null);
          }}
          onConfirm={handleSaveCustomization}
          isMobile={isMobile}
          isSimulated={isSimulated}
        />
      )}

      <CustomerCartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        onEditItem={handleEditCartItem}
        onOrderSuccess={(orderData) => {
          setIsCartOpen(false);
          setLiveOrderStatus('In Queue');
          setLastOrderPlaced(orderData);
        }}
        isMobile={isMobile}
        isSimulated={isSimulated}
      />

      <CustomerProfileModal
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        isMobile={isMobile}
        isSimulated={isSimulated}
      />

      <DrinkRecommendationModal
        isOpen={isRecommendationModalOpen}
        onClose={() => setIsRecommendationModalOpen(false)}
        menuItems={menuItems}
        onSelectRecommendedDrink={handleSelectRecommendedDrink}
        onDirectAddToCart={handleDirectAddToCart}
        isMobile={isMobile}
        isSimulated={isSimulated}
      />

      {/* AI Assistant Chat Bot */}
      <AIAssistant
        isSimulated={isSimulated}
        isMobile={isMobile}
        hasCartBar={isMobile && totalItemCount > 0 && !lastOrderPlaced}
      />
    </div>
  );
}
