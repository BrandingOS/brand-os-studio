-- 047: a brand whose name has no Latin letters gets a usable address.
--
-- generate_brand_slug() stripped everything outside a-z0-9, so an Arabic name
-- became '' (then '_2', '_3'…) and /b/:slug could not open the brand. Arabic is
-- now spelled in Latin letters first; anything still empty falls back to 'brand'.
-- Same table as src/shared/brand/latinize.ts. Latin names are unchanged, and
-- existing good slugs are left alone so old links survive.
CREATE OR REPLACE FUNCTION public.generate_brand_slug(brand_name TEXT, brand_id UUID DEFAULT NULL)
RETURNS TEXT AS $$
DECLARE
    spelled TEXT := regexp_replace(brand_name, '[ًٌٍَُِّْـء]', '', 'g');
    base_slug TEXT;
    final_slug TEXT;
    counter INTEGER := 1;
BEGIN
    -- Letters that need two come first; the rest map one to one.
    spelled := replace(replace(replace(replace(replace(replace(spelled, 'ث', 'th'), 'خ', 'kh'), 'ذ', 'dh'), 'ش', 'sh'), 'غ', 'gh'), 'چ', 'ch');
    spelled := translate(spelled,
        'اأإآٱبتجحدرزسصضطظعفقكلمنهويىةؤئپڤگ٠١٢٣٤٥٦٧٨٩',
        'aaiaabtjhdrzssdtzafqklmnhwyaawypvg0123456789');
    base_slug := lower(trim(regexp_replace(spelled, '[^a-zA-Z0-9\s]', '', 'g')));
    base_slug := regexp_replace(base_slug, '\s+', '_', 'g');
    IF base_slug = '' THEN base_slug := 'brand'; END IF;
    final_slug := base_slug;
    WHILE EXISTS (
        SELECT 1 FROM public.brands
        WHERE slug = final_slug
        AND (brand_id IS NULL OR id != brand_id)
    ) LOOP
        counter := counter + 1;
        final_slug := base_slug || '_' || counter;
    END LOOP;
    RETURN final_slug;
END;
$$ LANGUAGE plpgsql;

-- Repair only the addresses the old rule broke, one at a time so each sees the last.
DO $$
DECLARE b RECORD;
BEGIN
    FOR b IN SELECT id, name FROM public.brands WHERE slug ~ '^(_[0-9]+)?$' LOOP
        UPDATE public.brands SET slug = public.generate_brand_slug(b.name, b.id) WHERE id = b.id;
    END LOOP;
END $$;
