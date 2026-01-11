/*
  # Extend Inspection Form with NTA8800 Fields

  1. Updates to inspections table
    - Add new fields for basic information
      - `complex` (text) - Complex name
      - `egw_or_mgw` (text) - EGW or MGW type
      - `building_layer` (text) - Building layer
      - `stair_to_attic` (text) - Stair to attic description
      - `inspector_exam_number` (text) - Inspector exam number

  2. New Tables
    - `construction_floors` - Floor construction details
      - `id` (uuid, primary key)
      - `inspection_id` (uuid) - Reference to inspection
      - `structure` (text) - Construction structure
      - `insulation_mm` (numeric) - Insulation thickness in mm
      - `boundary` (text) - Boundary type
      - `construction_type` (text) - Construction type
      - `post_insulation` (boolean) - Post insulation yes/no
      - `remarks` (text) - Remarks

    - `construction_flat_roofs` - Flat roof construction details
      - Similar structure to floors

    - `construction_sloped_roofs` - Sloped roof construction details
      - Includes `slope_angle` (numeric) - Slope angle in degrees

    - `ventilation_details` - Ventilation system details
      - `inspection_id` (uuid) - Reference to inspection
      - `ventilation_system` (text) - System type
      - `installation_type` (text) - Installation type

    - `heating_details` - Heating system details
      - Multiple fields for heating configuration

    - `facade_sections` - Facade section details
      - `inspection_id` (uuid)
      - `facade_name` (text) - Name (Voorgevel, Achtergevel, etc.)
      - `frame_type` (text) - Frame type
      - `has_draft_proofing` (boolean)
      - `structure` (text)
      - `insulation_mm` (numeric)
      - `post_insulation` (boolean)
      - `cavity_width_mm` (numeric)
      - `boundary` (text)

    - `facade_panels` - Panel details per facade
      - `facade_section_id` (uuid)
      - `panel_code` (text) - P1, P2, etc.
      - `total_thickness_mm` (numeric)
      - `insulation_thickness_mm` (numeric)

    - `facade_shading` - Shading/zonwering details
      - `facade_section_id` (uuid)
      - `panel_code` (text)
      - `shading_type` (text)
      - `control_type` (text)
      - `color` (text)

    - `floor_plans` - Floor plan details
      - `inspection_id` (uuid)
      - `floor_name` (text) - Begane grond, Verdieping 1, etc.
      - `floor_height` (numeric)
      - `sketch_notes` (text)

    - `extension_details` - Aanbouw details
      - `inspection_id` (uuid)
      - `is_living_space` (boolean)
      - `sufficient_daylight` (boolean)
      - `has_wood_plastic_frames` (boolean)
      - `has_draft_proofing` (boolean)
      - `has_radiator` (boolean)

  3. Security
    - Enable RLS on all new tables
    - Users can only access their own inspection data
*/

-- Add new fields to inspections table
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'inspections' AND column_name = 'complex') THEN
    ALTER TABLE inspections ADD COLUMN complex text DEFAULT '';
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'inspections' AND column_name = 'egw_or_mgw') THEN
    ALTER TABLE inspections ADD COLUMN egw_or_mgw text DEFAULT 'EGW';
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'inspections' AND column_name = 'building_layer') THEN
    ALTER TABLE inspections ADD COLUMN building_layer text DEFAULT '';
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'inspections' AND column_name = 'stair_to_attic') THEN
    ALTER TABLE inspections ADD COLUMN stair_to_attic text DEFAULT '';
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'inspections' AND column_name = 'inspector_exam_number') THEN
    ALTER TABLE inspections ADD COLUMN inspector_exam_number text DEFAULT '';
  END IF;
END $$;

-- Construction floors table
CREATE TABLE IF NOT EXISTS construction_floors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  inspection_id uuid NOT NULL REFERENCES inspections(id) ON DELETE CASCADE,
  structure text DEFAULT '',
  insulation_mm numeric(10,2),
  boundary text DEFAULT '',
  construction_type text DEFAULT '',
  post_insulation boolean DEFAULT false,
  remarks text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

