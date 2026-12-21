-- Tadka Tales seed data.
-- SAMPLE DATA: prices, ingredients, allergens, prep times, delivery zones and contact details are
-- placeholders and must be verified by the restaurant owner before production use.

select set_config('tadka.seeding', 'on', false);

-- ---------------------------------------------------------------------------
-- Categories
-- ---------------------------------------------------------------------------
insert into public.categories (slug, name, description, art, sort_order) values
  ('north-indian', 'North Indian', 'Slow-simmered gravies, tandoor smoke and buttery breads.', 'butter-chicken', 1),
  ('south-indian', 'South Indian', 'Crisp dosas, soft idlis and coconut-bright chutneys.', 'masala-dosa', 2),
  ('biryani', 'Biryani & Rice', 'Dum-sealed biryanis and everyday tempered rice.', 'chicken-biryani', 3),
  ('street-food', 'Street Food', 'The loud, generous food of Indian street corners.', 'chole-bhature', 4),
  ('thalis', 'Thalis & Meals', 'A whole meal on one plate.', 'north-indian-thali', 5),
  ('desserts', 'Desserts', 'Syrupy, milky, cardamom-scented endings.', 'gulab-jamun', 6),
  ('beverages', 'Beverages', 'Lassi, chaas and proper filter coffee.', 'mango-lassi', 7);

-- ---------------------------------------------------------------------------
-- Products (prices in paise)
-- ---------------------------------------------------------------------------
insert into public.products
  (slug, category_id, name, short_description, description, cuisine, is_veg, spice_level, serving_size,
   ingredients, allergens, prep_minutes, price_paise, compare_at_paise, art, image_alt,
   is_featured, is_bestseller, is_new, sort_order)
select v.slug, c.id, v.name, v.short_description, v.description, v.cuisine, v.is_veg, v.spice_level, v.serving_size,
  v.ingredients, v.allergens, v.prep_minutes, v.price_paise, v.compare_at_paise, v.slug, v.name,
  v.is_featured, v.is_bestseller, v.is_new, v.sort_order
