import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import '../page-styles/KioskMainPage.css';
import { getMenuItems } from '../api';
import { useKioskCart, ADDON_PRICE } from '../components/Kiosk/KioskCartHandling';
import CustomizationScreen from '../components/Kiosk/KioskCustomization';
import CheckoutScreen from '../components/Kiosk/KioskCheckout';
import DrinkIcon from '../components/Kiosk/DrinkIcon';
import WeatherBadge from '../components/Kiosk/WeatherBadge';
import RecommendationQuiz from '../components/Kiosk/RecommendationQuiz';
import WeatherIcon from '../components/Kiosk/WeatherIcon';
import {
  matchesDrinkCategory,
  MENU_CATEGORIES,
  getDrinkBadges,
  LARGE_SIZE_SURCHARGE,
  isNonCustomizable,
  buildNonCustomizableCartItem,
} from '../utils/drinkCategories';

export default function KioskPage() {
  const navigate = useNavigate();
  const { items, addItem, updateItem, subtotal, totalItemCount } = useKioskCart();
  const [menuItems, setMenuItems] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedItem, setSelectedItem] = useState(null);
  const [editingIndex, setEditingIndex] = useState(null);
  const [initialCustomization, setInitialCustomization] = useState(null);
  const [showCheckout, setShowCheckout] = useState(false);
  const [orderConfirmed, setOrderConfirmed] = useState(false);
  const [confirmedOrderId, setConfirmedOrderId] = useState(null);
  const [showQuiz, setShowQuiz] = useState(false);
  const [quickToast, setQuickToast] = useState('');

  // Sorting & Filtering state
  const [category, setCategory] = useState('all');
  const [sortBy, setSortBy] = useState('default');
  const [search, setSearch] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadMenu() {
      try {
        const data = await getMenuItems();
        if (!cancelled) setMenuItems(data || []);
      } catch (err) {
        console.error('Error loading menu:', err);
        if (!cancelled) setError("Couldn't load the menu");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadMenu();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!orderConfirmed) return;
    const timer = setTimeout(() => {
      setOrderConfirmed(false);
      setConfirmedOrderId(null);
    }, 20000);
    return () => clearTimeout(timer);
  }, [orderConfirmed]);

  function handleAddToCart(cartItem) {
    if (editingIndex !== null) {
      updateItem(editingIndex, cartItem);
      setEditingIndex(null);
      setInitialCustomization(null);
      setSelectedItem(null);
      setShowCheckout(true);
    } else {
      addItem(cartItem);
      setSelectedItem(null);
    }
  }

  function handleMenuItemClick(item) {
    if (isNonCustomizable(item?.name)) {
      addItem(buildNonCustomizableCartItem(item));
      setQuickToast(`Added ${item.name} to your order`);
      setTimeout(() => setQuickToast(''), 2500);
      return;
    }
    setSelectedItem(item);
  }

  // Filter & Sort Logic
  const processedMenu = useMemo(() => {
    // Filter out internal test products
    let result = menuItems.filter(item => !/^(test|tester)$/i.test(item.name));

    // Filter by search query
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(item => item.name.toLowerCase().includes(q));
    }

    // Filter by category
    if (category !== 'all') {
      result = result.filter(item => matchesDrinkCategory(item.name, category));
    }

    // Sort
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
  }, [menuItems, category, sortBy, search]);

  if (loading) return <p className="kiosk-loading">Loading menu...</p>;
  if (error) return <p className="kiosk-error">Couldn't load the menu.</p>;

  if (orderConfirmed) {
    return (
      <main className="kiosk-container kiosk-confirmed-screen">
        <div className="confirmed-card">
          <div className="confirmed-icon">✓</div>
          <h2>Thank you! Your order has been placed.</h2>
          <div className="order-number-banner">
            <span className="order-number-label">Your Order Number</span>
            <span className="order-number-val">#{confirmedOrderId || '---'}</span>
          </div>
          <p className="confirmed-desc">
            Please watch the pickup counter. Your drink is being prepared now!
          </p>
          <button
            className="checkout-button confirm"
            onClick={() => {
              setOrderConfirmed(false);
              setConfirmedOrderId(null);
            }}
          >
            Start a New Order
          </button>
        </div>
      </main>
    );
  }

  if (selectedItem) {
    return (
      <CustomizationScreen
        item={selectedItem}
        initialCustomization={initialCustomization}
        defaultHot={category === 'hot'}
        onCancel={() => {
          setSelectedItem(null);
          setInitialCustomization(null);
          if (editingIndex !== null) {
            setEditingIndex(null);
            setShowCheckout(true);
          }
        }}
        onConfirm={handleAddToCart}
      />
    );
  }

  if (showQuiz) {
    return (
      <RecommendationQuiz
        menuItems={menuItems}
        onCancel={() => setShowQuiz(false)}
        onSelect={(item, customization) => {
          setSelectedItem(item);
          setInitialCustomization(customization);
          setShowQuiz(false);
        }}
      />
    );
  }

  if (showCheckout) {
    return (
      <CheckoutScreen
        onBack={() => setShowCheckout(false)}
        onModify={(item, index) => {
          const qty = item.quantity || 1;
          const unit = Number(item.unitPrice) || ((Number(item.itemTotal) || 0) / qty);
          const derivedBase = Math.max(
            0,
            unit - (item.addOns?.length || 0) * ADDON_PRICE - (item.size === 'Large' ? LARGE_SIZE_SURCHARGE : 0)
          );
          const menuItem = menuItems.find((m) => m.name === item.productName) || {
            name: item.productName,
            price: derivedBase,
            constituentItems: item.constituentItems || [],
          };
          setSelectedItem(menuItem);
          setInitialCustomization(item);
          setEditingIndex(index);
          setShowCheckout(false);
        }}
        onDone={(orderId) => {
          setShowCheckout(false);
          setConfirmedOrderId(orderId);
          setOrderConfirmed(true);
        }}
      />
    );
  }

  return (
    <main id = "main" className="kiosk-container">
      <header className="kiosk-header">
        <div>
          <h1>Build your drink.</h1>
          <p>Choose an item to get started.</p>
        </div>
        <WeatherBadge />

        <button className='kiosk-quiz-btn' onClick={() => setShowQuiz(true)}>
            Not sure what to get? Take the drink quiz
        </button>

        {/* Search & Sort / Filter Bar */}
        <div className="kiosk-controls">
          <div className="kiosk-search-wrap">
            <input
              type="text"
              placeholder="Search drinks..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="kiosk-search-input"
            />
            {search && (
              <button className="kiosk-clear-btn" onClick={() => setSearch('')}>✕</button>
            )}
          </div>

          <div className="kiosk-category-tabs">
            {MENU_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={`kiosk-tab ${category === cat.id ? 'active' : ''}`}
                onClick={() => setCategory(cat.id)}
              >
                <span>{cat.icon}</span> {cat.label}
              </button>
            ))}
          </div>

          <div className="kiosk-sort-wrap">
            <label htmlFor="kiosk-sort">Sort by:</label>
            <select
              id="kiosk-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="kiosk-sort-select"
            >
              <option value="default">Featured</option>
              <option value="name-asc">Name (A → Z)</option>
              <option value="name-desc">Name (Z → A)</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>
      </header>

      {quickToast && (
        <div className="kiosk-quick-toast" role="status">
          ✓ {quickToast}
        </div>
      )}

      <div className="menu-grid">
        {processedMenu.map((item) => {
          const badges = getDrinkBadges(item.name);
          const nonCust = isNonCustomizable(item.name);
          return (
            <button
              key={item.id ?? item.name}
              className="kiosk-button"
              onClick={() => handleMenuItemClick(item)}
            >
              {badges.length > 0 && (
                <div className="kiosk-card-badges">
                  {badges.map((b, i) => (
                    <span key={i} className={`kiosk-card-badge kiosk-card-badge--${b.type}`}>
                      {b.label}
                    </span>
                  ))}
                </div>
              )}
              <div className="kiosk-drink-icon-wrap">
                <DrinkIcon name={item.name} size={68} />
              </div>
              <span className="name">{item.name}</span>
              <span className="price">${Number(item.price).toFixed(2)}</span>
              <span className="kiosk-card-action">
                {nonCust ? 'Tap to Add' : 'Tap to Customize'}
              </span>
            </button>
          );
        })}
        {processedMenu.length === 0 && (
          <div className="kiosk-no-results">
            <p>No drinks matched your selection.</p>
            <button onClick={() => { setSearch(''); setCategory('all'); }} className="kiosk-reset-btn">
              Reset Filters
            </button>
          </div>
        )}
      </div>

      <footer className="order-bar">
        <div className="order-summary">
          <div>
            <span className="order-count">
              {totalItemCount} {totalItemCount === 1 ? 'item' : 'items'}
            </span>
            <span className="order-subtotal" style={{ marginLeft: '0.85rem' }}>
              Subtotal: ${subtotal.toFixed(2)}
            </span>
          </div>
          {items.length > 0 && (
            <div className="order-bar__items-preview" aria-label="Items currently in your order">
              <strong>Ordered:</strong>{' '}
              {items
                .map((it) => `${(it.quantity || 1) > 1 ? `${it.quantity}x ` : ''}${it.productName}`)
                .join(' • ')}
            </div>
          )}
        </div>

        <button
          className="checkout-button"
          onClick={() => setShowCheckout(true)}
          disabled={items.length === 0}
        >
          Review &amp; Pay →
        </button>
      </footer>
    </main>
  );
}
