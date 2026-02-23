-- Migration to add metric_type and status columns to sla_objectives table
-- Run this script against your PostgreSQL database

-- Create enum type for Metric Type
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'metric_type_enum') THEN
        CREATE TYPE metric_type_enum AS ENUM (
            'LATENCY',
            'JITTER', 
            'ONE_WAY_DELAY',
            'ROUND_TRIP_TIME',
            'TRANSMISSION_DELAY',
            'THROUGHPUT',
            'BANDWIDTH',
            'DATA_RATE',
            'AVAILABILITY',
            'RELIABILITY',
            'UPTIME',
            'FAILURE_RATE',
            'PACKET_LOSS_RATE',
            'DUPLICATION_RATE',
            'OUT_OF_ORDER_RATE',
            'BIT_ERROR_RATE',
            'MEASUREMENT_ACCURACY',
            'TIMESTAMP_ACCURACY',
            'SERVICE_STABILITY',
            'VARIANCE',
            'MEAN_OPINION_SCORE',
            'FRAME_RATE',
            'CONNECTION_SETUP_TIME',
            'SESSION_CONTINUITY'
        );
    END IF;
END
$$;

-- Create enum type for Objective Status
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'objective_status_enum') THEN
        CREATE TYPE objective_status_enum AS ENUM ('ACTIVE', 'INACTIVE', 'DEPRECATED');
    END IF;
END
$$;

-- Add metric_type column to sla_objectives table
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'sla_objectives' AND column_name = 'metric_type') THEN
        ALTER TABLE sla_objectives 
        ADD COLUMN metric_type metric_type_enum NOT NULL DEFAULT 'LATENCY';
        
        -- Update existing records based on metric_name patterns
        UPDATE sla_objectives SET metric_type = 'LATENCY' 
        WHERE LOWER(metric_name) LIKE '%latency%' OR LOWER(metric_name) LIKE '%delay%';
        
        UPDATE sla_objectives SET metric_type = 'THROUGHPUT' 
        WHERE LOWER(metric_name) LIKE '%throughput%' OR LOWER(metric_name) LIKE '%bandwidth%';
        
        UPDATE sla_objectives SET metric_type = 'AVAILABILITY' 
        WHERE LOWER(metric_name) LIKE '%availability%' OR LOWER(metric_name) LIKE '%uptime%';
        
        UPDATE sla_objectives SET metric_type = 'PACKET_LOSS_RATE' 
        WHERE LOWER(metric_name) LIKE '%packet%' OR LOWER(metric_name) LIKE '%loss%';
        
        UPDATE sla_objectives SET metric_type = 'JITTER' 
        WHERE LOWER(metric_name) LIKE '%jitter%' OR LOWER(metric_name) LIKE '%variance%';
        
        RAISE NOTICE 'Added metric_type column to sla_objectives table';
    ELSE
        RAISE NOTICE 'metric_type column already exists in sla_objectives table';
    END IF;
END
$$;

-- Add status column to sla_objectives table
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'sla_objectives' AND column_name = 'status') THEN
        ALTER TABLE sla_objectives 
        ADD COLUMN status objective_status_enum NOT NULL DEFAULT 'ACTIVE';
        
        -- Update existing records to have Active status by default
        UPDATE sla_objectives SET status = 'ACTIVE' WHERE status IS NULL;
        
        RAISE NOTICE 'Added status column to sla_objectives table with default value ACTIVE';
    ELSE
        RAISE NOTICE 'Status column already exists in sla_objectives table';
    END IF;
END
$$;

-- Verify the changes
SELECT column_name, data_type, is_nullable, column_default 
FROM information_schema.columns 
WHERE table_name = 'sla_objectives' 
ORDER BY ordinal_position;

-- Show current sla_objectives records with new columns
SELECT id, metric_name, metric_type, status, target_value, unit, measurement_interval
FROM sla_objectives
ORDER BY created_at DESC; 