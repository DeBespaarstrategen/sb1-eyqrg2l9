/*
  # Add Facade Orientation and Construction Details

  1. Updates to solar_panel_installations table
    - Add `facade_orientation` (text) - Which facade the panels face (Voorgevel, Achtergevel, etc.)

  2. Updates to construction tables for dropdown values
    - These tables already exist, but we ensure they can handle the dropdown values
    
  3. Updates to facade_section_parts table
    - Add `has_cavity` (boolean) - Whether the wall has a cavity (spouw)
    - Insulation_mm already exists

  4. Security
    - No changes needed to RLS policies
*/

-- Add facade_orientation to solar_panel_installations
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'solar_panel_installations' AND column_name = 'facade_orientation') THEN
    ALTER TABLE solar_panel_installations ADD COLUMN facade_orientation text;
  END IF;
END $$;

-- Add has_cavity to facade_section_parts
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'facade_section_parts' AND column_name = 'has_cavity') THEN
    ALTER TABLE facade_section_parts ADD COLUMN has_cavity boolean DEFAULT false;
  END IF;
END $$;