import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Inspection = {
  id: string;
  user_id: string;
  property_address: string;
  property_type: string;
  postal_code: string;
  city: string;
  construction_year: number | null;
  floor_area: number | null;
  energy_label: string | null;
  energy_index: number | null;
  inspection_date: string;
  inspector_name: string;
  inspector_license: string | null;
  notes: string;
  status: string;
  created_at: string;
  updated_at: string;
};

export type InspectionItem = {
  id: string;
  inspection_id: string;
  category: string;
  item_name: string;
  rating: string | null;
  description: string;
  created_at: string;
};
