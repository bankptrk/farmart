import type { Product } from "@/types/product";

export interface ProductNutritionPer100g {
  energy: string;
  totalFat: string;
  carbohydrate: string;
  dietaryFiber: string;
  sugars: string;
  protein: string;
  vitaminC: string;
}

export interface ProductSpecifications {
  storageTemp: string;
  shelfLife: string;
  deliveryWindow: string;
}

export interface ProductDetailMetadata {
  galleryImages: string[];
  highlights: string[];
  nutritionPer100g: ProductNutritionPer100g;
  specifications: ProductSpecifications;
}

const DEFAULT_NUTRITION: ProductNutritionPer100g = {
  energy: "32 kcal / 134 kJ",
  totalFat: "0.3g",
  carbohydrate: "7.7g",
  dietaryFiber: "2.0g",
  sugars: "4.9g",
  protein: "0.7g",
  vitaminC: "58.8mg (98% DV)",
};

const NUTRITION_BY_CATEGORY: Record<string, ProductNutritionPer100g> = {
  "Fruits & Vegetables": DEFAULT_NUTRITION,
  "Breads & Sweets": {
    energy: "265 kcal / 1109 kJ",
    totalFat: "3.2g",
    carbohydrate: "49.0g",
    dietaryFiber: "2.7g",
    sugars: "5.0g",
    protein: "9.0g",
    vitaminC: "0.0mg (0% DV)",
  },
  "Frozen Seafoods": {
    energy: "142 kcal / 594 kJ",
    totalFat: "6.3g",
    carbohydrate: "0.0g",
    dietaryFiber: "0.0g",
    sugars: "0.0g",
    protein: "20.4g",
    vitaminC: "0.0mg (0% DV)",
  },
  "Raw Meats": {
    energy: "176 kcal / 736 kJ",
    totalFat: "10.0g",
    carbohydrate: "0.0g",
    dietaryFiber: "0.0g",
    sugars: "0.0g",
    protein: "21.5g",
    vitaminC: "0.0mg (0% DV)",
  },
  "Coffees and Teas": {
    energy: "18 kcal / 75 kJ",
    totalFat: "0.1g",
    carbohydrate: "3.4g",
    dietaryFiber: "0.4g",
    sugars: "1.2g",
    protein: "0.5g",
    vitaminC: "2.0mg (3% DV)",
  },
  "Milks and Dairies": {
    energy: "61 kcal / 255 kJ",
    totalFat: "3.3g",
    carbohydrate: "4.8g",
    dietaryFiber: "0.0g",
    sugars: "4.8g",
    protein: "3.2g",
    vitaminC: "0.5mg (1% DV)",
  },
  "Pet Foods": {
    energy: "348 kcal / 1456 kJ",
    totalFat: "14.5g",
    carbohydrate: "32.0g",
    dietaryFiber: "4.2g",
    sugars: "1.8g",
    protein: "26.0g",
    vitaminC: "12.0mg (20% DV)",
  },
};

const SPECS_BY_CATEGORY: Record<string, ProductSpecifications> = {
  "Fruits & Vegetables": {
    storageTemp: "2°C – 4°C (Chilled)",
    shelfLife: "5 – 7 days refrigerated",
    deliveryWindow: "Same-Day 2hr Delivery",
  },
  "Breads & Sweets": {
    storageTemp: "18°C – 22°C (Cool Dry Place)",
    shelfLife: "3 – 5 days sealed",
    deliveryWindow: "Same-Day 2hr Delivery",
  },
  "Frozen Seafoods": {
    storageTemp: "-18°C (Deep Frozen)",
    shelfLife: "90 days frozen",
    deliveryWindow: "Same-Day 2hr Cold-Chain Delivery",
  },
  "Raw Meats": {
    storageTemp: "0°C – 4°C (Chilled)",
    shelfLife: "3 – 4 days refrigerated",
    deliveryWindow: "Same-Day 2hr Cold-Chain Delivery",
  },
  "Coffees and Teas": {
    storageTemp: "15°C – 22°C (Airtight & Dry)",
    shelfLife: "12 months unopened",
    deliveryWindow: "Same-Day 2hr Delivery",
  },
  "Milks and Dairies": {
    storageTemp: "2°C – 4°C (Chilled)",
    shelfLife: "7 – 14 days refrigerated",
    deliveryWindow: "Same-Day 2hr Cold-Chain Delivery",
  },
  "Pet Foods": {
    storageTemp: "15°C – 25°C (Cool Dry Place)",
    shelfLife: "12 months sealed",
    deliveryWindow: "Same-Day 2hr Delivery",
  },
};

export function calculateBundleComboPrice(
  primaryPrice: number,
  companionPrice: number
): number {
  return Number((primaryPrice + companionPrice).toFixed(2));
}

export function buildProductDetailMetadata(product: Product): ProductDetailMetadata {
  return {
    galleryImages: [
      product.image,
      "https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=800&q=80",
    ],
    highlights: [
      "100% Certified Organic & Non-GMO verified",
      "Zero synthetic additives, artificial waxes, or dyes",
      "Farm-to-door transit under 24 hours from harvest",
      "Recyclable and compostable eco-packaging",
    ],
    nutritionPer100g: NUTRITION_BY_CATEGORY[product.category] ?? DEFAULT_NUTRITION,
    specifications: SPECS_BY_CATEGORY[product.category] ?? SPECS_BY_CATEGORY["Fruits & Vegetables"],
  };
}
