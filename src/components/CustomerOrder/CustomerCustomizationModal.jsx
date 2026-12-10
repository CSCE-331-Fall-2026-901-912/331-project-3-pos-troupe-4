import React, { useState, useEffect } from 'react';
import { getAddableItems } from '../../api';
import DrinkIcon from '../Kiosk/DrinkIcon';
import { CUSTOMER_ADDON_PRICE, LARGE_SIZE_SURCHARGE } from './CustomerCartContext';
import {
  ICE_OPTIONS,
  SUGAR_OPTIONS,
  isSlushyDrink,
  normalizeIce,
  normalizeSugar,
} from '../../utils/drinkCategories';

const isPackaging = (name) => /cup|lid|napkin|straw|sleeve|seal|bag/i.test(name);
const labelOf = (x) => (typeof x === 'string' ? x : x?.name || '');

export default function CustomerCustomizationModal({
  item,
  initialData,
  defaultHot = false,
  onClose,
  onConfirm,
  isMobile,
  isSimulated
}) {
  const [addableItems, setAddableItems] = useState([]);
  const [loadingAddables, setLoadingAddables] = useState(true);

  const isSlushy = isSlushyDrink(item?.name);
  const initialTemp =
    initialData?.temperature ||
    (isSlushy ? 'Cold' : (defaultHot || /no ice/i.test(initialData?.ice || '') ? 'Hot' : 'Cold'));

  const [size, setSize] = useState(initialData?.size || 'Regular');
  const [quantity, setQuantity] = useState(initialData?.quantity || 1);
  const [temperature, setTemperature] = useState(isSlushy ? 'Cold' : initialTemp);
  const [removed, setRemoved] = useState(initialData?.removed || []);
  const [selectedAddons, setSelectedAddons] = useState(initialData?.addOns || []);
  const [ice, setIce] = useState(() => {
    const norm = normalizeIce(initialData?.ice, 'Regular Ice');
    if (isSlushy && (norm === 'No Ice' || norm === 'Less Ice' || norm === 'Hot (No Ice)')) {
      return 'Regular Ice';
    }
    return norm;
  });
  const [sugar, setSugar] = useState(normalizeSugar(initialData?.sugar, 'Regular Sugar'));
  const [specialInstructions, setSpecialInstructions] = useState(initialData?.notes || '');

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const data = await getAddableItems();
        if (active) setAddableItems(data || []);
      } catch (e) {
        console.error('Failed to load addable items', e);
      } finally {
        if (active) setLoadingAddables(false);
      }
    }
    load();
    return () => { active = false; };
  }, []);

  function toggleAddon(name) {
    setSelectedAddons((prev) =>
      prev.includes(name) ? prev.filter((a) => a !== name) : [...prev, name]
    );
  }

  function toggleRemoved(name) {
    setRemoved((prev) =>
      prev.includes(name) ? prev.filter((r) => r !== name) : [...prev, name]
    );
  }

  const basePrice = Number(item.price) || 0;
  const sizeCost = size === 'Large' ? LARGE_SIZE_SURCHARGE : 0;
  const addonsTotal = selectedAddons.length * CUSTOMER_ADDON_PRICE;
  const unitPrice = basePrice + sizeCost + addonsTotal;
  const itemTotal = Number((unitPrice * quantity).toFixed(2));

  const removableConstituents = (item.constituentItems || [])
    .map(labelOf)
    .filter((name) => !isPackaging(name));

  function handleSave() {
    const finalConstituents = [
      ...(item.constituentItems || []).map(labelOf),
      ...(size === 'Large' ? ['24oz cup'] : [])
    ];

    onConfirm({
      productName: item.name,
      basePrice,
      size,
      quantity,
      unitPrice,
      temperature,
      sugar: sugar || 'Regular Sugar',
      ice: temperature === 'Hot' ? 'Hot (No Ice)' : (ice || 'Regular Ice'),
      addOns: selectedAddons,
      removed,
      notes: specialInstructions.trim(),
      constituentItems: finalConstituents,
      itemTotal
    });
  }

  return (
    <div className={`customer-modal-backdrop ${isMobile ? 'is-mobile-backdrop' : ''} ${isSimulated ? 'is-simulated-backdrop' : ''}`} onClick={onClose}>
      <div
        className={`customer-modal-card ${isMobile ? 'is-mobile-sheet' : ''}`}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="custom-modal-title"
      >
        {/* Header */}
        <div className="custom-modal-header">
          <div className="custom-modal-drink-info">
            <DrinkIcon name={item.name} size={52} />
            <div>
              <h2 id="custom-modal-title">{item.name}</h2>
              <span className="custom-modal-base-price">
                Base: ${basePrice.toFixed(2)} • ${unitPrice.toFixed(2)} each
              </span>
            </div>
          </div>
          <button className="custom-modal-close" onClick={onClose} aria-label="Close customization">✕</button>
        </div>

        {/* Scrollable Body */}
        <div className="custom-modal-body">
          {/* Size */}
          <section className="custom-section">
            <label className="custom-section-title">Size</label>
            <div className="custom-options-grid">
              <button
                type="button"
                className={`custom-pill-btn ${size === 'Regular' ? 'active' : ''}`}
                onClick={() => setSize('Regular')}
              >
                Regular (16 oz)
              </button>
              <button
                type="button"
                className={`custom-pill-btn ${size === 'Large' ? 'active' : ''}`}
                onClick={() => setSize('Large')}
              >
                Large (24 oz) +${LARGE_SIZE_SURCHARGE.toFixed(2)}
              </button>
            </div>
          </section>

          {/* Quantity */}
          <section className="custom-section">
            <label className="custom-section-title">Quantity</label>
            <div className="customer-qty-stepper">
              <button
                type="button"
                className="customer-qty-btn"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity <= 1}
                aria-label="Decrease quantity"
              >
                −
              </button>
              <span className="customer-qty-val">{quantity}</span>
              <button
                type="button"
                className="customer-qty-btn"
                onClick={() => setQuantity((q) => q + 1)}
                aria-label="Increase quantity"
              >
                +
              </button>
            </div>
          </section>

          {/* Temperature */}
          <section className="custom-section">
            <label className="custom-section-title">Temperature</label>
            {isSlushy ? (
              <>
                <div className="custom-options-grid">
                  <button
                    type="button"
                    className="custom-pill-btn active"
                    onClick={() => setTemperature('Cold')}
                  >
                    Icy / Blended
                  </button>
                  <button
                    type="button"
                    className="custom-pill-btn custom-pill-btn--disabled"
                    disabled
                    title="Slushy drinks cannot be made hot"
                  >
                    Hot (Unavailable)
                  </button>
                </div>
                <p className="custom-loading-text" style={{ margin: '0.35rem 0 0' }}>
                  Slushy and blended drinks cannot be prepared hot.
                </p>
              </>
            ) : (
              <div className="custom-options-grid">
                <button
                  type="button"
                  className={`custom-pill-btn ${temperature === 'Cold' ? 'active' : ''}`}
                  onClick={() => {
                    setTemperature('Cold');
                    if (ice === 'Hot (No Ice)') setIce('Regular Ice');
                  }}
                >
                  Cold
                </button>
                <button
                  type="button"
                  className={`custom-pill-btn ${temperature === 'Hot' ? 'active' : ''}`}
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

          {/* Ice Preference */}
          <section className="custom-section">
            <label className="custom-section-title">Ice Level</label>
            <div className="custom-options-grid">
              {ICE_OPTIONS.map((opt) => {
                const disabledForHot = temperature === 'Hot';
                const disabledForSlushy = isSlushy && (opt === 'No Ice' || opt === 'Less Ice');
                const isDisabled = disabledForHot || disabledForSlushy;
                const isSelected = !isDisabled && ice === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    className={`custom-pill-btn ${isSelected ? 'active' : ''} ${isDisabled ? 'custom-pill-btn--disabled' : ''}`}
                    disabled={isDisabled}
                    onClick={() => !isDisabled && setIce(opt)}
                    title={
                      disabledForHot
                        ? 'Hot drinks cannot have ice'
                        : disabledForSlushy
                          ? 'Slushy drinks require full crushed ice'
                          : opt
                    }
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
            {temperature === 'Hot' && (
              <p className="custom-loading-text" style={{ margin: '0.35rem 0 0' }}>
                Hot drinks are prepared without ice.
              </p>
            )}
            {isSlushy && (
              <p className="custom-loading-text" style={{ margin: '0.35rem 0 0' }}>
                Blended slushy drinks cannot be made with No Ice or Less Ice.
              </p>
            )}
          </section>

          {/* Sweetness Preference */}
          <section className="custom-section">
            <label className="custom-section-title">Sweetness Level</label>
            <div className="custom-options-grid">
              {SUGAR_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  className={`custom-pill-btn ${sugar === opt ? 'active' : ''}`}
                  onClick={() => setSugar(opt)}
                >
                  {opt}
                </button>
              ))}
            </div>
          </section>

          {/* Add-ins & Toppings */}
          <section className="custom-section">
            <div className="custom-section-header-flex">
              <label className="custom-section-title">Toppings &amp; Add-ins</label>
              <span className="custom-section-sub">+${CUSTOMER_ADDON_PRICE.toFixed(2)} each</span>
            </div>

            {loadingAddables ? (
              <p className="custom-loading-text">Loading fresh toppings...</p>
            ) : (
              <div className="custom-options-grid">
                {addableItems.map((addon) => {
                  const name = typeof addon === 'string' ? addon : addon.name || addon.item_name;
                  const isSelected = selectedAddons.includes(name);
                  return (
                    <button
                      key={name}
                      type="button"
                      className={`custom-pill-btn ${isSelected ? 'active' : ''}`}
                      onClick={() => toggleAddon(name)}
                    >
                      <span>{isSelected ? `✓ ${name}` : `+ ${name}`}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Base Recipe Ingredients (Included) */}
          {removableConstituents.length > 0 && (
            <section className="custom-section">
              <div className="custom-section-header-flex">
                <label className="custom-section-title">Included Ingredients</label>
                <span className="custom-section-sub">Tap to omit</span>
              </div>
              <div className="custom-options-grid">
                {removableConstituents.map((name) => {
                  const isRemoved = removed.includes(name);
                  return (
                    <button
                      key={name}
                      type="button"
                      className={`custom-pill-btn ${isRemoved ? 'removed' : 'active'}`}
                      onClick={() => toggleRemoved(name)}
                    >
                      <span>{isRemoved ? `✕ No ${name}` : `✓ ${name}`}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Special Instructions */}
          <section className="custom-section">
            <label className="custom-section-title" htmlFor="special-notes-input">Special Instructions (Optional)</label>
            <input
              id="special-notes-input"
              type="text"
              className="custom-notes-input"
              placeholder="E.g., extra cup sleeve, warm water rinse..."
              value={specialInstructions}
              onChange={(e) => setSpecialInstructions(e.target.value)}
              maxLength={120}
            />
          </section>
        </div>

        {/* Footer */}
        <div className="custom-modal-footer">
          <div className="custom-footer-price">
            <span className="footer-price-label">Item Total</span>
            <span className="footer-price-val">${itemTotal.toFixed(2)}</span>
          </div>
          <div className="custom-footer-actions">
            <button type="button" className="custom-cancel-btn" onClick={onClose}>
              Cancel
            </button>
            <button type="button" className="custom-confirm-btn" onClick={handleSave}>
              {initialData ? 'Update Item' : `Add ${quantity > 1 ? `${quantity} ` : ''}to Bag`} · ${itemTotal.toFixed(2)}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
