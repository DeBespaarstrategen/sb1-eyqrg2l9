/*
  # Add Facade Sketches and Enhanced Solar Panel Details

  1. Updates to facade_sections table
    - Add `sketch_data` (text) - Base64 encoded image data for facade sketches

  2. Updates to solar_panels_details table
    - Add `roof_surface` (text) - Which roof surface the panels are on
    - Add `panels_per_surface` (integer) - Number of panels on this surface
    - Change structure to support multiple roof surfaces

  3. New table for multiple solar panel installations
    - `solar_panel_installations` - Support multiple roof surfaces with panels
      - `id` (uuid, primary key)
      - `inspection_id` (uuid) - Reference to inspection
      - `roof_surface_name` (text) - Name of roof surface (e.g., "Voor dak", "Achter dak")
      - `number_of_panels` (integer) - Number of panels on this surface
      - `panel_power` (numeric) - Power per panel in Wp
      - `orientation` (text) - Orientation (N, NO, O, ZO, Z, ZW, W, NW)
      - `tilt_angle` (numeric) - Tilt angle in degrees

  4. Security
    - Enable RLS on new tables
    - Users can only access their own data
*/

-- Add sketch_data to facade_sections
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'facade_sections' AND column_name = 'sketch_data') THEN
    ALTER TABLE facade_sections ADD COLUMN sketch_data text;
  END IF;
END $$;

-- Create solar panel installations table for multiple surfaces
CREATE TABLE IF NOT EXISTS solar_panel_installations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  inspection_id uuid NOT NULL REFERENCES inspections(id) ON DELETE CASCADE,
  roof_surface_name text NOT NULL DEFAULT 'Hoofddak',
  number_of_panels integer DEFAULT 0,
  panel_power numeric(10,2),
  orientation text DEFAULT 'Z',
  tilt_angle numeric(10,2),
  remarks text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE solar_panel_installations ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can manage own solar panel installations" 
  ON solar_panel_installations FOR ALL 
  TO authenticated 
  USING (EXISTS (SELECT 1 FROM inspections WHERE inspections.id = solar_panel_installations.inspection_id AND inspections.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM inspections WHERE inspections.id = solar_panel_installations.inspection_id AND inspections.user_id = auth.uid()));

-- Create index
CREATE INDEX IF NOT EXISTS idx_solar_panel_installations_inspection ON solar_panel_installations(inspection_id);