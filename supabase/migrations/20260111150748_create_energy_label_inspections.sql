/*
  # Energy Label Inspection System

  1. New Tables
    - `inspections`
      - `id` (uuid, primary key) - Unique inspection identifier
      - `user_id` (uuid) - Reference to authenticated user who created the inspection
      - `property_address` (text) - Full address of the inspected property
      - `property_type` (text) - Type of property (residential, commercial, etc.)
      - `postal_code` (text) - Postal code for location tracking
      - `city` (text) - City name
      - `construction_year` (integer) - Year the building was constructed
      - `floor_area` (numeric) - Total floor area in square meters
      - `energy_label` (text) - Final energy label rating (A++++ to G)
      - `energy_index` (numeric) - Numerical energy index value
      - `inspection_date` (date) - Date of inspection
      - `inspector_name` (text) - Name of the inspector
      - `inspector_license` (text) - Inspector's license number
      - `notes` (text) - Additional observations and notes
      - `status` (text) - Status of inspection (draft, completed, approved)
      - `created_at` (timestamptz) - Record creation timestamp
      - `updated_at` (timestamptz) - Last update timestamp

    - `inspection_items`
      - `id` (uuid, primary key) - Unique item identifier
      - `inspection_id` (uuid) - Reference to parent inspection
      - `category` (text) - Category (heating, insulation, windows, ventilation, solar, etc.)
      - `item_name` (text) - Name of the specific item
      - `rating` (text) - Rating or quality level
      - `description` (text) - Detailed description
      - `created_at` (timestamptz) - Record creation timestamp

  2. Security
    - Enable RLS on all tables
    - Users can only view and manage their own inspections
    - Authenticated users can create new inspections
    - Users can update and delete their own inspections
*/

-- Create inspections table
CREATE TABLE IF NOT EXISTS inspections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  property_address text NOT NULL,
  property_type text NOT NULL DEFAULT 'residential',
  postal_code text NOT NULL,
  city text NOT NULL,
  construction_year integer,
  floor_area numeric(10,2),
  energy_label text,
  energy_index numeric(10,2),
  inspection_date date NOT NULL DEFAULT CURRENT_DATE,
  inspector_name text NOT NULL,
  inspector_license text,
  notes text DEFAULT '',
  status text NOT NULL DEFAULT 'draft',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create inspection_items table
CREATE TABLE IF NOT EXISTS inspection_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  inspection_id uuid NOT NULL REFERENCES inspections(id) ON DELETE CASCADE,
  category text NOT NULL,
  item_name text NOT NULL,
  rating text,
  description text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE inspections ENABLE ROW LEVEL SECURITY;
ALTER TABLE inspection_items ENABLE ROW LEVEL SECURITY;

-- RLS Policies for inspections table
CREATE POLICY "Users can view own inspections"
  ON inspections FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own inspections"
  ON inspections FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own inspections"
  ON inspections FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own inspections"
  ON inspections FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- RLS Policies for inspection_items table
CREATE POLICY "Users can view own inspection items"
  ON inspection_items FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM inspections
      WHERE inspections.id = inspection_items.inspection_id
      AND inspections.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert own inspection items"
  ON inspection_items FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM inspections
      WHERE inspections.id = inspection_items.inspection_id
      AND inspections.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update own inspection items"
  ON inspection_items FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM inspections
      WHERE inspections.id = inspection_items.inspection_id
      AND inspections.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM inspections
      WHERE inspections.id = inspection_items.inspection_id
      AND inspections.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete own inspection items"
  ON inspection_items FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM inspections
      WHERE inspections.id = inspection_items.inspection_id
      AND inspections.user_id = auth.uid()
    )
  );

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_inspections_user_id ON inspections(user_id);
CREATE INDEX IF NOT EXISTS idx_inspections_status ON inspections(status);
CREATE INDEX IF NOT EXISTS idx_inspections_date ON inspections(inspection_date);
CREATE INDEX IF NOT EXISTS idx_inspection_items_inspection_id ON inspection_items(inspection_id);
CREATE INDEX IF NOT EXISTS idx_inspection_items_category ON inspection_items(category);