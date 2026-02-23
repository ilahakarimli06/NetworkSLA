-- Convert Coverage Area Codes to City Names
-- This script converts location codes to proper Turkish city names

BEGIN;

-- First, let's see what codes we have
SELECT DISTINCT unnest(coverage_areas) as code
FROM network_slices 
WHERE coverage_areas IS NOT NULL 
AND array_length(coverage_areas, 1) > 0
ORDER BY code;

-- Create a mapping function to convert codes to city names
CREATE OR REPLACE FUNCTION convert_area_code_to_city(code text) 
RETURNS text AS $$
BEGIN
    -- Istanbul codes
    IF code IN ('IST001', 'IST002', 'IST003', 'IST004', 'IST005') THEN
        RETURN 'İstanbul';
    
    -- Ankara codes  
    ELSIF code IN ('ANK001', 'ANK002', 'ANK003') THEN
        RETURN 'Ankara';
    
    -- İzmir codes
    ELSIF code IN ('IZM001', 'IZM002', 'IZM003') THEN
        RETURN 'İzmir';
        
    -- Bursa codes
    ELSIF code IN ('BUR001', 'BUR002') THEN
        RETURN 'Bursa';
        
    -- Kocaeli codes
    ELSIF code IN ('KOC001', 'KOC002') THEN
        RETURN 'Kocaeli';
        
    -- Adana codes
    ELSIF code IN ('ADN001', 'ADN002') THEN
        RETURN 'Adana';
        
    -- Antalya codes
    ELSIF code IN ('ANT001', 'ANT002') THEN
        RETURN 'Antalya';
        
    -- Konya codes
    ELSIF code IN ('KON001', 'KON002') THEN
        RETURN 'Konya';
        
    -- Gaziantep codes
    ELSIF code IN ('GAZ001', 'GAZ002') THEN
        RETURN 'Gaziantep';
        
    -- Mersin codes
    ELSIF code IN ('MER001', 'MER002') THEN
        RETURN 'Mersin';
        
    -- Kayseri codes
    ELSIF code IN ('KAY001', 'KAY002') THEN
        RETURN 'Kayseri';
        
    -- Eskişehir codes
    ELSIF code IN ('ESK001', 'ESK002') THEN
        RETURN 'Eskişehir';
        
    -- Diyarbakır codes
    ELSIF code IN ('DYR001', 'DYR002') THEN
        RETURN 'Diyarbakır';
        
    -- Samsun codes
    ELSIF code IN ('SAM001', 'SAM002') THEN
        RETURN 'Samsun';
        
    -- Denizli codes
    ELSIF code IN ('DNZ001', 'DNZ002') THEN
        RETURN 'Denizli';
        
    -- Şanlıurfa codes
    ELSIF code IN ('SUR001', 'SUR002') THEN
        RETURN 'Şanlıurfa';
        
    -- Adapazarı/Sakarya codes
    ELSIF code IN ('ADP001', 'SAK001') THEN
        RETURN 'Sakarya';
        
    -- Trabzon codes
    ELSIF code IN ('TRB001', 'TRB002') THEN
        RETURN 'Trabzon';
        
    -- Erzurum codes
    ELSIF code IN ('ERZ001', 'ERZ002') THEN
        RETURN 'Erzurum';
        
    -- Malatya codes
    ELSIF code IN ('MLT001', 'MLT002') THEN
        RETURN 'Malatya';
        
    -- Manisa codes
    ELSIF code IN ('MNS001', 'MNS002') THEN
        RETURN 'Manisa';
        
    -- Balıkesir codes
    ELSIF code IN ('BLK001', 'BLK002') THEN
        RETURN 'Balıkesir';
        
    -- Kahramanmaraş codes
    ELSIF code IN ('KMR001', 'KMR002') THEN
        RETURN 'Kahramanmaraş';
        
    -- Van codes
    ELSIF code IN ('VAN001', 'VAN002') THEN
        RETURN 'Van';
        
    -- Aydın codes
    ELSIF code IN ('AYD001', 'AYD002') THEN
        RETURN 'Aydın';
        
    -- Tekirdağ codes
    ELSIF code IN ('TKR001', 'TKR002') THEN
        RETURN 'Tekirdağ';
        
    -- If no match found, return the original code (for manual review)
    ELSE
        RETURN code;
    END IF;
END;
$$ LANGUAGE plpgsql;

-- Update network slices with converted city names
UPDATE network_slices 
SET coverage_areas = (
    SELECT array_agg(DISTINCT convert_area_code_to_city(area))
    FROM unnest(coverage_areas) as area
    WHERE convert_area_code_to_city(area) IN (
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
WHERE coverage_areas IS NOT NULL 
AND EXISTS (
    SELECT 1 FROM unnest(coverage_areas) as area 
    WHERE area ~ '[0-9]'
);

-- Show conversion results
SELECT 
    id,
    name,
    coverage_areas,
    'Converted from codes to city names' as status
FROM network_slices 
WHERE coverage_areas IS NOT NULL 
AND array_length(coverage_areas, 1) > 0
ORDER BY created_at DESC;

-- Clean up: Drop the temporary function
DROP FUNCTION convert_area_code_to_city(text);

COMMIT;
