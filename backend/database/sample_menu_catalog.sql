-- Optional RMS sample menu catalogue (safe to run more than once).
-- Adds categories and example dishes without changing existing orders or menu records.
INSERT INTO categories (name, description) VALUES
('Burgers & Wraps', 'Freshly assembled burgers, sandwiches and wraps'),
('Pizza & Pasta', 'Oven-baked pizzas and comforting pasta'),
('Pakistani Favourites', 'Classic local favourites and rice dishes'),
('Starters', 'Snacks, sides and small plates'),
('Desserts', 'Sweet treats and desserts'),
('Drinks', 'Cold drinks, shakes and refreshments')
ON CONFLICT (name) DO NOTHING;

INSERT INTO menu_items (category_id, name, description, price, is_available, image_url)
SELECT c.id, v.name, v.description, v.price, TRUE, v.image_url
FROM (VALUES
('Burgers & Wraps','Classic Beef Burger','Juicy grilled beef patty, lettuce, tomato and house sauce',850,'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=900&q=85'),
('Burgers & Wraps','Crispy Chicken Burger','Crunchy chicken fillet with creamy signature dressing',790,'https://images.unsplash.com/photo-1606755962773-d324e0a13086?auto=format&fit=crop&w=900&q=85'),
('Burgers & Wraps','Grilled Chicken Wrap','Tender grilled chicken, fresh vegetables and garlic sauce',690,'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=900&q=85'),
('Pizza & Pasta','Margherita Pizza','Classic mozzarella, tomato and fresh basil',1100,'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=900&q=85'),
('Pizza & Pasta','Pepperoni Pizza','Oven-baked pizza topped with pepperoni and mozzarella',1450,'https://images.unsplash.com/photo-1628840042765-356cda07504e?auto=format&fit=crop&w=900&q=85'),
('Pizza & Pasta','Creamy Alfredo Pasta','Penne pasta in a rich creamy parmesan sauce',980,'https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=900&q=85'),
('Pakistani Favourites','Chicken Biryani','Aromatic basmati rice with spiced chicken',520,'https://images.unsplash.com/photo-1563379091339-03246963d96c?auto=format&fit=crop&w=900&q=85'),
('Pakistani Favourites','Chicken Karahi','Traditional tomato-based chicken karahi with fresh herbs',1350,'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=900&q=85'),
('Pakistani Favourites','Chicken Tikka','Smoky grilled chicken with house spices',780,'https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?auto=format&fit=crop&w=900&q=85'),
('Pakistani Favourites','Beef Seekh Kebab','Char-grilled beef kebabs with mint chutney',850,'https://images.unsplash.com/photo-1529042410759-befb1204b468?auto=format&fit=crop&w=900&q=85'),
('Starters','Loaded French Fries','Golden fries topped with cheese and house seasoning',480,'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=900&q=85'),
('Starters','Crispy Chicken Wings','Crispy wings tossed in a tangy signature glaze',720,'https://images.unsplash.com/photo-1527477396000-e27163b481c2?auto=format&fit=crop&w=900&q=85'),
('Starters','Fresh Garden Salad','Seasonal greens, cucumber, tomato and house dressing',450,'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=900&q=85'),
('Starters','Chicken Cheese Rolls','Crispy rolls filled with chicken and melted cheese',520,'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=900&q=85'),
('Desserts','Chocolate Fudge Cake','Rich chocolate cake with a smooth fudge centre',550,'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=900&q=85'),
('Desserts','Classic Cheesecake','Creamy baked cheesecake with a buttery biscuit base',620,'https://images.unsplash.com/photo-1533134242443-d4fd215305ad?auto=format&fit=crop&w=900&q=85'),
('Drinks','Mango Smoothie','Chilled mango blended until smooth and creamy',390,'https://images.unsplash.com/photo-1505252585461-04db1eb84625?auto=format&fit=crop&w=900&q=85'),
('Drinks','Fresh Lemon Mint','Refreshing lemon and mint cooler',280,'https://images.unsplash.com/photo-1513558161293-cdaf765edfd4?auto=format&fit=crop&w=900&q=85')
) AS v(category_name,name,description,price,image_url)
JOIN categories c ON c.name = v.category_name
WHERE NOT EXISTS (SELECT 1 FROM menu_items m WHERE lower(m.name) = lower(v.name));
