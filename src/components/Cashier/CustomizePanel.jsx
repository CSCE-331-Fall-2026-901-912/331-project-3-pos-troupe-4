import { useEffect, useState } from 'react';
import { getAddableItems } from '../../api';
import { useCart, ADDON_PRICE, LARGE_SIZE_SURCHARGE } from './CartHandling';
import DrinkIcon from '../Kiosk/DrinkIcon';
import { isSlushyDrink } from '../../utils/drinkCategories';

const ICE_OPTIONS = ['No Ice', 'Less Ice', 'Regular Ice', 'Extra Ice'];
const SUGAR_OPTIONS = ['Less Sugar', 'Half Sugar', 'Regular Sugar', 'Extra Sugar'];

export default function CustomizePanel({
  product,
  editIndex = null,
  existingItem = null,
  defaultHot = false,
  onDone
}) {
  const { addItem, updateItem } = useCart();

  const [addable, setAddable] = useState([]);
  const [size, setSize] = useState(existingItem?.size || 'Regular');
  const [quantity, setQuantity] = useState(existingItem?.quantity || 1);
  const [temperature, setTemperature] = useState(
    existingItem?.temperature || (defaultHot ? 'Hot' : 'Cold')
  );
  const [removed, setRemoved] = useState(existingItem?.removed || []);
  const [addOns, setAddOns] = useState(existingItem?.addOns || []);
  const [ice, setIce] = useState(
    existingItem?.ice ? existingItem.ice.replace(/[+−-]/g, '').trim() : 'Regular Ice'
  );
  const [sugar, setSugar] = useState(
    existingItem?.sugar ? existingItem.sugar.replace(/[+−-]/g, '').trim() : 'Regular Sugar'
  );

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

  function handleSave() {
    const finalConstituents = [
      ...(product?.constituentItems || []),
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
      ice: temperature === 'Hot' ? 'Hot (No Ice)' : (ice || 'Regular Ice'),
      sugar: sugar || 'Regular Sugar',
      itemTotal
    };

    if (editIndex !== undefined && editIndex !== null) {
      updateItem(editIndex, customized);
    } else {
      addItem(customized);
    }
    onDone?.();
  }

  const isSlushy = isSlushyDrink(product?.name);
  const isPackaging = (name) => /cup|lid|napkin|straw|sleeve/i.test(name);
  const removableConstituents = (product?.constituentItems || []).filter(
    (name) => !isPackaging(name)
  );

  return (
    <div className="customize-panel">
      <header className="customize-panel__header">
        <button
          type="button"
          className="btn btn--outline"
          onClick={onDone}
          title="Return to menu"
        >
          ← Back to Menu
        </button>

        <div className="customize-panel__title-box">
          <DrinkIcon name={product?.name || ''} size={42} />
          <div>
            <h2 className="customize-panel__name">
              {editIndex != null ? 'Modifying: ' : 'Customize: '} {product?.name}
            </h2>
            <div className="customize-panel__subprice">
              <span>Base: ${basePrice.toFixed(2)}</span>
              <span>•</span>
              <strong className="customize-panel__unit-cost">
                ${unitPrice.toFixed(2)} each {quantity > 1 ? `× ${quantity} = $${itemTotal.toFixed(2)}` : ''}
              </strong>
            </div>
          </div>
        </div>

        <button
          type="button"
          className="btn btn--green"
          onClick={handleSave}
        >
          {editIndex != null ? 'Save Changes' : `Add ${quantity} • $${itemTotal.toFixed(2)}`}
        </button>
      </header>

      <div className="customize-panel__body">
        {/* Size */}
        <section className="customize-panel__section">
          <h4>Size</h4>
          <div className="customize-panel__row">
            <button
              type="button"
              className={`chip chip--big ${size === 'Regular' ? 'chip--selected' : ''}`}
              onClick={() => setSize('Regular')}
            >
              <strong>Regular (16 oz)</strong>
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

        {/* Quantity */}
        <section className="customize-panel__section">
          <h4>Quantity</h4>
          <div className="customize-panel__qty-stepper">
            <button
              type="button"
              className="btn btn--outline"
              style={{ width: '38px', height: '38px', padding: 0, fontWeight: 700, fontSize: '1.25rem' }}
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              disabled={quantity <= 1}
              aria-label="Decrease quantity"
            >
              −
            </button>
            <span className="customize-panel__qty-val">
              {quantity}
            </span>
            <button
              type="button"
              className="btn btn--outline"
              style={{ width: '38px', height: '38px', padding: 0, fontWeight: 700, fontSize: '1.25rem' }}
              onClick={() => setQuantity((q) => q + 1)}
              aria-label="Increase quantity"
            >
              +
            </button>
          </div>
        </section>

        {/* Temperature */}
        <section className="customize-panel__section">
          <h4>Temperature</h4>
          {isSlushy ? (
            <div className="customize-panel__row">
              <button
                type="button"
                className="chip chip--selected"
                onClick={() => setTemperature('Cold')}
              >
                Icy / Blended
              </button>
            </div>
          ) : (
            <div className="customize-panel__row">
              <button
                type="button"
                className={`chip ${temperature === 'Cold' ? 'chip--selected' : ''}`}
                onClick={() => {
                  setTemperature('Cold');
                  if (ice === 'No Ice (Hot Drink)') setIce('Regular Ice');
                }}
              >
                Cold
              </button>
              <button
                type="button"
                className={`chip ${temperature === 'Hot' ? 'chip--selected' : ''}`}
                onClick={() => {
                  setTemperature('Hot');
                  setIce('No Ice');
                }}
              >
                Hot
              </button>
            </div>
          )}
        </section>

        {/* Ice Level (Separate row) */}
        <section className="customize-panel__section">
          <h4>Ice Level</h4>
          {temperature === 'Hot' ? (
            <p className="muted" style={{ margin: '4px 0', fontSize: '0.88rem' }}>
              Hot drinks are prepared without ice.
            </p>
          ) : (
            <div className="customize-panel__row">
              {ICE_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  className={`chip ${ice === opt ? 'chip--selected' : ''}`}
                  onClick={() => setIce(opt)}
                >
                  {opt}
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Sweetness Level (Separate row) */}
        <section className="customize-panel__section">
          <h4>Sweetness Level</h4>
          <div className="customize-panel__row">
            {SUGAR_OPTIONS.map((opt) => (
              <button
                key={opt}
                type="button"
                className={`chip ${sugar === opt ? 'chip--selected' : ''}`}
                onClick={() => setSugar(opt)}
              >
                {opt}
              </button>
            ))}
          </div>
        </section>

        {/* Add-ins */}
        <section className="customize-panel__section">
          <h4>Add-ins (+${ADDON_PRICE.toFixed(2)} each)</h4>
          <div className="customize-panel__grid">
            {addable.map((item, idx) => {
              const itemName = typeof item === 'string' ? item : item?.name || `Add-in ${idx + 1}`;
              const selected = addOns.includes(itemName);
              return (
                <button
                  key={itemName}
                  type="button"
                  className={`chip ${selected ? 'chip--on' : ''}`}
                  onClick={() => toggle(addOns, setAddOns, itemName)}
                >
                  {selected ? `✓ ${itemName}` : `+ ${itemName}`}
                </button>
              );
            })}
          </div>
        </section>

        {/* Ingredients */}
        {removableConstituents.length > 0 && (
          <section className="customize-panel__section">
            <h4>Ingredients</h4>
            <div className="customize-panel__grid">
              {removableConstituents.map((name) => {
                const isRemoved = removed.includes(name);
                return (
                  <button
                    key={name}
                    type="button"
                    className={`chip ${isRemoved ? 'chip--off' : 'chip--on'}`}
                    onClick={() => toggle(removed, setRemoved, name)}
                    title={isRemoved ? 'Click to include' : 'Click to omit'}
                  >
                    {isRemoved ? `✕ No ${name}` : `✓ ${name}`}
                  </button>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
