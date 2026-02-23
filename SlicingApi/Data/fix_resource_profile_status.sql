-- Fix Resource Profile Status Enum Issue
-- This script fixes the status column type mismatch in resource_profiles table

-- First, check current status column type
SELECT column_name, data_type, udt_name 
FROM information_schema.columns 
WHERE table_name = 'resource_profiles' AND column_name = 'status';

-- Drop existing enum type if it exists with wrong name
DROP TYPE IF EXISTS status_enum CASCADE;

-- Create the correct enum type for resource profiles
CREATE TYPE status_enum AS ENUM (
    'Draft',
    'Active', 
    'Deactive',
    'Terminated'
);

-- Update the resource_profiles table to use the correct enum type
DO $$ 
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'resource_profiles') THEN
        -- First, convert any existing integer values to text
        ALTER TABLE resource_profiles 
        ALTER COLUMN status TYPE text 
        USING CASE 
            WHEN status = 0 THEN 'Draft'
            WHEN status = 1 THEN 'Active'
            WHEN status = 2 THEN 'Deactive'
            WHEN status = 3 THEN 'Terminated'
            ELSE 'Draft'
        END;
        
        -- Then convert to enum type
        ALTER TABLE resource_profiles 
        ALTER COLUMN status TYPE status_enum 
        USING status::status_enum;
        
        RAISE NOTICE 'Updated resource_profiles.status column to use status_enum';
    ELSE
        RAISE NOTICE 'resource_profiles table does not exist';
    END IF;
END
$$;

-- Verify the changes
SELECT enumlabel 
FROM pg_enum 
WHERE enumtypid = (SELECT oid FROM pg_type WHERE typname = 'status_enum')
ORDER BY enumsortorder;

-- Check the column type again
SELECT column_name, data_type, udt_name 
FROM information_schema.columns 
WHERE table_name = 'resource_profiles' AND column_name = 'status'; 