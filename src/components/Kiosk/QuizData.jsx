export const AVOID_QUESTION = {
    id: 'avoid',
    prompt: 'Anything you want to avoid?',
    options: [
        { label: 'Nothing, surprise me', value: 'nothing' },
        { label: 'No dairy', value: 'no-dairy' },
        { label: 'No caffeine', value: 'no-caffeine'},
    ],
};

export const FLAVOR_QUESTION = {
    id: 'flavor',
    prompt: 'What are you in the mood for?',
    options: [
        { label: 'Fruity & refreshing', value: 'fruity' },
        { label: 'Creamy & sweet', value: 'creamy' },
        { label: 'Classic tea', value: 'classic' },
        { label: 'Bold (coffee, chai)', value: 'bold' },
    ],
};

export const CUSTOMIZATION_QUESTIONS = [
    {
        id: 'ice',
        prompt: 'How icy do you like it?',
        options: [
            { label: 'Extra icy', value: '+ Extra Ice' },
            { label: 'Regular', value: '' },
            { label: 'No ice', value: '- No Ice' },
        ],
    },
    {
        id: 'sugar',
        prompt: 'How sweet?',
        options: [
            { label: 'Less sweet', value: '- Less Sugar' },
            { label: 'Half sweet', value: '- Half Sugar' },
            { label: 'Regular', value: '' },
            { label: 'Extra sweet', value: '+ Extra Sugar' },
        ],
    },
];

export const NO_CAFFEINE_RESULT = {
    reasons: 'Caffeine-free and dairy-free',
    drinks: ['Honey Lemonade', 'Taro Pearl Milk Tea'],
}

// first drink is "Top pick"
export const RECOMMENDATIONS = {
    'nothing|fruity': {
        reason: 'Fruity and refreshing',
        drinks: ['Mango Passion Fruit Green Tea', 'Berry Burst', 'Mango Green Milk Tea'],
    },
    'no-dairy|fruity': {
        reason: 'Fruity, refreshing, and dairy-free',
        drinks: ['Mango Passion Fruit Green Tea', 'Berry Lychee Burst', 'Peach Passion Fruit Tea'],
    },
    'nothing|creamy': {
        reason: 'Creamy and comforting',
        drinks: ['Brown Sugar Milk Tea', 'Honey Pearl Milk Tea'],
    },
    'no-dairy|creamy': {
        reason: 'Our closest dairy-free picks',
        note: 'All of our creamy drinks contain milk, so here are the sweetest dairy-free options.',
        drinks: ['Strawberry Coconut Black Tea', 'Honey Tea', 'Peach Tea w/ Honey'],
    },
    'nothing|classic': {
        reason: 'Classic tea',
        drinks: ['Classic Black Milk Tea', 'Thai Pearl Milk Tea', 'Honey Oolong Tea'],
    },
    'no-dairy|classic': {
        reason: 'Classic tea, dairy-free',
        drinks: ['Honey Tea', 'Honey Oolong Tea', 'Peach Tea w/ Honey'],
    },
    'nothing|bold': {
        reason: 'Bold and rich',
        drinks: ['Coffee Milk Tea', 'Honey Chai Tea', 'Coffee Creama'],
    },
    'no-dairy|bold': {
        reason: 'Our closest dairy-free picks',
        note: 'Our coffee and chai drinks contain milk, so here are the closest dairy-free teas.',
        drinks: ['Honey Oolong Tea', 'Honey Tea'],
    },
};