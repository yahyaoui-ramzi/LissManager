import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
});

export type Salon = {
  id: string;
  name: string;
  address: string | null;
  created_at: string;
};

export type Profile = {
  id: string;
  role: 'admin' | 'salon_manager';
  salon_id: string | null;
  first_name: string | null;
  last_name: string | null;
  login: string | null;
  created_at: string;
};

export type Distribution = {
  id: string;
  salon_id: string;
  bottles: number;
  product_name: string;
  distribution_date: string;
  distributed_at: string;
  distributed_by: string | null;
  received: boolean;
  received_by_name: string | null;
  received_at: string | null;
};

export type Consumption = {
  id: string;
  salon_id: string;
  amount_ml: number;
  consumed_at: string;
  recorded_by: string | null;
  client_name: string;
  responsible_name: string | null;
  product_name: ProductName | null;
};

export type SalonWithStats = Salon & {
  total_distributed_ml: number;
  total_consumed_ml: number;
  stock_ml: number;
  bottles_distributed: number;
};

export const PRODUCT_NAMES = [
  'Liss and Go Kératin',
  'Liss and Go Caviar',
  'Protéine Tanino',
  'THERMOPLASTIA',
  'LUMIÈRE',
  'NANOLIFTING',
] as const;
export type ProductName = typeof PRODUCT_NAMES[number];

export const SALES_PRODUCT_NAMES = [
  'Liss and Go Shampoing',
  'Liss and Go Conditionneur',
  'Liss and Go Sérum',
  'Liss and Go Primer',
  'Tanino Sérum E',
  'TT Protéine',
  'Shampoing Shot',
  'Masque Shot',
] as const;
export type SalesProductName = typeof SALES_PRODUCT_NAMES[number];

export type ProductDistribution = {
  id: string;
  salon_id: string;
  product_name: SalesProductName;
  quantity: number;
  distribution_date: string;
  distributed_at: string;
  distributed_by: string | null;
  received: boolean;
  received_by_name: string | null;
  received_at: string | null;
};

export type Sale = {
  id: string;
  salon_id: string;
  product_name: string;
  quantity: number;
  sold_at: string;
  recorded_by: string | null;
};

export type Client = {
  id: string;
  salon_id: string;
  name: string;
  phone: string | null;
  gifts_given: number;
  created_at: string;
};

export type ProductOrder = {
  id: string;
  salon_id: string;
  product_type: 'keratin' | 'sale';
  product_name: string;
  quantity: number;
  status: 'pending' | 'delivered' | 'cancelled';
  created_at: string;
  updated_at: string;
};

export const LOYALTY_THRESHOLD = 4;