from (values
  -- North Indian
  ('butter-chicken', 'north-indian', 'Butter Chicken', 'Charred tandoori chicken in a silky tomato-butter gravy.',
   'Chicken thigh marinated overnight in yoghurt and Kashmiri chilli, roasted in the tandoor, then folded into a slow-cooked tomato gravy finished with butter, cream and crushed kasuri methi.',
   'north_indian', false, 1, 'Serves 1–2 (400 g)', array['Chicken','Tomato','Butter','Cream','Kasuri methi','Kashmiri chilli','Ginger','Garlic'],
   array['Milk'], 25, 34900, 38900, true, true, false, 1),
  ('paneer-butter-masala', 'north-indian', 'Paneer Butter Masala', 'Soft paneer cubes in a rich, mildly sweet makhani gravy.',
   'Fresh paneer simmered in a cashew-thickened tomato and butter gravy, finished with cream and fenugreek.',
   'north_indian', true, 1, 'Serves 1–2 (380 g)', array['Paneer','Tomato','Butter','Cashew','Cream','Kasuri methi'],
   array['Milk','Tree nuts'], 20, 29900, null, true, true, false, 2),
  ('dal-makhani', 'north-indian', 'Dal Makhani', 'Black lentils cooked low and slow overnight.',
   'Whole urad and rajma simmered for hours with tomato, butter and cream until velvety and smoky.',
   'north_indian', true, 1, 'Serves 1–2 (350 g)', array['Black urad','Rajma','Tomato','Butter','Cream','Garlic'],
   array['Milk'], 15, 24900, null, false, true, false, 3),
  ('chicken-tikka', 'north-indian', 'Chicken Tikka', 'Smoky tandoor-roasted chicken with mint chutney.',
   'Boneless chicken marinated in hung curd, mustard oil and spices, skewered and charred in the tandoor. Served with onion rings and green chutney.',
   'north_indian', false, 2, '8 pieces', array['Chicken','Hung curd','Mustard oil','Garam masala','Lemon','Mint'],
   array['Milk','Mustard'], 25, 32900, null, false, false, false, 4),
  ('paneer-tikka', 'north-indian', 'Paneer Tikka', 'Char-kissed paneer, peppers and onion off the skewer.',
   'Thick paneer cubes in an ajwain-spiced yoghurt marinade, roasted with capsicum and onion.',
   'north_indian', true, 2, '8 pieces', array['Paneer','Hung curd','Capsicum','Onion','Ajwain','Mint'],
   array['Milk'], 20, 28900, null, false, false, false, 5),
  ('garlic-naan', 'north-indian', 'Garlic Naan', 'Tandoor naan brushed with garlic butter and coriander.',
   'Leavened flatbread slapped onto the tandoor wall, then brushed with garlic butter.',
   'north_indian', true, 0, '1 piece', array['Refined flour','Garlic','Butter','Coriander','Yoghurt'],
   array['Gluten','Milk'], 8, 7900, null, false, false, false, 6),
  ('tandoori-roti', 'north-indian', 'Tandoori Roti', 'Whole-wheat bread straight from the tandoor.',
   'Simple whole-wheat flatbread with a blistered, smoky crust.',
   'north_indian', true, 0, '1 piece', array['Whole wheat flour','Salt'],
   array['Gluten'], 6, 4900, null, false, false, false, 7),
  -- Street food
  ('chole-bhature', 'street-food', 'Chole Bhature', 'Spiced chickpeas with two puffed bhature.',
   'Dark, tangy Pindi chole cooked with tea leaves and amchur, served with two fluffy bhature, pickled onion and green chilli.',
   'north_indian', true, 2, '2 bhature + chole', array['Chickpeas','Refined flour','Onion','Tomato','Amchur','Ginger'],
   array['Gluten','Milk'], 18, 21900, null, true, true, false, 1),
  ('amritsari-kulcha', 'street-food', 'Amritsari Kulcha', 'Crisp, flaky kulcha stuffed with spiced potato.',
   'Layered kulcha stuffed with potato, onion and pomegranate seed, baked crisp and finished with butter. Served with chole and tamarind chutney.',
   'north_indian', true, 2, '2 kulchas + chole', array['Refined flour','Potato','Onion','Anardana','Butter','Chickpeas'],
   array['Gluten','Milk'], 20, 22900, null, false, false, false, 2),
  ('pav-bhaji', 'street-food', 'Pav Bhaji', 'Buttery mashed vegetable bhaji with toasted pav.',
   'Vegetables mashed on the tawa with pav bhaji masala and a generous amount of butter, served with toasted pav, onion and lemon.',
   'pan_indian', true, 2, '2 pav + bhaji', array['Potato','Cauliflower','Peas','Tomato','Butter','Pav'],
   array['Gluten','Milk'], 15, 19900, null, false, false, true, 3),
  -- South Indian
  ('masala-dosa', 'south-indian', 'Masala Dosa', 'Golden, crisp dosa wrapped around spiced potato.',
   'A thin fermented rice-and-lentil crepe roasted till lace-crisp, filled with potato tempered with mustard seeds and curry leaves. Served with coconut chutney and sambar.',
   'south_indian', true, 1, '1 dosa + sambar + chutney', array['Rice','Urad dal','Potato','Mustard seeds','Curry leaves','Coconut','Toor dal'],
   array['Mustard'], 15, 16900, null, true, true, false, 1),
  ('mysore-masala-dosa', 'south-indian', 'Mysore Masala Dosa', 'Dosa smeared with fiery red chutney and potato masala.',
   'Our masala dosa with a layer of garlicky red chilli chutney spread inside before folding.',
   'south_indian', true, 3, '1 dosa + sambar + chutney', array['Rice','Urad dal','Potato','Red chilli','Garlic','Coconut'],
   array['Mustard'], 15, 18900, null, false, false, false, 2),
  ('idli-sambar', 'south-indian', 'Idli Sambar', 'Three pillowy steamed idlis with sambar and chutney.',
   'Steamed rice-and-lentil cakes served with drumstick sambar and fresh coconut chutney.',
   'south_indian', true, 1, '3 idlis', array['Rice','Urad dal','Toor dal','Drumstick','Tamarind','Coconut'],
   array['Mustard'], 10, 11900, null, false, true, false, 3),
  ('medu-vada', 'south-indian', 'Medu Vada', 'Crisp lentil doughnuts with a fluffy centre.',
   'Urad dal batter with pepper, ginger and curry leaves, fried into rings. Served with sambar and chutney.',
   'south_indian', true, 1, '2 vadas', array['Urad dal','Black pepper','Ginger','Curry leaves','Coconut'],
   array['Mustard'], 12, 12900, null, false, false, false, 4),
  ('uttapam', 'south-indian', 'Onion Tomato Uttapam', 'Thick, soft rice pancake topped with onion and tomato.',
   'A thick dosa-batter pancake cooked with onion, tomato, green chilli and coriander pressed into the top.',
   'south_indian', true, 1, '1 uttapam', array['Rice','Urad dal','Onion','Tomato','Green chilli','Coriander'],
   array['Mustard'], 15, 15900, null, false, false, false, 5),
  ('podi-idli', 'south-indian', 'Ghee Podi Idli', 'Mini idlis tossed in ghee and gunpowder podi.',
   'Bite-size idlis tossed with ghee, roasted lentil-chilli podi and curry leaves.',
   'south_indian', true, 2, '14 mini idlis', array['Rice','Urad dal','Ghee','Chana dal','Red chilli','Sesame','Curry leaves'],
   array['Milk','Sesame'], 12, 13900, null, false, false, true, 6),
  ('chicken-chettinad', 'south-indian', 'Chicken Chettinad', 'Peppery Karaikudi-style chicken curry.',
   'Chicken cooked in a dark masala of roasted coconut, black pepper, star anise and kalpasi, finished with curry leaves.',
   'south_indian', false, 3, 'Serves 1–2 (400 g)', array['Chicken','Coconut','Black pepper','Fennel','Star anise','Curry leaves'],
   array[]::text[], 25, 32900, null, true, false, false, 7),
  -- Thalis
  ('north-indian-thali', 'thalis', 'North Indian Thali', 'Dal makhani, paneer, sabzi, rice, roti, raita and dessert.',
   'A full meal: dal makhani, paneer butter masala, seasonal sabzi, jeera rice, two tandoori rotis, raita, salad and gulab jamun.',
   'north_indian', true, 1, '1 person', array['Lentils','Paneer','Seasonal vegetables','Rice','Wheat','Yoghurt'],
   array['Gluten','Milk','Tree nuts'], 25, 39900, null, true, false, false, 1),
  ('south-indian-meals', 'thalis', 'South Indian Meals', 'Rice with sambar, rasam, poriyal, kootu, curd and payasam.',
   'A banana-leaf style meal: rice, sambar, rasam, two vegetable sides, appalam, curd, pickle and payasam.',
   'south_indian', true, 1, '1 person', array['Rice','Toor dal','Tamarind','Seasonal vegetables','Coconut','Curd'],
   array['Milk','Mustard'], 20, 34900, null, false, false, false, 2),
  -- Biryani & rice
  ('chicken-biryani', 'biryani', 'Chicken Dum Biryani', 'Long-grain basmati layered with masala chicken, sealed and slow-cooked.',
   'Marinated chicken and aged basmati layered with fried onions, mint, saffron milk and whole spices, sealed with dough and cooked on dum. Served with raita.',
   'pan_indian', false, 2, 'Serves 1–2', array['Basmati rice','Chicken','Fried onion','Saffron','Mint','Whole spices','Yoghurt'],
   array['Milk'], 30, 32900, 35900, true, true, false, 1),
  ('hyderabadi-biryani', 'biryani', 'Hyderabadi Mutton Biryani', 'Kachchi-style mutton biryani with saffron and mint.',
   'Raw-marinated mutton layered with par-cooked basmati and cooked together on slow dum, the way Hyderabad does it.',
   'pan_indian', false, 3, 'Serves 1–2', array['Basmati rice','Mutton','Fried onion','Saffron','Mint','Green chilli','Whole spices'],
   array['Milk'], 35, 42900, null, false, false, false, 2),
  ('paneer-biryani', 'biryani', 'Paneer Biryani', 'Fragrant dum biryani with spiced paneer and vegetables.',
   'Tandoori-spiced paneer layered with basmati, fried onions and mint, cooked on dum.',
   'pan_indian', true, 2, 'Serves 1–2', array['Basmati rice','Paneer','Fried onion','Mint','Saffron','Whole spices'],
   array['Milk'], 25, 28900, null, false, false, false, 3),
  ('jeera-rice', 'biryani', 'Jeera Rice', 'Basmati tempered with cumin and ghee.',
   'Steamed basmati tossed with ghee-fried cumin seeds and coriander.',
   'north_indian', true, 0, 'Serves 1', array['Basmati rice','Cumin','Ghee','Coriander'],
   array['Milk'], 10, 14900, null, false, false, false, 4),
  ('lemon-rice', 'biryani', 'Lemon Rice', 'Tangy turmeric rice with peanuts and curry leaves.',
   'Rice tossed with lemon juice, turmeric, mustard seeds, chana dal, peanuts and curry leaves.',
   'south_indian', true, 1, 'Serves 1', array['Rice','Lemon','Turmeric','Peanuts','Mustard seeds','Curry leaves'],
   array['Peanuts','Mustard'], 10, 13900, null, false, false, false, 5),
  -- Beverages
  ('mango-lassi', 'beverages', 'Mango Lassi', 'Thick Alphonso mango and yoghurt lassi.',
   'Alphonso mango pulp blended with chilled yoghurt and a pinch of cardamom.',
   'pan_indian', true, 0, '350 ml', array['Yoghurt','Alphonso mango','Sugar','Cardamom'],
   array['Milk'], 5, 12900, null, false, true, false, 1),
  ('masala-chaas', 'beverages', 'Masala Chaas', 'Cooling spiced buttermilk with roasted cumin.',
   'Whisked buttermilk with roasted cumin, ginger, green chilli, mint and black salt.',
   'pan_indian', true, 1, '300 ml', array['Buttermilk','Roasted cumin','Ginger','Mint','Black salt'],
   array['Milk'], 5, 7900, null, false, false, false, 2),
  ('filter-coffee', 'beverages', 'South Indian Filter Coffee', 'Strong decoction with frothy hot milk.',
   'Coffee-chicory decoction brewed in a traditional filter and pulled with hot milk, served in a davara-tumbler.',
   'south_indian', true, 0, '180 ml', array['Coffee','Chicory','Milk','Sugar'],
   array['Milk'], 5, 8900, null, false, false, false, 3),
  -- Desserts
  ('gulab-jamun', 'desserts', 'Gulab Jamun', 'Warm khoya dumplings in rose-cardamom syrup.',
   'Khoya dumplings fried slowly till deep brown and soaked in a light syrup with rose water and cardamom.',
   'pan_indian', true, 0, '2 pieces', array['Khoya','Refined flour','Sugar','Cardamom','Rose water'],
   array['Milk','Gluten'], 5, 9900, null, false, true, false, 1),
  ('rasmalai', 'desserts', 'Rasmalai', 'Soft chenna discs in saffron-pistachio milk.',
   'Spongy chenna patties soaked in thickened milk with saffron, cardamom and pistachio.',
   'pan_indian', true, 0, '2 pieces', array['Milk','Chenna','Saffron','Pistachio','Cardamom','Sugar'],
   array['Milk','Tree nuts'], 5, 12900, null, false, false, false, 2),
  ('payasam', 'desserts', 'Semiya Payasam', 'Vermicelli simmered in milk with ghee-fried cashews.',
   'Roasted vermicelli cooked in milk with jaggery and cardamom, topped with ghee-fried cashews and raisins.',
   'south_indian', true, 0, '200 ml', array['Vermicelli','Milk','Jaggery','Cardamom','Cashew','Raisins','Ghee'],
   array['Milk','Gluten','Tree nuts'], 5, 10900, null, false, false, true, 3)
) as v(slug, category_slug, name, short_description, description, cuisine, is_veg, spice_level, serving_size,
       ingredients, allergens, prep_minutes, price_paise, compare_at_paise, is_featured, is_bestseller, is_new, sort_order)
