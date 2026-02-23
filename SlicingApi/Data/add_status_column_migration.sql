-- Migration to add status column to sla_profiles table
-- Run this script against your PostgreSQL database

-- Create enum type for SLA Profile Status
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'sla_profile_status') THEN
        CREATE TYPE sla_profile_status AS ENUM ('Active', 'Inactive', 'Deprecated');
    END IF;
END
$$;

-- Add status column to sla_profiles table
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'sla_profiles' AND column_name = 'status') THEN
        ALTER TABLE sla_profiles 
        ADD COLUMN status sla_profile_status NOT NULL DEFAULT 'Active';
        
        -- Update existing records to have Active status by default
        UPDATE sla_profiles SET status = 'Active' WHERE status IS NULL;
        
        RAISE NOTICE 'Added status column to sla_profiles table with default value Active';
    ELSE
        RAISE NOTICE 'Status column already exists in sla_profiles table';
    END IF;
END
$$;

-- Verify the changes
SELECT column_name, data_type, is_nullable, column_default 
FROM information_schema.columns 
WHERE table_name = 'sla_profiles' 
ORDER BY ordinal_position; 