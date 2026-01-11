/*
  # Uitbreiding Aanbouw met Schets en Gevels
  
  1. Wijzigingen aan bestaande tabellen
    - `extension_details` tabel:
      - Toevoegen `sketch_data` (text) - Voor het opslaan van de schetsgegevens
  
  2. Nieuwe Tabellen
    - `extension_facades` - Gevels van de aanbouw
      - `id` (uuid, primary key)
      - `extension_id` (uuid, foreign key naar extension_details)
      - `facade_name` (text) - Naam van de gevel
      - `frame_type` (text) - Type kozijn
      - `has_draft_proofing` (boolean) - Kierdichting aanwezig
      - `has_wood_plastic_frames` (boolean) - Hout/kunststof kozijnen
      - `sketch_data` (text) - Schetsgegevens van de gevel
      - `insulation_mm` (numeric) - Isolatiedikte in mm
      - `has_cavity` (boolean) - Spouw aanwezig
      - `cavity_width_mm` (numeric) - Spouwbreedte in mm
      - `remarks` (text) - Opmerkingen
      - `created_at` (timestamptz)
  
  3. Security
    - Enable RLS op `extension_facades` tabel
    - Policies voor authenticated users om eigen data te beheren
*/

-- Add sketch_data column to extension_details
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'extension_details' AND column_name = 'sketch_data'
  ) THEN
    ALTER TABLE extension_details ADD COLUMN sketch_data text DEFAULT '';
  END IF;
END $$;

-- Create extension_facades table
CREATE TABLE IF NOT EXISTS extension_facades (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  extension_id uuid NOT NULL REFERENCES extension_details(id) ON DELETE CASCADE,
  facade_name text NOT NULL DEFAULT '',
  frame_type text DEFAULT '',
  has_draft_proofing boolean DEFAULT false,
  has_wood_plastic_frames boolean DEFAULT false,
  sketch_data text DEFAULT '',
  insulation_mm numeric DEFAULT 0,
  has_cavity boolean DEFAULT false,
  cavity_width_mm numeric DEFAULT 0,
  remarks text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE extension_facades ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for extension_facades
CREATE POLICY "Users can view own extension facades"
  ON extension_facades FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM extension_details
      JOIN inspections ON inspections.id = extension_details.inspection_id
      WHERE extension_details.id = extension_facades.extension_id
      AND inspections.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert own extension facades"
  ON extension_facades FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM extension_details
      JOIN inspections ON inspections.id = extension_details.inspection_id
      WHERE extension_details.id = extension_facades.extension_id
      AND inspections.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update own extension facades"
  ON extension_facades FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM extension_details
      JOIN inspections ON inspections.id = extension_details.inspection_id
      WHERE extension_details.id = extension_facades.extension_id
      AND inspections.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM extension_details
      JOIN inspections ON inspections.id = extension_details.inspection_id
      WHERE extension_details.id = extension_facades.extension_id
      AND inspections.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete own extension facades"
  ON extension_facades FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM extension_details
      JOIN inspections ON inspections.id = extension_details.inspection_id
      WHERE extension_details.id = extension_facades.extension_id
      AND inspections.user_id = auth.uid()
    )
  );

-- Create index for performance
CREATE INDEX IF NOT EXISTS idx_extension_facades_extension ON extension_facades(extension_id);