join public.categories c on c.slug = v.category_slug;

-- ---------------------------------------------------------------------------
-- Modifiers
-- ---------------------------------------------------------------------------
insert into public.modifier_groups (name, kind, min_select, max_select, sort_order) values
  ('Spice preference', 'spice', 1, 1, 1),
  ('Portion', 'choice', 1, 1, 2),
  ('Make it richer', 'addon', 0, 3, 3),
  ('Add a bread', 'addon', 0, 3, 4),
  ('Dosa add-ons', 'addon', 0, 3, 5),
  ('Biryani sides', 'addon', 0, 3, 6),
  ('Sweetness', 'choice', 1, 1, 7);

insert into public.modifier_options (group_id, name, price_paise, sort_order)
select g.id, o.name, o.price, o.sort
from (values
  ('Spice preference', 'Mild', 0, 1), ('Spice preference', 'Medium', 0, 2), ('Spice preference', 'Hot', 0, 3),
  ('Portion', 'Regular', 0, 1), ('Portion', 'Large', 12000, 2),
  ('Make it richer', 'Extra butter', 3000, 1), ('Make it richer', 'Extra cream', 3000, 2), ('Make it richer', 'Extra paneer', 7000, 3),
  ('Add a bread', 'Butter naan', 6900, 1), ('Add a bread', 'Garlic naan', 7900, 2), ('Add a bread', 'Tandoori roti', 4900, 3),
  ('Dosa add-ons', 'Extra coconut chutney', 2000, 1), ('Dosa add-ons', 'Extra sambar', 3000, 2),
  ('Dosa add-ons', 'Cheese', 5000, 3), ('Dosa add-ons', 'Ghee roast', 4000, 4),
  ('Biryani sides', 'Burani raita', 4900, 1), ('Biryani sides', 'Mirchi ka salan', 5900, 2), ('Biryani sides', 'Boiled egg', 3000, 3),
  ('Sweetness', 'Regular', 0, 1), ('Sweetness', 'Less sugar', 0, 2), ('Sweetness', 'No sugar', 0, 3)
) as o(group_name, name, price, sort)
join public.modifier_groups g on g.name = o.group_name;

