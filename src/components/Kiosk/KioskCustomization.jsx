import { useEffect, useState } from 'react';
import '../../page-styles/KioskMainPage.css';
import { getAddableItems } from '../../api';
import { ADDON_PRICE, LARGE_SIZE_SURCHARGE } from './KioskCartHandling';
import DrinkIcon from './DrinkIcon';
import {
  ICE_OPTIONS,
  SUGAR_OPTIONS,
  isSlushyDrink,
  normalizeIce,
  normalizeSugar,
} from '../../utils/drinkCategories';

const labelOf = (x) => (typeof x === 'string' ? x : x?.name || '');
const isPackaging = (name) => /cup|lid|napkin|straw|sleeve|seal|bag/i.test(name);

export default function CustomizationScreen({
  item,
  initialCustomization,
  defaultHot = false,
  onCancel,
  onConfirm,
}) {
  const [addable, setAddable] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const isSlushy = isSlushyDrink(item?.name);
  const initialTemp =
    initialCustomization?.temperature ||
    (isSlushy ? 'Cold' : (defaultHot || /no ice/i.test(initialCustomization?.ice || '') ? 'Hot' : 'Cold'));

  const [size, setSize] = useState(initialCustomization?.size || 'Regular');
  const [quantity, setQuantity] = useState(initialCustomization?.quantity || 1);
  const [temperature, setTemperature] = useState(isSlushy ? 'Cold' : initialTemp);
  const [removed, setRemoved] = useState(initialCustomization?.removed || []);
  const [addIns, setAddIns] = useState((initialCustomization?.addOns || []).map(labelOf));
  const [ice, setIce] = useState(() => {
    const norm = normalizeIce(initialCustomization?.ice, 'Regular Ice');
    if (isSlushy && (norm === 'No Ice' || norm === 'Less Ice' || norm === 'Hot (No Ice)')) {
      return 'Regular Ice';
    }
    return norm;
  });
  const [sugar, setSugar] = useState(normalizeSugar(initialCustomization?.sugar, 'Regular Sugar'));

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const data = await getAddableItems();
        if (!cancelled) setAddable(data);
      } catch (err) {
        console.error('Error loading add-ins:', err);
        if (!cancelled) setError("Couldn't load add-ins");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => { cancelled = true; };
  }, []);

  function toggleRemoved(label) {
    setRemoved((prev) =>
      prev.includes(label) ? prev.filter((l) => l !== label) : [...prev, label]
    );
  }

  function toggleAddIn(addIn) {
    const targetLabel = labelOf(addIn);
    setAddIns((prev) =>
      prev.some((selected) => labelOf(selected) === targetLabel)
        ? prev.filter((selected) => labelOf(selected) !== targetLabel)
        : [...prev, targetLabel]
    );
  }

  const basePrice = Number(item.price) || 0;
  const sizeCost = size === 'Large' ? LARGE_SIZE_SURCHARGE : 0;
  const unitPrice = basePrice + sizeCost + addIns.length * ADDON_PRICE;
  const total = Number((unitPrice * quantity).toFixed(2));

  function handleConfirm() {
    const finalConstituents = [
      ...(item.constituentItems ?? []).map(labelOf),
      ...(size === 'Large' ? ['24oz cup'] : []),
    ];

    onConfirm({
      productName: item.name,
      size,
      quantity,
      unitPrice,
      temperature,
      constituentItems: finalConstituents,
      addOns: addIns.map(labelOf),
      removed,
      ice: temperature === 'Hot' ? 'Hot (No Ice)' : (ice || 'Regular Ice'),
      sugar: sugar || 'Regular Sugar',
      itemTotal: total,
    });
  }

  function ChoiceSection({ title, options, value, onChange }) {
    return (
      <section>
        <h3>{title}</h3>
        <div className="option-grid">
          {options.map((option) => (
            <button
              key={option}
              type="button"
              className={`option-button ${value === option ? 'selected' : ''}`}
              onClick={() => onChange(option)}
            >
              {option}
            </button>
          ))}
        </div>
      </section>
    );
  }

  return (
    <main className="customize-container" style={{ paddingBottom: '9rem' }}>
      <header className="kiosk-custom-header" style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', marginBottom: '1.5rem', paddingBottom: '1rem', borderBottom: '1px solid var(--border, #E5ECE6)' }}>
        <DrinkIcon name={item.name} size={64} />
        <div>
          <h2 style={{ margin: '0 0 0.25rem', color: 'var(--primary-color, #2E6F5E)' }}>
            {initialCustomization ? 'Modifying: ' : 'Customize '}{item.name}
          </h2>
          <span style={{ fontSize: '1rem', color: 'var(--font-muted, #64748b)', fontWeight: 500 }}>
            Base Price: ${basePrice.toFixed(2)} • ${unitPrice.toFixed(2)} each
          </span>
        </div>
      </header>

      {/* Size */}
      <section>
        <h3>Size</h3>
        <div className="option-grid">
          <button
            type="button"
            className={`option-button ${size === 'Regular' ? 'selected' : ''}`}
            onClick={() => setSize('Regular')}
          >
            Regular (16 oz)
          </button>
          <button
            type="button"
            className={`option-button ${size === 'Large' ? 'selected' : ''}`}
            onClick={() => setSize('Large')}
          >
            Large (24 oz) +${LARGE_SIZE_SURCHARGE.toFixed(2)}
          </button>
        </div>
      </section>

      {/* Quantity */}
      <section>
        <h3>Quantity</h3>
        <div className="kiosk-qty-stepper">
          <button
            type="button"
            className="kiosk-qty-btn"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            disabled={quantity <= 1}
            aria-label="Decrease quantity"
          >
            −
          </button>
          <span className="kiosk-qty-val">{quantity}</span>
          <button
            type="button"
            className="kiosk-qty-btn"
            onClick={() => setQuantity((q) => q + 1)}
            aria-label="Increase quantity"
          >
            +
          </button>
        </div>
      </section>

      {/* Temperature */}
      <section>
        <h3>Temperature</h3>
        {isSlushy ? (
          <>
            <div className="option-grid">
              <button
                type="button"
                className="option-button selected"
                onClick={() => setTemperature('Cold')}
              >
                Icy / Blended
              </button>
              <button
                type="button"
                className="option-button option-button--disabled"
                disabled
                title="Slushy drinks cannot be made hot"
              >
                Hot (Unavailable)
              </button>
            </div>
            <p className="muted" style={{ margin: '0.35rem 0 0', fontSize: '0.9rem' }}>
              Slushy and blended drinks cannot be prepared hot.
            </p>
          </>
        ) : (
          <div className="option-grid">
            <button
              type="button"
              className={`option-button ${temperature === 'Cold' ? 'selected' : ''}`}
              onClick={() => {
                setTemperature('Cold');
                if (ice === 'Hot (No Ice)') setIce('Regular Ice');
              }}
            >
              Cold
            </button>
            <button
              type="button"
              className={`option-button ${temperature === 'Hot' ? 'selected' : ''}`}
              onClick={() => {
                setTemperature('Hot');
                setIce('Hot (No Ice)');
              }}
            >
              Hot
            </button>
          </div>
        )}
      </section>

      {/* Ice Level */}
      <section>
        <h3>Ice Level</h3>
        <div className="option-grid">
          {ICE_OPTIONS.map((option) => {
            const disabledForHot = temperature === 'Hot';
            const disabledForSlushy = isSlushy && (option === 'No Ice' || option === 'Less Ice');
            const isDisabled = disabledForHot || disabledForSlushy;
            const isSelected = !isDisabled && ice === option;
            return (
              <button
                key={option}
                type="button"
                className={`option-button ${isSelected ? 'selected' : ''} ${isDisabled ? 'option-button--disabled' : ''}`}
                disabled={isDisabled}
                onClick={() => !isDisabled && setIce(option)}
                title={
                  disabledForHot
                    ? 'Hot drinks cannot have ice'
                    : disabledForSlushy
                      ? 'Slushy drinks require full crushed ice'
                      : option
                }
              >
                {option}
              </button>
            );
          })}
        </div>
        {temperature === 'Hot' && (
          <p className="muted" style={{ margin: '0.35rem 0 0', fontSize: '0.9rem' }}>
            Hot drinks are prepared without ice.
          </p>
        )}
        {isSlushy && (
          <p className="muted" style={{ margin: '0.35rem 0 0', fontSize: '0.9rem' }}>
            Blended slushy drinks cannot be made with No Ice or Less Ice.
          </p>
        )}
      </section>

      <ChoiceSection title="Sweetness Level" options={SUGAR_OPTIONS} value={sugar} onChange={setSugar} />

      <section>
        <h3>Available Add-ins &amp; Toppings (+${ADDON_PRICE.toFixed(2)} each)</h3>
        {loading && <p>Loading add-ins...</p>}
        {error && <p className="kiosk-error">{error}</p>}
        <div className="option-grid">
          {addable.map((addIn) => {
            const label = labelOf(addIn);
            const selected = addIns.some((selected) => labelOf(selected) === label);
            return (
              <button
                key={label}
                type="button"
                className={`option-button ${selected ? 'selected' : ''}`}
                onClick={() => toggleAddIn(addIn)}
              >
                {selected ? `✓ ${label}` : `+ ${label}`}
              </button>
            );
          })}
        </div>
      </section>

      {(item.constituentItems ?? []).filter((c) => !isPackaging(labelOf(c))).length > 0 && (
        <section>
          <h3>Included Ingredients (tap to omit)</h3>
          <div className="option-grid">
            {(item.constituentItems ?? [])
              .filter((c) => !isPackaging(labelOf(c)))
              .map((c) => {
                const label = labelOf(c);
                const isRemoved = removed.includes(label);
                return (
                  <button
                    key={label}
                    type="button"
                    className={`option-button ${isRemoved ? 'removed' : ''}`}
                    onClick={() => toggleRemoved(label)}
                  >
                    {isRemoved ? `✕ No ${label}` : `✓ ${label}`}
                  </button>
                );
              })}
          </div>
        </section>
      )}

      {/* Fixed running subtotal bottom bar matching main kiosk screen */}
      <div className="order-bar">
        <button
          type="button"
          className="btn btn--outline"
          onClick={onCancel}
          style={{ minHeight: '52px', padding: '0 1.75rem', fontSize: '1rem', fontWeight: 600 }}
        >
          ← Cancel
        </button>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.75rem' }}>
          <div style={{ textAlign: 'right' }}>
            <span style={{ fontSize: '0.85rem', color: '#737373', display: 'block' }}>Drink Total</span>
            <strong style={{ fontSize: '1.35rem', color: 'var(--primary-color, #2E6F5E)' }}>${total.toFixed(2)}</strong>
          </div>
          <button
            type="button"
            className="checkout-button"
            onClick={handleConfirm}
          >
            {initialCustomization ? 'Save Changes' : `Add ${quantity > 1 ? `${quantity} ` : ''}to Order`} • ${total.toFixed(2)}
          </button>
        </div>
      </div>
    </main>
  );
}
