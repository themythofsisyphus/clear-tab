import { COLORS } from './Theme';

export interface CategoryStyle {
    key: string;
    label: string;
    icon: string;
    image: any;
    color: string;
    bgColor: string;
}

export const CATEGORY_STYLES: CategoryStyle[] = [
    { key: 'food', label: 'Food', icon: 'restaurant', image: require('../assets/images/cat_food.png'), color: '#FF7043', bgColor: 'rgba(255,112,67,0.18)' },
    { key: 'groceries', label: 'Groceries', icon: 'cart', image: require('../assets/images/cat_groceries.png'), color: '#66BB6A', bgColor: 'rgba(102,187,106,0.18)' },
    { key: 'transport', label: 'Transport', icon: 'car-sport', image: require('../assets/images/cat_transport.png'), color: '#42A5F5', bgColor: 'rgba(66,165,245,0.18)' },
    { key: 'movies', label: 'Movies', icon: 'film', image: require('../assets/images/cat_entertainment.png'), color: '#AB47BC', bgColor: 'rgba(171,71,188,0.18)' },
    { key: 'shopping', label: 'Shopping', icon: 'bag-handle', image: require('../assets/images/cat_shopping.png'), color: '#FFB74D', bgColor: 'rgba(255,183,77,0.18)' },
    { key: 'utilities', label: 'Utilities', icon: 'flash', image: require('../assets/images/cat_utilities.png'), color: '#26C6DA', bgColor: 'rgba(38,198,218,0.18)' },
    { key: 'entertainment', label: 'Entertainment', icon: 'game-controller', image: require('../assets/images/cat_entertainment.png'), color: '#EC407A', bgColor: 'rgba(236,64,122,0.18)' },
    { key: 'health', label: 'Health', icon: 'medkit', image: require('../assets/images/cat_health.png'), color: '#4CAF50', bgColor: 'rgba(76,175,80,0.18)' },
    { key: 'other', label: 'Other', icon: 'ellipsis-horizontal-circle', image: require('../assets/images/cat_other.png'), color: '#9E9E9E', bgColor: 'rgba(158,158,158,0.18)' },
];

export const getCategoryStyle = (name: string): CategoryStyle => {
    const lowerName = name.toLowerCase();
    let styleKey = 'other';

    if (lowerName.includes('food') || lowerName.includes('dining') || lowerName.includes('restaurant')) styleKey = 'food';
    else if (lowerName.includes('grocer') || lowerName.includes('supermarket') || lowerName.includes('market')) styleKey = 'groceries';
    else if (lowerName.includes('transport') || lowerName.includes('car') || lowerName.includes('travel')) styleKey = 'transport';
    else if (lowerName.includes('movie') || lowerName.includes('film') || lowerName.includes('cinema')) styleKey = 'movies';
    else if (lowerName.includes('shop')) styleKey = 'shopping';
    else if (lowerName.includes('util') || lowerName.includes('flash') || lowerName.includes('electro')) styleKey = 'utilities';
    else if (lowerName.includes('entertain') || lowerName.includes('game')) styleKey = 'entertainment';
    else if (lowerName.includes('health') || lowerName.includes('med') || lowerName.includes('doctor')) styleKey = 'health';
    else if (lowerName.includes('house') || lowerName.includes('home') || lowerName.includes('rent')) styleKey = 'other';

    return CATEGORY_STYLES.find(c => c.key === styleKey) || CATEGORY_STYLES.find(c => c.key === 'other')!;
};