insert into public.product_modifier_groups (product_id, group_id, sort_order)
select p.id, g.id, g.sort_order
from (values
  ('butter-chicken', array['Spice preference','Make it richer','Add a bread']),
  ('paneer-butter-masala', array['Spice preference','Make it richer','Add a bread']),
  ('dal-makhani', array['Spice preference','Make it richer','Add a bread']),
  ('chicken-tikka', array['Spice preference']),
  ('paneer-tikka', array['Spice preference']),
  ('chicken-chettinad', array['Spice preference','Add a bread']),
  ('chole-bhature', array['Spice preference']),
  ('pav-bhaji', array['Spice preference','Make it richer']),
  ('masala-dosa', array['Dosa add-ons']),
  ('mysore-masala-dosa', array['Dosa add-ons']),
  ('uttapam', array['Dosa add-ons']),
  ('chicken-biryani', array['Spice preference','Portion','Biryani sides']),
  ('hyderabadi-biryani', array['Spice preference','Portion','Biryani sides']),
  ('paneer-biryani', array['Spice preference','Portion','Biryani sides']),
  ('mango-lassi', array['Sweetness']),
  ('filter-coffee', array['Sweetness'])
) as m(slug, groups)
join public.products p on p.slug = m.slug
join public.modifier_groups g on g.name = any (m.groups);

