
// flavors: 'fruity' | 'creamy' | 'classic' | 'sweet' | 'bold'
// caffeine: 0 = none, 1 = some, 2 = high
// dairy: true if the drink contains dairy
export const DRINK_TRAITS = {
    'Classic Black Milk Tea':        { flavors: ['classic', 'creamy'], caffeine: 1, dairy: true },
    'Honey Pearl Milk Tea':          { flavors: ['creamy', 'sweet'],   caffeine: 1, dairy: true },
    'Coffee Milk Tea':               { flavors: ['bold', 'creamy'],    caffeine: 2, dairy: true },
    'Coffee Creama':                 { flavors: ['bold', 'creamy'],    caffeine: 2, dairy: true },
    'Toffee Pearl Milk Tea':         { flavors: ['creamy', 'sweet'],   caffeine: 1, dairy: true },
    'Thai Pearl Milk Tea':           { flavors: ['classic', 'creamy'], caffeine: 1, dairy: true },
    'Taro Pearl Milk Tea':           { flavors: ['creamy', 'sweet'],   caffeine: 0, dairy: true },
    'Mango Green Tea':               { flavors: ['fruity'],            caffeine: 1, dairy: false },
    'Mango Green Milk Tea':          { flavors: ['fruity', 'creamy'],  caffeine: 1, dairy: true },
    'Brown Sugar Caramel Milk Tea':  { flavors: ['creamy', 'sweet'],   caffeine: 1, dairy: true },
    'Brown Sugar Milk Tea':          { flavors: ['creamy', 'sweet'],   caffeine: 1, dairy: true },
    'Hokkaido Pearl Milk Tea':       { flavors: ['creamy', 'sweet'],   caffeine: 1, dairy: true },
    'Coconut Pearl Milk Tea':        { flavors: ['creamy', 'sweet'],   caffeine: 1, dairy: true },
    'Mango Peach Green Tea':         { flavors: ['fruity'],            caffeine: 1, dairy: false },
    'Honey Tea':                     { flavors: ['classic', 'sweet'],  caffeine: 1, dairy: false },
    'Lavender Milk Tea':             { flavors: ['creamy'],            caffeine: 1, dairy: true },
    'Mango Passion Fruit Green Tea': { flavors: ['fruity'],            caffeine: 1, dairy: false },
    'Berry Burst':                   { flavors: ['fruity'],            caffeine: 1, dairy: false },
    'Berry Lychee Burst':            { flavors: ['fruity'],            caffeine: 1, dairy: false },
    'Peach Tea w/ Honey':            { flavors: ['fruity', 'sweet'],   caffeine: 1, dairy: false },
    'Peach Passion Fruit Tea':       { flavors: ['fruity'],            caffeine: 1, dairy: false },
    'Honey Lemonade':                { flavors: ['fruity', 'sweet'],   caffeine: 0, dairy: false },
    'Honey Lemonade Green Tea':      { flavors: ['fruity', 'sweet'],   caffeine: 1, dairy: false },
    'Honey Chai Tea':                { flavors: ['bold', 'sweet'],     caffeine: 1, dairy: true },
    'Strawberry Coconut Black Tea':  { flavors: ['fruity', 'sweet'],   caffeine: 1, dairy: false },
    'Honey Oolong Tea':              { flavors: ['classic', 'sweet'],  caffeine: 1, dairy: false },
};