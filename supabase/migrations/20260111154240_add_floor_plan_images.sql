/*
  # Add Floor Plan Image Fields

  1. Updates to floor_plans table
    - Add `background_image` (text) - Stores the scanned building blueprint image data
    - Add `sketch_data` (text) - Stores the annotation/drawing overlay data

  2. Changes
    - These fields will store base64 encoded image data
    - `background_image` contains the scanned blueprint from camera
    - `sketch_data` contains the pen annotations drawn over the blueprint

  3. Security
    - No changes needed to RLS policies (already configured)
*/

-- Add background_image and sketch_data columns to floor_plans
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'floor_plans' AND column_name = 'background_image') THEN
    ALTER TABLE floor_plans ADD COLUMN background_image text;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'floor_plans' AND column_name = 'sketch_data') THEN
    ALTER TABLE floor_plans ADD COLUMN sketch_data text;
  END IF;
END $$;