-- ---------------------------------------------------------------------------
-- Build-your-meal combo
-- ---------------------------------------------------------------------------
insert into public.meal_combos (slug, name, description, discount_type, discount_value, sort_order) values
  ('build-your-meal', 'Build your own meal', 'Pick one from each row. The full meal is 10% less than ordering each dish separately.', 'percent', 10, 1);

insert into public.meal_combo_items (combo_id, slot, product_id)
select c.id, s.slot, p.id
from public.meal_combos c
cross join (values
  ('main', 'butter-chicken'), ('main', 'paneer-butter-masala'), ('main', 'dal-makhani'), ('main', 'chicken-chettinad'),
  ('bread_rice', 'garlic-naan'), ('bread_rice', 'tandoori-roti'), ('bread_rice', 'jeera-rice'), ('bread_rice', 'lemon-rice'),
  ('side', 'medu-vada'), ('side', 'paneer-tikka'), ('side', 'chicken-tikka'),
  ('beverage', 'mango-lassi'), ('beverage', 'masala-chaas'), ('beverage', 'filter-coffee'),
  ('dessert', 'gulab-jamun'), ('dessert', 'rasmalai'), ('dessert', 'payasam')
) as s(slot, slug)
join public.products p on p.slug = s.slug
where c.slug = 'build-your-meal';

