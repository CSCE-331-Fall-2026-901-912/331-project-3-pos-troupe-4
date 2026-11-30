import DrinkIcon from '../Kiosk/DrinkIcon';
import './ProductSlot.css';

export function getDrinkBadges(name = '') {
	const badges = [];
	if (/toffee|lavender|hokkaido|caramel|burst/i.test(name)) {
		badges.push({ label: '❄️ Seasonal', type: 'seasonal' });
	}
	if (/chai|coffee|creama|honey chai|honey tea|oolong|black milk/i.test(name)) {
		badges.push({ label: '🔥 Hot Avail.', type: 'hot' });
	}
	if (/coffee|creama|chai/i.test(name)) {
		badges.push({ label: '☕ Coffee', type: 'caffeine' });
	}
	return badges;
}

export default function ProductSlot({ product, onSelect, OnSelect }) {
	const isBlank = !product;

	function handleClick() {
		if (isBlank) return;
		(onSelect || OnSelect)?.(product);
	}

	const badges = !isBlank ? getDrinkBadges(product.name) : [];

	return (
		<button
			type="button"
			className={`product-slot${isBlank ? ' product-slot--blank' : ''}`}
			onClick={handleClick}
			title={product?.name}
		>
			{!isBlank && (
				<>
					{badges.length > 0 && (
						<div className="product-slot__badges">
							{badges.map((b, i) => (
								<span key={i} className={`product-slot__badge product-slot__badge--${b.type}`}>
									{b.label}
								</span>
							))}
						</div>
					)}
					<div className="product-slot__icon-wrap">
						<DrinkIcon name={product.name} size={54} />
					</div>
					<div className="product-slot__info">
						<span className="product-slot__name">{product.name}</span>
						<span className="product-slot__price">${Number(product.price).toFixed(2)}</span>
					</div>
					<span className="product-slot__action-hint">+ Customize</span>
				</>
			)}
		</button>
	);
}