-- Construction flat roofs table
CREATE TABLE IF NOT EXISTS construction_flat_roofs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  inspection_id uuid NOT NULL REFERENCES inspections(id) ON DELETE CASCADE,
  structure text DEFAULT '',
  insulation_mm numeric(10,2),
  boundary text DEFAULT '',
  construction_type text DEFAULT '',
  remarks text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

-- Construction sloped roofs table
CREATE TABLE IF NOT EXISTS construction_sloped_roofs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  inspection_id uuid NOT NULL REFERENCES inspections(id) ON DELETE CASCADE,
  structure text DEFAULT '',
  insulation_mm numeric(10,2),
  slope_angle numeric(10,2),
  boundary text DEFAULT '',
  construction_type text DEFAULT '',
  remarks text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

-- Ventilation details table
CREATE TABLE IF NOT EXISTS ventilation_details (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  inspection_id uuid NOT NULL REFERENCES inspections(id) ON DELETE CASCADE,
  ventilation_system text DEFAULT 'Individueel',
  installation_type text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

-- Heating details table
CREATE TABLE IF NOT EXISTS heating_details (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  inspection_id uuid NOT NULL REFERENCES inspections(id) ON DELETE CASCADE,
  heating_system text DEFAULT 'Individueel',
  preferent_device text DEFAULT 'HR107',
  device_brand text DEFAULT '',
  device_type text DEFAULT '',
  device_location text DEFAULT '',
  manufacturing_year integer,
  second_generator boolean DEFAULT false,
  distribution_type text DEFAULT '2 pijpssysteem',
  circulation_pump_power numeric(10,2),
  extra_circulation_pump boolean DEFAULT false,
  appendages_insulated boolean DEFAULT false,
  pipes_unheated_space boolean DEFAULT false,
  pipes_unheated_space_insulated boolean DEFAULT false,
  pipes_crawlspace text DEFAULT '',
  pipes_attic text DEFAULT '',
  pipes_storage text DEFAULT '',
  pipes_cellar text DEFAULT '',
  delivery_system text DEFAULT '',
  radiator_other_room text DEFAULT '',
  heat_delivery_control text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

-- Tapwater details table
CREATE TABLE IF NOT EXISTS tapwater_details (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  inspection_id uuid NOT NULL REFERENCES inspections(id) ON DELETE CASCADE,
  number_of_systems integer DEFAULT 1,
  connected_to text DEFAULT 'Hele woning',
  system_equals_heating boolean DEFAULT false,
  has_shower_wtw boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- Cooling details table
CREATE TABLE IF NOT EXISTS cooling_details (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  inspection_id uuid NOT NULL REFERENCES inspections(id) ON DELETE CASCADE,
  has_cooling boolean DEFAULT false,
  cooling_type text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

-- Solar panels details table
CREATE TABLE IF NOT EXISTS solar_panels_details (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  inspection_id uuid NOT NULL REFERENCES inspections(id) ON DELETE CASCADE,
  has_solar_panels boolean DEFAULT false,
  number_of_panels integer,
  panel_power numeric(10,2),
  orientation text DEFAULT '',
  tilt_angle numeric(10,2),
  created_at timestamptz DEFAULT now()
);

-- Solar boiler details table
CREATE TABLE IF NOT EXISTS solar_boiler_details (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  inspection_id uuid NOT NULL REFERENCES inspections(id) ON DELETE CASCADE,
  has_solar_boiler boolean DEFAULT false,
  collector_area numeric(10,2),
  boiler_volume numeric(10,2),
  created_at timestamptz DEFAULT now()
);

-- Facade sections table
CREATE TABLE IF NOT EXISTS facade_sections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  inspection_id uuid NOT NULL REFERENCES inspections(id) ON DELETE CASCADE,
  facade_name text NOT NULL DEFAULT 'Voorgevel',
  frame_type text DEFAULT '',
  has_draft_proofing boolean DEFAULT false,
  has_wood_plastic_frames boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- Facade section parts table (geveldelen)
CREATE TABLE IF NOT EXISTS facade_section_parts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  facade_section_id uuid NOT NULL REFERENCES facade_sections(id) ON DELETE CASCADE,
  part_name text DEFAULT 'Alle',
  structure text DEFAULT '',
  insulation_mm numeric(10,2),
  post_insulation boolean DEFAULT false,
  cavity_width_mm numeric(10,2),
  boundary text DEFAULT 'Buitenlucht',
  remarks text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

-- Facade panels table
CREATE TABLE IF NOT EXISTS facade_panels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  facade_section_id uuid NOT NULL REFERENCES facade_sections(id) ON DELETE CASCADE,
  panel_code text DEFAULT 'P1',
  total_thickness_mm numeric(10,2),
  insulation_thickness_mm numeric(10,2),
  created_at timestamptz DEFAULT now()
);

-- Facade shading table (zonwering)
CREATE TABLE IF NOT EXISTS facade_shading (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  facade_section_id uuid NOT NULL REFERENCES facade_sections(id) ON DELETE CASCADE,
  panel_code text DEFAULT 'Z1',
  shading_type text DEFAULT '',
  control_type text DEFAULT '',
  color text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

-- Floor plans table
CREATE TABLE IF NOT EXISTS floor_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  inspection_id uuid NOT NULL REFERENCES inspections(id) ON DELETE CASCADE,
  floor_name text NOT NULL DEFAULT 'Begane grond',
  floor_height numeric(10,2),
  sketch_notes text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

-- Extension details table (aanbouw)
CREATE TABLE IF NOT EXISTS extension_details (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  inspection_id uuid NOT NULL REFERENCES inspections(id) ON DELETE CASCADE,
  is_living_space boolean DEFAULT false,
  sufficient_daylight boolean DEFAULT false,
  has_wood_plastic_frames boolean DEFAULT false,
  has_draft_proofing boolean DEFAULT false,
  has_radiator boolean DEFAULT false,
  remarks text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

-- Enable RLS on all new tables
ALTER TABLE construction_floors ENABLE ROW LEVEL SECURITY;
ALTER TABLE construction_flat_roofs ENABLE ROW LEVEL SECURITY;
ALTER TABLE construction_sloped_roofs ENABLE ROW LEVEL SECURITY;
ALTER TABLE ventilation_details ENABLE ROW LEVEL SECURITY;
ALTER TABLE heating_details ENABLE ROW LEVEL SECURITY;
ALTER TABLE tapwater_details ENABLE ROW LEVEL SECURITY;
ALTER TABLE cooling_details ENABLE ROW LEVEL SECURITY;
ALTER TABLE solar_panels_details ENABLE ROW LEVEL SECURITY;
ALTER TABLE solar_boiler_details ENABLE ROW LEVEL SECURITY;
ALTER TABLE facade_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE facade_section_parts ENABLE ROW LEVEL SECURITY;
ALTER TABLE facade_panels ENABLE ROW LEVEL SECURITY;
ALTER TABLE facade_shading ENABLE ROW LEVEL SECURITY;
ALTER TABLE floor_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE extension_details ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for all new tables
-- Construction floors policies
CREATE POLICY "Users can view own construction floors"
  ON construction_floors FOR SELECT
  TO authenticated
  USING (EXISTS (SELECT 1 FROM inspections WHERE inspections.id = construction_floors.inspection_id AND inspections.user_id = auth.uid()));

CREATE POLICY "Users can insert own construction floors"
  ON construction_floors FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM inspections WHERE inspections.id = construction_floors.inspection_id AND inspections.user_id = auth.uid()));

CREATE POLICY "Users can update own construction floors"
  ON construction_floors FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM inspections WHERE inspections.id = construction_floors.inspection_id AND inspections.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM inspections WHERE inspections.id = construction_floors.inspection_id AND inspections.user_id = auth.uid()));

CREATE POLICY "Users can delete own construction floors"
  ON construction_floors FOR DELETE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM inspections WHERE inspections.id = construction_floors.inspection_id AND inspections.user_id = auth.uid()));

