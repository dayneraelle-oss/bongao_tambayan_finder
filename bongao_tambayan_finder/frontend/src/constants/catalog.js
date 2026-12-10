export const CATEGORIES = [
  { key: 'cafe', label: 'Cafe', icon: '☕' },
  { key: 'restaurant', label: 'Restaurant', icon: '🍛' },
  { key: 'carinderia', label: 'Carinderia', icon: '🍲' },
  { key: 'milk-tea', label: 'Milk tea', icon: '🧋' },
  { key: 'bakeshop', label: 'Bakeshop', icon: '🥐' },
  { key: 'beach', label: 'Beach', icon: '🏖️' },
  { key: 'park', label: 'Park', icon: '🌳' },
  { key: 'viewpoint', label: 'Viewpoint', icon: '🌅' },
  { key: 'market', label: 'Market', icon: '🛒' },
  { key: 'other', label: 'Other', icon: '📍' },
];

export const AMENITIES = [
  { key: 'sunset-view', label: 'Sunset view', icon: '🌅' },
  { key: 'sea-view', label: 'Sea view', icon: '🌊' },
  { key: 'beachfront', label: 'Beachfront', icon: '🏖️' },
  { key: 'coffee', label: 'Coffee', icon: '☕' },
  { key: 'seafood', label: 'Seafood', icon: '🦐' },
  { key: 'acoustic', label: 'Acoustic / live music', icon: '🎸' },
  { key: 'karaoke', label: 'Karaoke', icon: '🎤' },
  { key: 'wifi', label: 'Free Wi-Fi', icon: '📶' },
  { key: 'aircon', label: 'Air-conditioned', icon: '❄️' },
  { key: 'outdoor', label: 'Outdoor seating', icon: '🌴' },
  { key: 'kubo', label: 'Kubo / cottages', icon: '🛖' },
  { key: 'parking', label: 'Parking', icon: '🅿️' },
  { key: 'pet-friendly', label: 'Pet friendly', icon: '🐾' },
  { key: 'family-friendly', label: 'Family friendly', icon: '👨‍👩‍👧' },
  { key: 'vegetarian', label: 'Vegetarian options', icon: '🥗' },
  { key: 'delivery', label: 'Delivery', icon: '🛵' },
  { key: 'takeout', label: 'Takeout', icon: '🥡' },
  { key: 'restroom', label: 'Restroom', icon: '🚻' },
  { key: 'power-outlets', label: 'Power outlets', icon: '🔌' },
  { key: 'study-friendly', label: 'Study friendly', icon: '📚' },
];

export const CATEGORY_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.key, c]));
export const AMENITY_MAP = Object.fromEntries(AMENITIES.map((a) => [a.key, a]));

export const categoryLabel = (key) => CATEGORY_MAP[key]?.label || key || '';
export const amenityLabel = (key) => AMENITY_MAP[key]?.label || key || '';
export const amenityIcon = (key) => AMENITY_MAP[key]?.icon || '✅';

export const QUICK_FILTERS = ['sunset-view', 'coffee', 'seafood', 'acoustic'];
