import { DRINK_TRAITS } from "./drinkTraits";

export const QUESTIONS = [
    { id: 'flavor', prompt: 'What flavors sound good?', options: [
        { label: 'Fruity & refreshing', value: 'fruity' },
        { label: 'Creamy & comforting', value: 'creamy' },
        { label: 'Classic tea', value: 'classic' },
        { label: 'Sweet treat', value: 'sweet' },
    ]},
    { id: 'dairy', prompt: 'Is dairy okay?', options: [
        { label: 'Yes, dairy is fine', value: 'ok' },
        { label: 'No dairy, please', value: 'none' },
    ]},
    { id: 'caffeine', prompt: 'How much caffeine?', options: [
        { label: 'None', value: 0 },
        { label: 'A little', value: 1 },
        { label: 'Bring it on', value: 2 },
    ]},
    { id: 'ice', prompt: 'How icy do you like it?', options: [
        { label: 'Extra icy', value: '+ Extra Ice'},
        { label: 'Regular', value: '' },
        { lbael: 'No ice', value: '- No Ice' },
    ]},
    { id: 'sugar', prompt: 'How sweet?', options: [
        { label: 'Less sweet', value: '- Less Sugar' },
        { label: 'Half sweet', value: '- Half Sugar' },
        { label: 'Regular', value: '' },
        { label: 'Extra sweet', value: '+ Extra Sugar' },
    ]},
];

const FLAVOR_LABELS = { fruity: 'fruity', creamy: 'creamy', classic: 'classic tea', sweet: 'sweet' };
const CAFFEINE_LABELS = ['caffeine-free', 'lightly caffeinated', 'high caffeine'];

const FLAVOR_POINTS = 55;
const CAFFEINE_POINTS = [45, 22, 0];

export function scoreDrinks(menuItems, answers, adjustments = {}) {
    const results = [];

    for (const item of menuItems) {
        const traits = DRINK_TRAITS[item.name];
        if (!traits) continue;
        if (answers.dairy === 'none' && traits.dairy) continue;

        let score = 0;
        const reasons = [];

        if (traits.flavors.includes(answers.flavor)) {
            score += FLAVOR_POINTS;
            reasons.push(`${FLAVOR_LABELS[answers.flavor]} flavor`);
        }

        const gap = Math.abs(traits.caffeine - answers.caffeine);
        score += CAFFEINE_POINTS[gap];
        if (gap === 0) reasons.push(CAFFEINE_LABELS[traits.caffeine]);

        if (answers.dairy === 'none') reasons.push('dairy-free');

        score += adjustments[item.name] ?? 0;

        results.push({
            item,
            match: Math.max(0, Math.min(100, Math.round(score))),
            explanation: reasons.length
                ? `Matches your picks: ${reasons.join(', ')}.`
                : 'A close alternative based on your answers.',
        });
    }

    return results
        .sort((a, b) => b.match - a.match || a.item.name.localeCompare(b.item.name))
        .slice(0,3);
}