-- ---------------------------------------------------------------------------
-- Coupons (sample)
-- ---------------------------------------------------------------------------
insert into public.coupons (code, description, discount_type, discount_value, min_order_paise, max_discount_paise, usage_limit, per_customer_limit) values
  ('TADKA10', '10% off orders above ₹399, up to ₹100.', 'percent', 10, 39900, 10000, null, null),
  ('FREEDEL', 'Free delivery on orders above ₹299.', 'free_delivery', 0, 29900, null, null, null),
  ('FIRST75', '₹75 off your first order above ₹599.', 'fixed', 7500, 59900, null, 1000, 1);

-- ---------------------------------------------------------------------------
-- Delivery zones (sample Bengaluru PIN codes)
-- ---------------------------------------------------------------------------
insert into public.delivery_zones (pincode, area_name, delivery_fee_paise, eta_minutes) values
  ('560034', 'Koramangala', null, 35),
  ('560095', 'Koramangala 6th Block', null, 35),
  ('560102', 'HSR Layout', null, 40),
  ('560038', 'Indiranagar', 5900, 45),
  ('560071', 'Domlur', 5900, 45),
  ('560047', 'Viveknagar', null, 40);

-- ---------------------------------------------------------------------------
-- Settings
-- ---------------------------------------------------------------------------
insert into public.site_settings (key, value) values
  ('brand', '{"name": "Tadka Tales", "tagline": "Big flavours. Bigger cravings.", "logo_url": null, "favicon_url": null}'),
  ('contact', '{"phone": "+91 80 4000 0000", "whatsapp": "+91 90000 00000", "email": "hello@tadkatales.example", "address": "Sample address, 80 Feet Road, Koramangala, Bengaluru 560034", "map_url": ""}'),
  ('hours', '{"timezone": "Asia/Kolkata", "days": [
      {"day": 0, "open": "11:00", "close": "23:00", "closed": false},
      {"day": 1, "open": "11:00", "close": "23:00", "closed": false},
      {"day": 2, "open": "11:00", "close": "23:00", "closed": false},
      {"day": 3, "open": "11:00", "close": "23:00", "closed": false},
      {"day": 4, "open": "11:00", "close": "23:00", "closed": false},
      {"day": 5, "open": "11:00", "close": "23:30", "closed": false},
      {"day": 6, "open": "11:00", "close": "23:30", "closed": false}]}'),
  ('ordering', '{"delivery_fee_paise": 4900, "free_delivery_threshold_paise": 59900, "min_order_paise": 19900,
      "tax_percent": 5, "pickup_enabled": true, "cod_enabled": true, "online_enabled": true,
      "temporarily_closed": false, "closed_message": "", "base_eta_minutes": 40}'),
  ('seo', '{"title": "Tadka Tales — North & South Indian food delivery", "description": "Freshly prepared North and South Indian favourites, delivered hot. Butter chicken, masala dosa, dum biryani and more.", "og_image_url": null}'),
  ('social', '{"instagram": "", "facebook": "", "x": "", "youtube": ""}'),
  ('security', '{"require_admin_mfa": false}');

