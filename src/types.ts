export type UnitCategory = 
  | 'Length' 
  | 'Temperature' 
  | 'Area' 
  | 'Volume' 
  | 'Weight' 
  | 'Time' 
  | 'Speed' 
  | 'Digital Storage' 
  | 'Energy' 
  | 'Pressure' 
  | 'Fuel Economy';

export interface Unit {
  name: string;
  symbol: string;
  factor: number; // Factor to convert to base unit
  offset?: number; // For temperature (e.g., Celsius to Kelvin)
}

export interface CategoryData {
  category: UnitCategory;
  baseUnit: string;
  units: Unit[];
}
