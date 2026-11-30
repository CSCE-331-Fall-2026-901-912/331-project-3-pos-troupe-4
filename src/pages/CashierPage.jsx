import { useEffect, useState, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { getMenuItems } from '../api';
import ProductSlot from '../components/Cashier/ProductSlot';
import CustomizePanel from '../components/Cashier/CustomizePanel';
import WeatherBadge from '../components/Kiosk/WeatherBadge';
import { useCart } from '../components/Cashier/CartHandling';
import '../page-styles/Cashier.css';
import '../styles.css';

const CATEGORIES = [
  { id: 'all', label: 'All Drinks', icon: '🥤' },
  { id: 'milk-tea', label: 'Milk Tea', icon: '🧋' },
  { id: 'fruit-tea', label: 'Fruit Tea', icon: '🍓' },
  { id: 'coffee', label: 'Coffee & Caffeine', icon: '☕' },
  { id: 'seasonal', label: 'Seasonal Specials', icon: '❄️' },
  { id: 'hot', label: 'Hot Drinks', icon: '🔥' },
];

export default function CashierPage({ initialCustomizing = null }) {
  const [menu, setMenu] = useState([]);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const navigate = useNavigate();
  const location = useLocation();
  const [placedOrderId, setPlacedOrderId] = useState(location.state?.orderId || null);

  const [customizing, setCustomizing] = useState(() => {
    if (initialCustomizing) return initialCustomizing;
    if (location.state?.modifyProduct) {
      return {
        product: location.state.modifyProduct,
        editIndex: location.state.editIndex,
        existingItem: location.state.existingItem,
      };
    }
    if (location.state?.product) {
      return {
        product: location.state.product,
        editIndex: location.state.editIndex,
        existingItem: location.state.existingItem,
        defaultHot: location.state.defaultHot,
      };
    }
    return null;
  });

  const { items, updateQuantity, removeItem, clearCart, subtotal, tax, total } = useCart();

  useEffect(() => {
    if (location.state?.orderId) {
      setPlacedOrderId(location.state.orderId);
      window.history.replaceState({}, document.title);
    }
    if (location.state?.modifyProduct || location.state?.product) {
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);

  useEffect(() => {
    async function loadMenu() {
      try {
        const data = await getMenuItems();
        setMenu(data || []);
      } catch (error) {
        console.error('Error loading menu: ', error);
      }
    }
    loadMenu();
  }, []);

  const filteredProducts = useMemo(() => {
    let list = menu.filter((p) => p.name.toLowerCase() !== 'test');
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((p) => p.name.toLowerCase().includes(q));
    }
    if (activeCategory === 'milk-tea') {
      list = list.filter((p) => /milk\s*tea|pearl/i.test(p.name));
    } else if (activeCategory === 'fruit-tea') {
      list = list.filter(
        (p) =>
          /green|peach|mango|burst|lychee|berry|lemonade|fruit/i.test(p.name) &&
          !/milk\s*tea|pearl/i.test(p.name)
      );
    } else if (activeCategory === 'coffee') {
      list = list.filter((p) => /coffee|creama|chai|thai|black|oolong/i.test(p.name));
    } else if (activeCategory === 'seasonal') {
      list = list.filter((p) => /toffee|lavender|hokkaido|caramel|burst/i.test(p.name));
    } else if (activeCategory === 'hot') {
      list = list.filter((p) =>
        /chai|coffee|creama|honey chai|honey tea|honey oolong|black milk|brown sugar/i.test(p.name)
      );
    }
    return list;
  }, [menu, search, activeCategory]);

  function handleSelect(product) {
    setCustomizing({
      product,
      defaultHot: activeCategory === 'hot',
      editIndex: null,
      existingItem: null,
    });
  }

  function handleModify(item, index) {
    const matched = menu.find((p) => p.name.toLowerCase() === item.productName.toLowerCase());
    const qty = item.quantity || 1;
    const product = matched || {
      name: item.productName,
      price: item.unitPrice || ((item.itemTotal || 0) / qty),
      constituentItems: item.constituentItems || [],
    };
    setCustomizing({
      product,
      editIndex: index,
      existingItem: item,
      defaultHot: item.temperature === 'Hot' || (item.ice && item.ice.includes('Hot')),
    });
  }

  return (
    <div className="cashier">
      <section className="cashier__left">
        {placedOrderId && (
          <div className="cashier__order-success">
            <span>✓ Order <strong>#{placedOrderId}</strong> placed successfully!</span>
            <button type="button" onClick={() => setPlacedOrderId(null)}>✕</button>
          </div>
        )}

        {customizing ? (
          <CustomizePanel
            product={customizing.product}
            editIndex={customizing.editIndex}
            existingItem={customizing.existingItem}
            defaultHot={customizing.defaultHot}
            onDone={() => setCustomizing(null)}
          />
        ) : (
          <>
            <div className="cashier__header-controls">
              <div className="cashier__header-top-row">
                <input
                  className="cashier__search"
                  placeholder="🔍 Search drinks (e.g. Taro, Chai, Berry)..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <WeatherBadge />
              </div>

              <nav className="cashier__tabs" aria-label="Menu categories">
                {CATEGORIES.map((cat) => {
                  const isActive = activeCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      className={`cashier__tab ${isActive ? 'cashier__tab--active' : ''}`}
                      onClick={() => setActiveCategory(cat.id)}
                    >
                      <span className="cashier__tab-icon">{cat.icon}</span>
                      <span className="cashier__tab-label">{cat.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="cashier__grid">
              {filteredProducts.map((product) => (
                <ProductSlot key={product.name} product={product} onSelect={handleSelect} />
              ))}
              {filteredProducts.length === 0 && (
                <div className="cashier__empty-grid">
                  <p>No drinks found matching &ldquo;{search}&rdquo; in this category.</p>
                </div>
              )}
            </div>
          </>
        )}
      </section>

      <aside className="cashier__order">
        <div className="cashier__order-header">
          <h3>Current Order</h3>
          {items && items.length > 0 && (
            <span className="cashier__order-count">
              {items.reduce((s, it) => s + (it.quantity || 1), 0)} items
            </span>
          )}
        </div>

        <div className="cashier__cart">
          {(!items || items.length === 0) ? (
            <p className="none"> Cart is Empty. <br /> Select a drink to customize &amp; add.</p>
          ) : (
            items.map((item, index) => {
              const qty = item.quantity || 1;
              const unitPrice = item.unitPrice || ((item.itemTotal || 0) / qty);
              const isLarge = item.size === 'Large';
              const isHot = item.temperature === 'Hot' || (item.ice && item.ice.includes('Hot'));

              return (
                <div key={index} className="cashier__cart-item">
                  <div className="cashier__cart-item-header">
                    <div className="cashier__cart-item-info">
                      <div className="cashier__cart-item-title-row">
                        <span className="cashier__cart-item-name">{item.productName}</span>
                        <span className={`cashier__size-pill ${isLarge ? 'cashier__size-pill--large' : 'cashier__size-pill--regular'}`}>
                          {isLarge ? 'Large (24oz)' : 'Regular (16oz)'}
                        </span>
                        {isHot && (
                          <span className="cashier__temp-pill">🔥 Hot</span>
                        )}
                      </div>
                    </div>

                    <span className="cashier__cart-item-price">
                      ${(item.itemTotal || 0).toFixed(2)}
                    </span>
                  </div>

                  {/* Quantity Stepper & Edit/Delete Controls */}
                  <div className="cashier__cart-item-controls">
                    <div className="cashier__qty-ctrl">
                      <button
                        type="button"
                        className="cashier__qty-btn"
                        onClick={() => updateQuantity(index, qty - 1)}
                        title="Decrease quantity"
                        aria-label={`Decrease quantity of ${item.productName}`}
                      >
                        −
                      </button>
                      <span className="cashier__qty-count">{qty}</span>
                      <button
                        type="button"
                        className="cashier__qty-btn"
                        onClick={() => updateQuantity(index, qty + 1)}
                        title="Increase quantity"
                        aria-label={`Increase quantity of ${item.productName}`}
                      >
                        +
                      </button>
                      {qty > 1 && (
                        <span className="cashier__unit-price">
                          (${unitPrice.toFixed(2)} ea)
                        </span>
                      )}
                    </div>

                    <div className="cashier__cart-item-btns">
                      <button
                        type="button"
                        className="cashier__cart-btn cashier__cart-btn--edit"
                        onClick={() => handleModify(item, index)}
                        title="Modify drink"
                        aria-label={`Modify ${item.productName}`}
                      >
                        ✎
                      </button>
                      <button
                        type="button"
                        className="cashier__cart-btn cashier__cart-btn--remove"
                        onClick={() => removeItem(index)}
                        title="Remove item"
                        aria-label={`Remove ${item.productName}`}
                      >
                        ✕
                      </button>
                    </div>
                  </div>

                  {((item.addOns && item.addOns.length > 0) || (item.removed && item.removed.length > 0) || item.ice || item.sugar) && (
                    <div className="cashier__cart-item-customizations">
                      {item.addOns && item.addOns.length > 0 && (
                        <div className="cashier__cart-custom-line">+ {item.addOns.join(', ')}</div>
                      )}
                      {item.ice && <div className="cashier__cart-custom-line">{item.ice}</div>}
                      {item.sugar && <div className="cashier__cart-custom-line">{item.sugar}</div>}
                      {item.removed && item.removed.length > 0 && (
                        <div className="cashier__cart-custom-line cashier__cart-custom-line--omitted">No {item.removed.join(', ')}</div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        <div className="cashier__totals">
          <div><span>Subtotal:</span><span>${subtotal.toFixed(2)}</span></div>
          <div><span>Tax (8.25%):</span> <span> ${tax.toFixed(2)}</span></div>
          <div className="cashier__grand"><span>Total:</span><span>${total.toFixed(2)}</span></div>
        </div>

        <div className="cashier__actions">
          <button
            type="button"
            className="btn btn--danger"
            onClick={clearCart}
            disabled={!items || items.length === 0}
          >
            Clear
          </button>
          <button
            type="button"
            className="btn btn--green"
            onClick={() => navigate('/cashier/cart')}
            disabled={!items || items.length === 0}
          >
            Review &amp; Checkout
          </button>
        </div>
      </aside>
    </div>
  );
}
