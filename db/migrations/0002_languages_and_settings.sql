-- Names and descriptions now hold one text per language: {"fr": "", "ar": "", "en": ""}.
-- Each shade also gets an id, so it can be renamed or translated and still be the same shade.
UPDATE products SET
  name = json_object('fr', '', 'ar', '', 'en', name),
  description = json_object('fr', '', 'ar', '', 'en', description),
  options = (
    SELECT json_group_array(json_object(
      'id', 'shade-' || key,
      'name', json_object('fr', '', 'ar', '', 'en', json_extract(value, '$.name')),
      'hex', json_extract(value, '$.hex')
    ))
    FROM json_each(products.options)
  );

-- One row. Until it exists, the shop uses the starting values in src/config/shop.ts.
CREATE TABLE settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  data TEXT NOT NULL CHECK (json_valid(data)),
  updated_at INTEGER NOT NULL
);