-- ---------------------------------------------------------------------------
-- CMS content (SAMPLE COPY — edit in /admin/content)
-- ---------------------------------------------------------------------------
insert into public.content_blocks (key, page, position, enabled, style, data) values
  ('home.hero', 'home', 1, true, 'chilli', '{
    "headline": ["Not just food.", "It''s a whole tadka."],
    "body": "Freshly prepared Indian favourites, packed with authentic flavours and delivered straight to your doorstep.",
    "primary_cta": {"label": "Explore menu", "href": "/menu"},
    "secondary_cta": {"label": "See our specials", "href": "#signature"},
    "dishes": ["butter-chicken", "masala-dosa", "chicken-biryani", "north-indian-thali"],
    "image_url": null,
    "animation": {"enabled": true, "effect": "float", "intensity": "medium"}
  }'),
  ('home.categories', 'home', 2, true, 'default', '{"title": "What are you craving?"}'),
  ('home.signature', 'home', 3, true, 'turmeric', '{"title": "The dishes people come back for", "body": "Picked by the kitchen, ordered on repeat."}'),
  ('home.ingredients', 'home', 4, true, 'leaf', '{
    "title": "Take a dosa apart",
    "body": "Scroll to see what goes into one masala dosa, layer by layer.",
    "dish": "masala-dosa",
    "labels": {"dosa": "Rice and urad batter, fermented overnight", "masala": "Potato masala with turmeric and onion", "mustard": "Mustard seeds, popped in hot oil", "curry": "Fresh curry leaves", "chutney": "Coconut chutney, ground fresh", "sambar": "Drumstick sambar"},
    "animation": {"enabled": true, "intensity": "medium"}
  }'),
  ('home.build_meal', 'home', 5, true, 'cream', '{"title": "Build your own meal", "body": "One main, one bread or rice, a side, a drink and something sweet.", "combo_slug": "build-your-meal"}'),
  ('home.offers', 'home', 6, true, 'chilli', '{"title": "This week at Tadka Tales", "items": [
      {"title": "10% off above ₹399", "body": "Up to ₹100 off. Use code TADKA10 at checkout.", "code": "TADKA10", "tone": "turmeric"},
      {"title": "Free delivery above ₹299", "body": "Use code FREEDEL. Delivery is always free above ₹599.", "code": "FREEDEL", "tone": "cream"},
      {"title": "₹75 off your first order", "body": "On orders above ₹599. Use code FIRST75.", "code": "FIRST75", "tone": "leaf"}]}'),
  ('home.story', 'home', 7, true, 'cream', '{"title": "Why a tadka?", "paragraphs": [
      "A tadka is the last thing that happens to a dal before it reaches you: hot ghee, a handful of spices, a sharp sizzle. It is small, fast and changes everything.",
      "Our kitchen cooks North and South Indian food side by side, so the menu runs from tandoor-charred tikka to dosa batter fermented overnight.",
      "This is sample copy. Replace it with the kitchen''s own story in the admin panel."],
    "image_url": null, "is_sample": true}'),
  ('home.how', 'home', 8, true, 'default', '{"title": "How ordering works", "steps": [
      {"title": "Choose your dish", "body": "Browse by craving, cuisine or spice level."},
      {"title": "Make it yours", "body": "Pick the spice, portion and extras."},
      {"title": "Place your order", "body": "Pay online or cash on delivery."},
      {"title": "Eat it hot", "body": "Cooked when you order and tracked to your door."}]}'),
  ('home.mascot', 'home', 9, true, 'default', '{"name": "Mirchi", "greeting": "Hungry? I can tell.", "animation": "wiggle"}'),
  ('about.main', 'about', 1, true, 'default', '{"title": "A kitchen with two maps", "paragraphs": [
      "Tadka Tales cooks the food of North and South India in one kitchen: tandoor and tawa, makhani and sambar.",
      "Everything is cooked to order. Batters ferment overnight, gravies simmer slowly, and breads go into the tandoor when you order them.",
      "This is sample copy. Replace it with the restaurant''s real story in the admin panel."], "is_sample": true}'),
  ('faq.main', 'faq', 1, true, 'default', '{"items": [
      {"q": "Where do you deliver?", "a": "Enter your PIN code at checkout to check. If we do not deliver to you yet, you can choose pickup."},
      {"q": "How long does delivery take?", "a": "Most orders arrive in 35–50 minutes. You will see an estimate at checkout and on your tracking page."},
      {"q": "Can I order without an account?", "a": "Yes. Guest orders get a private tracking link. Sign in if you want saved addresses and order history."},
      {"q": "How can I pay?", "a": "Pay online with UPI, cards, net banking or wallets, or choose cash on delivery where available."},
      {"q": "Can I cancel my order?", "a": "Call us before the kitchen starts preparing it. Once cooking has started we cannot cancel. See the cancellation policy for details."},
      {"q": "Do you list allergens?", "a": "Each dish lists its common allergens. Our kitchen handles nuts, dairy, gluten and sesame, so we cannot guarantee any dish is free from traces."}]}'),
  ('contact.main', 'contact', 1, true, 'default', '{"title": "Talk to the kitchen", "body": "Questions about an order, catering or allergens? Send us a message and we will reply within a day."}'),
  ('legal.privacy', 'legal', 1, true, 'default', '{"title": "Privacy policy", "updated": "2026-12-16", "sections": [
      {"heading": "What we collect", "body": "Your name, phone number, email, delivery address and order details, so we can cook and deliver your order."},
      {"heading": "Payments", "body": "Online payments are processed by our payment partner. We never see or store your card details."},
      {"heading": "How we use it", "body": "To fulfil orders, contact you about them, and keep records required by law. We do not sell your data."},
      {"heading": "Your choices", "body": "You can update your profile and addresses at any time, or ask us to delete your account."},
      {"heading": "Sample text", "body": "This policy is a template and must be reviewed by the business before launch."}]}'),
  ('legal.terms', 'legal', 2, true, 'default', '{"title": "Terms of service", "updated": "2026-12-16", "sections": [
      {"heading": "Orders", "body": "An order is accepted when the kitchen confirms it. Prices and availability may change without notice."},
      {"heading": "Delivery", "body": "Delivery times are estimates. We deliver only to serviceable PIN codes."},
      {"heading": "Sample text", "body": "These terms are a template and must be reviewed by the business before launch."}]}'),
  ('legal.refunds', 'legal', 3, true, 'default', '{"title": "Refund and cancellation policy", "updated": "2026-12-16", "sections": [
      {"heading": "Cancellations", "body": "You can cancel free of charge until the kitchen starts preparing your order."},
      {"heading": "Refunds", "body": "If we cancel your order or cannot deliver it, online payments are refunded to the original method within 5–7 working days."},
      {"heading": "Problems with your food", "body": "Contact us within 2 hours of delivery with your order number and we will make it right."},
      {"heading": "Sample text", "body": "This policy is a template and must be reviewed by the business before launch."}]}'),
  ('global.footer', 'global', 1, true, 'default', '{"blurb": "North and South Indian food, cooked to order.", "delivery_note": "Delivering across Koramangala, HSR Layout, Indiranagar and nearby."}');

select set_config('tadka.seeding', 'off', false);
