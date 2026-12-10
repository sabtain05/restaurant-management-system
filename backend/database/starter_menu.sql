-- Optional starter menu for RMS. Safe to run more than once (does not duplicate names).
-- Review prices and update them for your restaurant before using this menu live.

INSERT INTO categories (name, description, is_active) VALUES
('Burgers', 'Freshly grilled burgers and sandwiches', TRUE),
('Pizza', 'Oven-baked pizzas', TRUE),
('Pasta', 'Italian-style pasta dishes', TRUE),
('Chicken', 'Grilled and crispy chicken favourites', TRUE),
('Sides', 'Snacks and side dishes', TRUE),
('Desserts', 'Sweet treats and desserts', TRUE),
('Drinks', 'Cold and hot beverages', TRUE)
ON CONFLICT (name) DO UPDATE SET is_active = TRUE;

WITH starter_items(category, name, description, price, image_url) AS (
  VALUES
  ('Burgers','Classic Beef Burger','Juicy beef patty, lettuce, tomato and house sauce.',850,'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=1000&q=90'),
  ('Burgers','Double Cheese Burger','Two grilled patties with melted cheddar.',1250,'https://images.unsplash.com/photo-1553979459-d2229ba7433a?auto=format&fit=crop&w=1000&q=90'),
  ('Burgers','Crispy Chicken Burger','Golden crispy chicken with creamy sauce.',790,'https://images.unsplash.com/photo-1606755962773-d324e0a13086?auto=format&fit=crop&w=1000&q=90'),
  ('Burgers','Mushroom Swiss Burger','Beef patty topped with mushrooms and Swiss cheese.',1150,'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=1000&q=90'),
  ('Pizza','Margherita Pizza','Tomato, mozzarella and fresh basil.',1350,'https://images.unsplash.com/photo-1571407970349-bc81e7e96d47?auto=format&fit=crop&w=1000&q=90'),
  ('Pizza','Pepperoni Pizza','Classic pepperoni with mozzarella cheese.',1650,'https://images.unsplash.com/photo-1628840042765-356cda07504e?auto=format&fit=crop&w=1000&q=90'),
  ('Pizza','BBQ Chicken Pizza','Smoky BBQ chicken, onion and cheese.',1750,'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=1000&q=90'),
  ('Pizza','Vegetable Supreme Pizza','Bell peppers, olives, mushrooms and corn.',1550,'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=1000&q=90'),
  ('Pasta','Creamy Alfredo Pasta','Penne pasta in a rich creamy sauce.',1150,'https://images.unsplash.com/photo-1645112411341-6c4fd023714a?auto=format&fit=crop&w=1000&q=90'),
  ('Pasta','Chicken Fettuccine','Fettuccine with grilled chicken and parmesan.',1390,'https://images.unsplash.com/photo-1555949258-eb67b1ef0ceb?auto=format&fit=crop&w=1000&q=90'),
  ('Pasta','Spaghetti Bolognese','Spaghetti with slow-cooked tomato meat sauce.',1290,'https://images.unsplash.com/photo-1551892374-ecf8754cf8b0?auto=format&fit=crop&w=1000&q=90'),
  ('Pasta','Arrabbiata Pasta','Penne in a spicy tomato and garlic sauce.',990,'https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=1000&q=90'),
  ('Chicken','Grilled Chicken Platter','Herb-marinated grilled chicken with vegetables.',1650,'https://images.unsplash.com/photo-1532550907401-a500c9a57435?auto=format&fit=crop&w=1000&q=90'),
  ('Chicken','Crispy Chicken Wings','Crispy wings tossed in a signature glaze.',1050,'https://images.unsplash.com/photo-1527477396000-e27163b481c2?auto=format&fit=crop&w=1000&q=90'),
  ('Chicken','Chicken Tikka','Traditional spiced chicken tikka.',950,'https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?auto=format&fit=crop&w=1000&q=90'),
  ('Chicken','Chicken Strips','Crunchy chicken strips with dipping sauce.',890,'https://images.unsplash.com/photo-1562967914-608f82629710?auto=format&fit=crop&w=1000&q=90'),
  ('Sides','Loaded Fries','Crispy fries with cheese and house sauce.',650,'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=1000&q=90'),
  ('Sides','Garlic Bread','Toasted bread with garlic butter and herbs.',420,'https://images.unsplash.com/photo-1619531040576-f9416740661c?auto=format&fit=crop&w=1000&q=90'),
  ('Sides','Fresh Garden Salad','Seasonal greens with house dressing.',550,'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=1000&q=90'),
  ('Desserts','Chocolate Brownie','Warm chocolate brownie with a soft centre.',520,'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=1000&q=90'),
  ('Desserts','New York Cheesecake','Creamy cheesecake with a biscuit base.',690,'https://images.unsplash.com/photo-1533134242443-d4fd215305ad?auto=format&fit=crop&w=1000&q=90'),
  ('Desserts','Chocolate Lava Cake','Warm chocolate cake with a molten centre.',650,'https://images.unsplash.com/photo-1563729784474-d77dbb933a9e?auto=format&fit=crop&w=1000&q=90'),
  ('Drinks','Fresh Lemon Mint','Fresh lemon, mint and chilled soda.',350,'https://images.unsplash.com/photo-1544145945-f90425340c7e?auto=format&fit=crop&w=1000&q=90'),
  ('Drinks','Strawberry Milkshake','Creamy strawberry milkshake.',490,'https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=1000&q=90')
)
INSERT INTO menu_items (category_id, name, description, price, is_available, image_url)
SELECT c.id, s.name, s.description, s.price, TRUE, s.image_url
FROM starter_items s
JOIN categories c ON c.name = s.category
WHERE NOT EXISTS (SELECT 1 FROM menu_items m WHERE LOWER(m.name) = LOWER(s.name));
