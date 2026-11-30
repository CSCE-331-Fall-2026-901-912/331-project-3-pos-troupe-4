import { useEffect, useState } from 'react';
import { useLocation, useNavigate, Navigate } from 'react-router-dom';
import { getAddableItems } from '../api';
import { useCart, ADDON_PRICE, LARGE_SIZE_SURCHARGE } from '../components/Cashier/CartHandling';
import DrinkIcon from '../components/Kiosk/DrinkIcon';

const ICE_OPTIONS = ['- No Ice', '- Less Ice', 'Regular Ice', '+ Extra Ice'];
const SUGAR_OPTIONS = ['- Less Sugar', '- Half Sugar', 'Regular Sugar', '+ Extra Sugar'];

export default function CustomizePage() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const { addItem, updateItem } = useCart();

  const editIndex = state?.editIndex;
  const existingItem = state?.existingItem;

  const [addable, setAddable] = useState([]);
  const [size, setSize] = useState(existingItem?.size || 'Regular');
  const [quantity, setQuantity] = useState(existingItem?.quantity || 1);
  const [temperature, setTemperature] = useState(
    existingItem?.temperature || (state?.defaultHot ? 'Hot' : 'Cold')
  );
  const [removed, setRemoved] = useState(existingItem?.removed || []);
  const [addOns, setAddOns] = useState(existingItem?.addOns || []);
  const [ice, setIce] = useState(existingItem?.ice || '');
  const [sugar, setSugar] = useState(existingItem?.sugar || '');

  useEffect(() => {
    async function loadAddable() {
      try {
        const data = await getAddableItems();
        setAddable(data || []);
      } catch (error) {
        console.error('Error loading add-ins:', error);
      }
    }
    loadAddable();
  }, []);

  if (!state) {
    return <Navigate to="/cashier" />;
  }

  const product = state.product;

  function toggle(list, setList, name) {
    if (list.includes(name)) {
      setList(list.filter((n) => n !== name));
    } else {
      setList([...list, name]);
    }
  }

  const basePrice = Number(product?.price) || 0;
  const sizeCost = size === 'Large' ? LARGE_SIZE_SURCHARGE : 0;
  const addOnsCost = (addOns?.length || 0) * ADDON_PRICE;
  const unitPrice = basePrice + sizeCost + addOnsCost;
  const itemTotal = Number((unitPrice * quantity).toFixed(2));

  function handleAdd() {
    const finalConstituents = [
      ...(product.constituentItems || []),
      ...(size === 'Large' ? ['24oz cup'] : [])
    ];

    const customized = {
      productName: product.name,
      size,
      quantity,
      unitPrice,
      temperature,
      constituentItems: finalConstituents,
      removed,
      addOns,
      ice: temperature === 'Hot' ? '🔥 Hot Drink (No Ice)' : (ice || 'Regular Ice'),
      sugar: sugar || 'Regular Sugar',
      itemTotal
    };

    if (editIndex !== undefined && editIndex !== null) {
      updateItem(editIndex, customized);
    } else {
      addItem(customized);
    }
    navigate('/cashier');
  }

  const isPackaging = (name) => /cup|lid|napkin|straw|sleeve/i.test(name);
  const removableConstituents = (product.constituentItems || []).filter(
    (name) => !isPackaging(name)
  );

  return (
    <div className="custom">
      <header className="custom__header">
        <button type="button" className="btn btn--outline" onClick={() => navigate('/cashier')}>
          ← Back to Register
        </button>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flex: 1 }}>
          <DrinkIcon name={product.name} size={50} />
          <div>
            <h2 style={{ margin: 0 }}>
              {editIndex != null ? 'Modifying:' : 'Customizing:'} {product.name}
            </h2>
            <div style={{ display: 'flex', gap: '8px', marginTop: '4px', fontSize: '0.88rem', color: '#64748b' }}>
              <span>Base: ${basePrice.toFixed(2)}</span>
              <span>•</span>
              <strong style={{ color: '#2E6F5E' }}>
                ${unitPrice.toFixed(2)} each {quantity > 1 ? `× ${quantity} = $${itemTotal.toFixed(2)}` : ''}
              </strong>
            </div>
          </div>
        </div>
        <button type="button" className="btn btn--primary" onClick={handleAdd}>
          {editIndex != null ? 'Save Changes' : `Add ${quantity} to Order • $${itemTotal.toFixed(2)}`}
        </button>
      </header>

      {/* 1. Drink Size (Large vs Regular) */}
      <section className="custom__section">
        <h4>1. Select Size:</h4>
        <div className="custom__row">
          <button
            type="button"
            className={`chip chip--big ${size === 'Regular' ? 'chip--selected' : ''}`}
            onClick={() => setSize('Regular')}
          >
            <strong>Regular (16 oz)</strong>
            <small style={{ color: '#64748b', marginTop: '2px' }}>Standard base price</small>
          </button>
          <button
            type="button"
            className={`chip chip--big ${size === 'Large' ? 'chip--selected' : ''}`}
            onClick={() => setSize('Large')}
          >
            <strong>Large (24 oz)</strong>
            <small style={{ color: '#2E6F5E', fontWeight: 700, marginTop: '2px' }}>
              +${LARGE_SIZE_SURCHARGE.toFixed(2)}
            </small>
          </button>
        </div>
      </section>

      {/* 2. Quantity Selector */}
      <section className="custom__section">
        <h4>2. Quantity (Add Multiple at Once):</h4>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div className="custom__qty-box" style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '4px 8px' }}>
            <button
              type="button"
              className="btn btn--outline"
              style={{ width: '36px', height: '36px', padding: 0, fontWeight: 700, fontSize: '1.2rem' }}
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              disabled={quantity <= 1}
            >
              −
            </button>
            <span style={{ fontSize: '1.2rem', fontWeight: 800, minWidth: '32px', textAlign: 'center', color: '#1e293b' }}>
              {quantity}
            </span>
            <button
              type="button"
              className="btn btn--outline"
              style={{ width: '36px', height: '36px', padding: 0, fontWeight: 700, fontSize: '1.2rem' }}
              onClick={() => setQuantity((q) => q + 1)}
            >
              +
            </button>
          </div>

          <div style={{ display: 'flex', gap: '6px' }}>
            {[1, 2, 3, 5].map((preset) => (
              <button
                key={preset}
                type="button"
                className={`chip ${quantity === preset ? 'chip--selected' : ''}`}
                style={{ minHeight: '38px', padding: '0.4rem 0.85rem' }}
                onClick={() => setQuantity(preset)}
              >
                {preset} {preset === 1 ? 'drink' : 'drinks'}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Temperature: Hot vs Cold */}
      <section className="custom__section">
        <h4>3. Temperature &amp; Serving Style:</h4>
        <div className="custom__row">
          <button
            type="button"
            className={`chip chip--big ${temperature === 'Cold' ? 'chip--selected' : ''}`}
            onClick={() => {
              setTemperature('Cold');
              if (ice.includes('Hot')) setIce('Regular Ice');
            }}
          >
            <strong>🧊 Cold / Iced</strong>
            <small style={{ color: '#64748b', marginTop: '2px' }}>Freshly shaken over ice</small>
          </button>
          <button
            type="button"
            className={`chip chip--big ${temperature === 'Hot' ? 'chip--selected' : ''}`}
            onClick={() => {
              setTemperature('Hot');
              setIce('🔥 Hot Drink (No Ice)');
            }}
          >
            <strong>🔥 Hot Drink</strong>
            <small style={{ color: '#c2410c', fontWeight: 600, marginTop: '2px' }}>Steamed hot &amp; cozy</small>
          </button>
        </div>
      </section>

      {/* 4. Ice & Sweetness (Only show ice options if Cold) */}
      <section className="custom__section">
        <h4>4. Sweetness &amp; Ice Level:</h4>
        <div className="custom__row">
          {temperature === 'Cold' ? (
            ICE_OPTIONS.map((option) => (
              <button
                key={option}
                type="button"
                className={`chip chip--big ${ice === option || (!ice && option === 'Regular Ice') ? 'chip--selected' : ''}`}
                onClick={() => setIce(option)}
              >
                {option}
              </button>
            ))
          ) : (
            <div style={{ padding: '8px 14px', background: '#ffedd5', border: '1px solid #fed7aa', borderRadius: '8px', color: '#c2410c', fontWeight: 600, fontSize: '0.9rem' }}>
              🔥 Served hot without ice
            </div>
          )}

          {SUGAR_OPTIONS.map((option) => (
            <button
              key={option}
              type="button"
              className={`chip chip--big ${sugar === option || (!sugar && option === 'Regular Sugar') ? 'chip--selected' : ''}`}
              onClick={() => setSugar(option)}
            >
              {option}
            </button>
          ))}
        </div>
      </section>

      {/* 5. Base Recipe Ingredients */}
      <section className="custom__section">
        <h4>5. Base Recipe Ingredients (click to omit/remove):</h4>
        <div className="custom__row">
          {removableConstituents.length === 0 && (
            <span className="muted">Standard base recipe (no modifiable base ingredients).</span>
          )}
          {removableConstituents.map((name) => (
            <button
              key={name}
              type="button"
              className={removed.includes(name) ? 'chip chip--off' : 'chip chip--on'}
              onClick={() => toggle(removed, setRemoved, name)}
            >
              {removed.includes(name) ? '✕ Omit ' : '✓ Include '} {name}
            </button>
          ))}
        </div>
      </section>

      {/* 6. Add-ins & Toppings */}
      <section className="custom__section">
        <h4>6. Available Add-ins &amp; Toppings (+${ADDON_PRICE.toFixed(2)} each):</h4>
        <div className="custom__grid">
          {addable.map((name) => (
            <button
              key={name}
              type="button"
              className={addOns.includes(name) ? 'chip chip--big chip--selected' : 'chip chip--big'}
              onClick={() => toggle(addOns, setAddOns, name)}
            >
              <strong>+{name}</strong>
              <small style={{ color: '#2E6F5E', fontWeight: 600, marginTop: '2px' }}>
                +${ADDON_PRICE.toFixed(2)}
              </small>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
