-- Check existing enum values in PostgreSQL
-- Run this script to see what enum values are currently defined

-- Check sla_profile_category enum values
SELECT enumlabel 
FROM pg_enum 
WHERE enumtypid = (SELECT oid FROM pg_type WHERE typname = 'sla_profile_category')
ORDER BY enumsortorder;

-- Check profile_status_enum values
SELECT enumlabel 
FROM pg_enum 
WHERE enumtypid = (SELECT oid FROM pg_type WHERE typname = 'profile_status_enum')
ORDER BY enumsortorder;

-- Check if enum types exist
SELECT typname, typtype 
FROM pg_type 
WHERE typname IN ('sla_profile_category', 'profile_status_enum'); 