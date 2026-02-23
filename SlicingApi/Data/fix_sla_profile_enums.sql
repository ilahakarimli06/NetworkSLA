-- Fix SLA Profile enum issues in PostgreSQL
-- This script ensures the database has the correct enum types and values

-- First, let's check what enum types currently exist
DO $$ 
BEGIN
    RAISE NOTICE 'Checking existing enum types...';
    
    -- Check for sla_profile_status
    IF EXISTS (SELECT 1 FROM pg_type WHERE typname = 'sla_profile_status') THEN
        RAISE NOTICE 'sla_profile_status enum exists';
    ELSE
        RAISE NOTICE 'sla_profile_status enum does not exist';
    END IF;
    
    -- Check for profile_status_enum
    IF EXISTS (SELECT 1 FROM pg_type WHERE typname = 'profile_status_enum') THEN
        RAISE NOTICE 'profile_status_enum enum exists';
    ELSE
        RAISE NOTICE 'profile_status_enum enum does not exist';
    END IF;
END
$$;

-- Drop conflicting enum types if they exist
DROP TYPE IF EXISTS profile_status_enum CASCADE;

-- Ensure sla_profile_status exists with correct values
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'sla_profile_status') THEN
        CREATE TYPE sla_profile_status AS ENUM ('active', 'inactive', 'deprecated');
        RAISE NOTICE 'Created sla_profile_status enum with lowercase values';
    ELSE
        -- Check if we need to update the enum values
        IF EXISTS (SELECT 1 FROM pg_enum WHERE enumtypid = (SELECT oid FROM pg_type WHERE typname = 'sla_profile_status') AND enumlabel = 'Active') THEN
            -- Convert from Pascal case to lowercase
            ALTER TYPE sla_profile_status RENAME VALUE 'Active' TO 'active';
            ALTER TYPE sla_profile_status RENAME VALUE 'Inactive' TO 'inactive';
            ALTER TYPE sla_profile_status RENAME VALUE 'Deprecated' TO 'deprecated';
            RAISE NOTICE 'Updated sla_profile_status enum values to lowercase';
        ELSE
            RAISE NOTICE 'sla_profile_status enum already has correct lowercase values';
        END IF;
    END IF;
END
$$;

-- Ensure sla_profile_category exists with correct values
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'sla_profile_category') THEN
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
        RAISE NOTICE 'Created sla_profile_category enum';
    ELSE
        RAISE NOTICE 'sla_profile_category enum already exists';
    END IF;
END
$$;

-- Update sla_profiles table if it exists
DO $$ 
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'sla_profiles') THEN
        -- Update status column if it exists
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'sla_profiles' AND column_name = 'status') THEN
            -- Try to update the status column type
            BEGIN
                ALTER TABLE sla_profiles ALTER COLUMN status TYPE sla_profile_status USING status::text::sla_profile_status;
                RAISE NOTICE 'Updated status column to use sla_profile_status enum';
            EXCEPTION WHEN OTHERS THEN
                RAISE NOTICE 'Could not update status column: %', SQLERRM;
            END;
        ELSE
            -- Add status column if it doesn't exist
            ALTER TABLE sla_profiles ADD COLUMN status sla_profile_status NOT NULL DEFAULT 'active';
            RAISE NOTICE 'Added status column with default value active';
        END IF;
        
        -- Update category column if it exists
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'sla_profiles' AND column_name = 'category') THEN
            -- Try to update the category column type
            BEGIN
                ALTER TABLE sla_profiles ALTER COLUMN category TYPE sla_profile_category USING category::text::sla_profile_category;
                RAISE NOTICE 'Updated category column to use sla_profile_category enum';
            EXCEPTION WHEN OTHERS THEN
                RAISE NOTICE 'Could not update category column: %', SQLERRM;
            END;
        ELSE
            -- Add category column if it doesn't exist
            ALTER TABLE sla_profiles ADD COLUMN category sla_profile_category NOT NULL DEFAULT 'standard';
            RAISE NOTICE 'Added category column with default value standard';
        END IF;
    ELSE
        RAISE NOTICE 'sla_profiles table does not exist';
    END IF;
END
$$;

-- Verify the changes
SELECT 'sla_profile_status enum values:' as info;
SELECT enumlabel 
FROM pg_enum 
WHERE enumtypid = (SELECT oid FROM pg_type WHERE typname = 'sla_profile_status')
ORDER BY enumsortorder;

SELECT 'sla_profile_category enum values:' as info;
SELECT enumlabel 
FROM pg_enum 
WHERE enumtypid = (SELECT oid FROM pg_type WHERE typname = 'sla_profile_category')
ORDER BY enumsortorder;

SELECT 'sla_profiles table columns:' as info;
SELECT column_name, data_type, is_nullable, column_default 
FROM information_schema.columns 
WHERE table_name = 'sla_profiles' 
ORDER BY ordinal_position; 