USE ecommerce_db;

-- 1. Insert Categories (skips any that already exist)
INSERT IGNORE INTO categories (name, slug) VALUES
('Electronics', 'electronics'),
('Workspace & Desk', 'workspace-desk'),
('Audio & Wearables', 'audio-wearables'),
('Everyday Carry', 'everyday-carry');

-- 2. Insert 8 Sample Products linked dynamically by category slug
INSERT IGNORE INTO products (category_id, name, slug, description, price, stock_quantity, image_url, is_active) VALUES
(
  (SELECT id FROM categories WHERE slug = 'electronics'),
  'Keychron Pro Wireless Mechanical Keyboard',
  'keychron-pro-wireless-keyboard',
  'Hot-swappable RGB tactile switches, aluminum frame, and multi-device Bluetooth 5.1 connectivity.',
  89.99,
  18,
  'https://picsum.photos/seed/mechkeyboard/600/450',
  TRUE
),
(
  (SELECT id FROM categories WHERE slug = 'electronics'),
  'UltraLight Ergonomic Wireless Mouse',
  'ultralight-ergonomic-mouse',
  '26,000 DPI optical sensor, USB-C fast charging, and sculpted palm grip for all-day coding.',
  49.50,
  25,
  'https://picsum.photos/seed/gamingmouse/600/450',
  TRUE
),
(
  (SELECT id FROM categories WHERE slug = 'workspace-desk'),
  'Walnut & Aluminum Dual Monitor Riser',
  'walnut-dual-monitor-riser',
  'Elevates displays to eye level while creating hidden storage underneath for notebooks and hubs.',
  64.00,
  12,
  'https://picsum.photos/seed/deskriser/600/450',
  TRUE
),
(
  (SELECT id FROM categories WHERE slug = 'workspace-desk'),
  'Asymmetric LED Screen Light Bar',
  'asymmetric-led-light-bar',
  'Zero-glare desk illumination with stepless warm-to-cool color temperature dial.',
  39.99,
  4,
  'https://picsum.photos/seed/desklight/600/450',
  TRUE
),
(
  (SELECT id FROM categories WHERE slug = 'audio-wearables'),
  'Studio ANC Over-Ear Headphones',
  'studio-anc-headphones',
  'Hybrid active noise cancellation, 40-hour battery life, and memory-foam ear cushions.',
  129.00,
  15,
  'https://picsum.photos/seed/headphones/600/450',
  TRUE
),
(
  (SELECT id FROM categories WHERE slug = 'audio-wearables'),
  'PulseFit AMOLED Smart Watch',
  'pulsefit-amoled-smartwatch',
  'Always-on vibrant AMOLED display, GPS route tracking, heart-rate monitor, and 10-day battery.',
  119.99,
  9,
  'https://picsum.photos/seed/smartwatch/600/450',
  TRUE
),
(
  (SELECT id FROM categories WHERE slug = 'everyday-carry'),
  'Weatherproof Commuter Tech Backpack',
  'weatherproof-commuter-backpack',
  '16-inch padded laptop vault, waterproof YKK zippers, and magnetic quick-access top pocket.',
  74.99,
  20,
  'https://picsum.photos/seed/techbackpack/600/450',
  TRUE
),
(
  (SELECT id FROM categories WHERE slug = 'everyday-carry'),
  '100W GaN 4-Port Fast Charger',
  '100w-gan-fast-charger',
  'Pocket-sized Gallium Nitride power adapter with 3 USB-C PD ports and 1 USB-A port.',
  44.00,
  3,
  'https://picsum.photos/seed/gancharger/600/450',
  TRUE
);