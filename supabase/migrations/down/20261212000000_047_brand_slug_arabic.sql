-- Down for 047. Puts back the ASCII-only rule; repaired slugs stay, they are valid addresses.
CREATE OR REPLACE FUNCTION public.generate_brand_slug(brand_name TEXT, brand_id UUID DEFAULT NULL)
RETURNS TEXT AS $$
DECLARE
    base_slug TEXT;
    final_slug TEXT;
    counter INTEGER := 1;
BEGIN
    base_slug := lower(trim(regexp_replace(brand_name, '[^a-zA-Z0-9\s]', '', 'g')));
    base_slug := regexp_replace(base_slug, '\s+', '_', 'g');
    final_slug := base_slug;
    WHILE EXISTS (SELECT 1 FROM public.brands WHERE slug = final_slug AND (brand_id IS NULL OR id != brand_id)) LOOP
        counter := counter + 1;
        final_slug := base_slug || '_' || counter;
    END LOOP;
    RETURN final_slug;
END;
$$ LANGUAGE plpgsql;
DO $$ BEGIN RAISE NOTICE 'down/047 OK — ASCII-only slugs restored'; END $$;