-- Similar policies for flat roofs
CREATE POLICY "Users can view own flat roofs"
  ON construction_flat_roofs FOR SELECT
  TO authenticated
  USING (EXISTS (SELECT 1 FROM inspections WHERE inspections.id = construction_flat_roofs.inspection_id AND inspections.user_id = auth.uid()));

CREATE POLICY "Users can insert own flat roofs"
  ON construction_flat_roofs FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM inspections WHERE inspections.id = construction_flat_roofs.inspection_id AND inspections.user_id = auth.uid()));

CREATE POLICY "Users can update own flat roofs"
  ON construction_flat_roofs FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM inspections WHERE inspections.id = construction_flat_roofs.inspection_id AND inspections.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM inspections WHERE inspections.id = construction_flat_roofs.inspection_id AND inspections.user_id = auth.uid()));

CREATE POLICY "Users can delete own flat roofs"
  ON construction_flat_roofs FOR DELETE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM inspections WHERE inspections.id = construction_flat_roofs.inspection_id AND inspections.user_id = auth.uid()));

-- Similar policies for sloped roofs
CREATE POLICY "Users can view own sloped roofs"
  ON construction_sloped_roofs FOR SELECT
  TO authenticated
  USING (EXISTS (SELECT 1 FROM inspections WHERE inspections.id = construction_sloped_roofs.inspection_id AND inspections.user_id = auth.uid()));

