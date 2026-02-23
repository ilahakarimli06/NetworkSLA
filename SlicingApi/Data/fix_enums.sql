-- Fix enum values in PostgreSQL
-- Run this script to update enum values to match the backend expectations

-- Drop existing enum types if they exist
DROP TYPE IF EXISTS sla_profile_category CASCADE;
DROP TYPE IF EXISTS profile_status_enum CASCADE;

-- Create sla_profile_category enum with correct values
CREATE TYPE sla_profile_category AS ENUM (
    'high_performance',
    'standard',
    'iot_optimized',
    'mission_critical',
    'massive_connectivity',
    'latency_sensitive',
    'bandwidth_intensive',
    'secure_comm',
    'vehicular',
    'remote_control',
    'energy_efficient'
);

-- Create profile_status_enum with correct values
CREATE TYPE profile_status_enum AS ENUM (
    'active',
    'inactive',
    'deprecated'
);

-- Update existing tables to use the new enum types
-- Note: This will fail if there are existing data with incompatible values
-- You may need to migrate existing data first

-- Check if sla_profiles table exists and update status column
DO $$ 
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'sla_profiles') THEN
        -- Update status column type
        ALTER TABLE sla_profiles 
        ALTER COLUMN status TYPE profile_status_enum 
        USING status::text::profile_status_enum;
        
        -- Update category column type
        ALTER TABLE sla_profiles 
        ALTER COLUMN category TYPE sla_profile_category 
        USING category::text::sla_profile_category;
        
        RAISE NOTICE 'Updated sla_profiles table enum columns';
    ELSE
        RAISE NOTICE 'sla_profiles table does not exist';
    END IF;
END
$$;

-- Verify the changes
SELECT enumlabel 
FROM pg_enum 
WHERE enumtypid = (SELECT oid FROM pg_type WHERE typname = 'sla_profile_category')
ORDER BY enumsortorder;

SELECT enumlabel 
FROM pg_enum 
WHERE enumtypid = (SELECT oid FROM pg_type WHERE typname = 'profile_status_enum')
ORDER BY enumsortorder; 