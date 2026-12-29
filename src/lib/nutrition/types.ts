export interface Nutrient {
  nutrient: string;
  unit: string;
  total: number;
}

export type MealDetails = {
  nutrients: {
    nutrient: string;
    unit: string;
    total: number;
  }[];
  items: any[];
};

export type NutrientEntry = {
  nutrient: string;
  unit: string;
  total: number;
};

export type MealItem = {
  name: string;
  date: any;
  quantity: number;
  measurement: string;
};

export type Suggestion = {
  id: string;
  title: string;
  reason: string;
  confidence?: number; // from TF model
};
