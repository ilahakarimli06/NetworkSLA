-- Fix Coverage Areas Format Migration
-- This script cleans up inconsistent coverage area formats in the database
-- and ensures only valid Turkish city names are stored

BEGIN;

-- First, let's see what data we have
SELECT id, name, coverage_areas 
FROM network_slices 
WHERE coverage_areas IS NOT NULL 
AND array_length(coverage_areas, 1) > 0
ORDER BY created_at;

-- Clean up coverage areas that contain codes instead of city names
-- Remove entries that look like codes (contain numbers or are not valid city names)
UPDATE network_slices 
SET coverage_areas = ARRAY[]::text[]
WHERE coverage_areas IS NOT NULL 
AND (
    -- Contains entries that look like codes (letters + numbers)
    EXISTS (
        SELECT 1 FROM unnest(coverage_areas) as area 
        WHERE area ~ '[0-9]' OR length(area) <= 6
    )
    OR 
    -- Contains entries not in our valid cities list
    EXISTS (
        SELECT 1 FROM unnest(coverage_areas) as area 
        WHERE area NOT IN (
            'Adana', 'Adıyaman', 'Afyonkarahisar', 'Ağrı', 'Amasya', 'Ankara', 'Antalya', 'Artvin', 'Aydın', 'Balıkesir',
            'Bilecik', 'Bingöl', 'Bitlis', 'Bolu', 'Burdur', 'Bursa', 'Çanakkale', 'Çankırı', 'Çorum', 'Denizli',
            'Diyarbakır', 'Düzce', 'Edirne', 'Elazığ', 'Erzincan', 'Erzurum', 'Eskişehir', 'Gaziantep', 'Giresun', 'Gümüşhane',
            'Hakkâri', 'Hatay', 'Iğdır', 'Isparta', 'İstanbul', 'İzmir', 'Kahramanmaraş', 'Karabük', 'Karaman', 'Kars',
            'Kastamonu', 'Kayseri', 'Kırıkkale', 'Kırklareli', 'Kırşehir', 'Kilis', 'Kocaeli', 'Konya', 'Kütahya', 'Malatya',
            'Manisa', 'Mardin', 'Mersin', 'Muğla', 'Muş', 'Nevşehir', 'Niğde', 'Ordu', 'Osmaniye', 'Rize',
            'Sakarya', 'Samsun', 'Siirt', 'Sinop', 'Sivas', 'Şanlıurfa', 'Şırnak', 'Tekirdağ', 'Tokat', 'Trabzon',
            'Tunceli', 'Uşak', 'Van', 'Yalova', 'Yozgat', 'Zonguldak'
        )
    )
);

-- Log what was cleaned
SELECT 
    COUNT(*) as cleaned_slices,
    'Cleaned slices with invalid coverage area formats' as message
FROM network_slices 
WHERE coverage_areas = ARRAY[]::text[];

-- Verify the cleanup
SELECT 
    id, 
    name, 
    coverage_areas,
    CASE 
        WHEN array_length(coverage_areas, 1) IS NULL THEN 'Empty'
        WHEN array_length(coverage_areas, 1) = 0 THEN 'Empty'
        ELSE 'Has Cities: ' || array_to_string(coverage_areas, ', ')
    END as status
FROM network_slices 
ORDER BY created_at DESC;

COMMIT;

-- Add a check constraint to prevent future invalid data
ALTER TABLE network_slices 
ADD CONSTRAINT check_valid_coverage_areas 
CHECK (
    coverage_areas IS NULL OR 
    array_length(coverage_areas, 1) IS NULL OR
    NOT EXISTS (
        SELECT 1 FROM unnest(coverage_areas) as area 
        WHERE area NOT IN (
            'Adana', 'Adıyaman', 'Afyonkarahisar', 'Ağrı', 'Amasya', 'Ankara', 'Antalya', 'Artvin', 'Aydın', 'Balıkesir',
            'Bilecik', 'Bingöl', 'Bitlis', 'Bolu', 'Burdur', 'Bursa', 'Çanakkale', 'Çankırı', 'Çorum', 'Denizli',
            'Diyarbakır', 'Düzce', 'Edirne', 'Elazığ', 'Erzincan', 'Erzurum', 'Eskişehir', 'Gaziantep', 'Giresun', 'Gümüşhane',
            'Hakkâri', 'Hatay', 'Iğdır', 'Isparta', 'İstanbul', 'İzmir', 'Kahramanmaraş', 'Karabük', 'Karaman', 'Kars',
            'Kastamonu', 'Kayseri', 'Kırıkkale', 'Kırklareli', 'Kırşehir', 'Kilis', 'Kocaeli', 'Konya', 'Kütahya', 'Malatya',
            'Manisa', 'Mardin', 'Mersin', 'Muğla', 'Muş', 'Nevşehir', 'Niğde', 'Ordu', 'Osmaniye', 'Rize',
            'Sakarya', 'Samsun', 'Siirt', 'Sinop', 'Sivas', 'Şanlıurfa', 'Şırnak', 'Tekirdağ', 'Tokat', 'Trabzon',
            'Tunceli', 'Uşak', 'Van', 'Yalova', 'Yozgat', 'Zonguldak'
        )
    )
);