CREATE POLICY "Users can insert own sloped roofs"
  ON construction_sloped_roofs FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM inspections WHERE inspections.id = construction_sloped_roofs.inspection_id AND inspections.user_id = auth.uid()));

CREATE POLICY "Users can update own sloped roofs"
  ON construction_sloped_roofs FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM inspections WHERE inspections.id = construction_sloped_roofs.inspection_id AND inspections.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM inspections WHERE inspections.id = construction_sloped_roofs.inspection_id AND inspections.user_id = auth.uid()));

CREATE POLICY "Users can delete own sloped roofs"
  ON construction_sloped_roofs FOR DELETE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM inspections WHERE inspections.id = construction_sloped_roofs.inspection_id AND inspections.user_id = auth.uid()));

-- Policies for ventilation, heating, tapwater, cooling, solar (similar pattern)
CREATE POLICY "Users can manage own ventilation details" ON ventilation_details FOR ALL TO authenticated 
  USING (EXISTS (SELECT 1 FROM inspections WHERE inspections.id = ventilation_details.inspection_id AND inspections.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM inspections WHERE inspections.id = ventilation_details.inspection_id AND inspections.user_id = auth.uid()));

CREATE POLICY "Users can manage own heating details" ON heating_details FOR ALL TO authenticated 
  USING (EXISTS (SELECT 1 FROM inspections WHERE inspections.id = heating_details.inspection_id AND inspections.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM inspections WHERE inspections.id = heating_details.inspection_id AND inspections.user_id = auth.uid()));

CREATE POLICY "Users can manage own tapwater details" ON tapwater_details FOR ALL TO authenticated 
  USING (EXISTS (SELECT 1 FROM inspections WHERE inspections.id = tapwater_details.inspection_id AND inspections.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM inspections WHERE inspections.id = tapwater_details.inspection_id AND inspections.user_id = auth.uid()));

CREATE POLICY "Users can manage own cooling details" ON cooling_details FOR ALL TO authenticated 
  USING (EXISTS (SELECT 1 FROM inspections WHERE inspections.id = cooling_details.inspection_id AND inspections.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM inspections WHERE inspections.id = cooling_details.inspection_id AND inspections.user_id = auth.uid()));

CREATE POLICY "Users can manage own solar panels" ON solar_panels_details FOR ALL TO authenticated 
  USING (EXISTS (SELECT 1 FROM inspections WHERE inspections.id = solar_panels_details.inspection_id AND inspections.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM inspections WHERE inspections.id = solar_panels_details.inspection_id AND inspections.user_id = auth.uid()));

CREATE POLICY "Users can manage own solar boiler" ON solar_boiler_details FOR ALL TO authenticated 
  USING (EXISTS (SELECT 1 FROM inspections WHERE inspections.id = solar_boiler_details.inspection_id AND inspections.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM inspections WHERE inspections.id = solar_boiler_details.inspection_id AND inspections.user_id = auth.uid()));

CREATE POLICY "Users can manage own facade sections" ON facade_sections FOR ALL TO authenticated 
  USING (EXISTS (SELECT 1 FROM inspections WHERE inspections.id = facade_sections.inspection_id AND inspections.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM inspections WHERE inspections.id = facade_sections.inspection_id AND inspections.user_id = auth.uid()));

CREATE POLICY "Users can manage own facade parts" ON facade_section_parts FOR ALL TO authenticated 
  USING (EXISTS (SELECT 1 FROM facade_sections JOIN inspections ON facade_sections.inspection_id = inspections.id WHERE facade_section_parts.facade_section_id = facade_sections.id AND inspections.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM facade_sections JOIN inspections ON facade_sections.inspection_id = inspections.id WHERE facade_section_parts.facade_section_id = facade_sections.id AND inspections.user_id = auth.uid()));

CREATE POLICY "Users can manage own facade panels" ON facade_panels FOR ALL TO authenticated 
  USING (EXISTS (SELECT 1 FROM facade_sections JOIN inspections ON facade_sections.inspection_id = inspections.id WHERE facade_panels.facade_section_id = facade_sections.id AND inspections.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM facade_sections JOIN inspections ON facade_sections.inspection_id = inspections.id WHERE facade_panels.facade_section_id = facade_sections.id AND inspections.user_id = auth.uid()));

CREATE POLICY "Users can manage own facade shading" ON facade_shading FOR ALL TO authenticated 
  USING (EXISTS (SELECT 1 FROM facade_sections JOIN inspections ON facade_sections.inspection_id = inspections.id WHERE facade_shading.facade_section_id = facade_sections.id AND inspections.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM facade_sections JOIN inspections ON facade_sections.inspection_id = inspections.id WHERE facade_shading.facade_section_id = facade_sections.id AND inspections.user_id = auth.uid()));

CREATE POLICY "Users can manage own floor plans" ON floor_plans FOR ALL TO authenticated 
  USING (EXISTS (SELECT 1 FROM inspections WHERE inspections.id = floor_plans.inspection_id AND inspections.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM inspections WHERE inspections.id = floor_plans.inspection_id AND inspections.user_id = auth.uid()));

CREATE POLICY "Users can manage own extension details" ON extension_details FOR ALL TO authenticated 
  USING (EXISTS (SELECT 1 FROM inspections WHERE inspections.id = extension_details.inspection_id AND inspections.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM inspections WHERE inspections.id = extension_details.inspection_id AND inspections.user_id = auth.uid()));

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_construction_floors_inspection ON construction_floors(inspection_id);
CREATE INDEX IF NOT EXISTS idx_construction_flat_roofs_inspection ON construction_flat_roofs(inspection_id);
CREATE INDEX IF NOT EXISTS idx_construction_sloped_roofs_inspection ON construction_sloped_roofs(inspection_id);
CREATE INDEX IF NOT EXISTS idx_ventilation_details_inspection ON ventilation_details(inspection_id);
CREATE INDEX IF NOT EXISTS idx_heating_details_inspection ON heating_details(inspection_id);
CREATE INDEX IF NOT EXISTS idx_tapwater_details_inspection ON tapwater_details(inspection_id);
CREATE INDEX IF NOT EXISTS idx_facade_sections_inspection ON facade_sections(inspection_id);
CREATE INDEX IF NOT EXISTS idx_facade_section_parts_section ON facade_section_parts(facade_section_id);
CREATE INDEX IF NOT EXISTS idx_facade_panels_section ON facade_panels(facade_section_id);
CREATE INDEX IF NOT EXISTS idx_facade_shading_section ON facade_shading(facade_section_id);
CREATE INDEX IF NOT EXISTS idx_floor_plans_inspection ON floor_plans(inspection_id);
CREATE INDEX IF NOT EXISTS idx_extension_details_inspection ON extension_details(inspection_id);