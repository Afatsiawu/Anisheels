INSERT INTO public.products (
  id,
  name,
  category,
  price,
  old_price,
  rating,
  reviews,
  badge,
  discount,
  image,
  hover_image,
  description,
  is_active
)
OVERRIDING SYSTEM VALUE
SELECT v.*
FROM (
  VALUES
    (
      1,
      'Seraphina Stiletto',
      'Classic Heels',
      480,
      620,
      5,
      214,
      'Best Seller',
      23,
      'https://images.pexels.com/photos/12687623/pexels-photo-12687623.jpeg?auto=compress&cs=tinysrgb&w=700',
      'https://images.pexels.com/photos/31450733/pexels-photo-31450733.jpeg?auto=compress&cs=tinysrgb&w=700',
      null,
      true
    ),
    (
      2,
      'Aurora Gold Sandal',
      'Luxury Collection',
      720,
      890,
      5,
      167,
      'Trending',
      19,
      'https://images.pexels.com/photos/26850888/pexels-photo-26850888.jpeg?auto=compress&cs=tinysrgb&w=700',
      'https://images.pexels.com/photos/27023941/pexels-photo-27023941.jpeg?auto=compress&cs=tinysrgb&w=700',
      null,
      true
    ),
    (
      3,
      'Celestia Pointed Pump',
      'Office Heels',
      360,
      null,
      4,
      98,
      'New',
      null,
      'https://images.pexels.com/photos/31450733/pexels-photo-31450733.jpeg?auto=compress&cs=tinysrgb&w=700',
      'https://images.pexels.com/photos/134064/pexels-photo-134064.jpeg?auto=compress&cs=tinysrgb&w=700',
      null,
      true
    ),
    (
      4,
      'Vienna Crystal Heel',
      'Wedding Heels',
      880,
      1050,
      5,
      142,
      'Limited',
      16,
      'https://images.pexels.com/photos/13229861/pexels-photo-13229861.jpeg?auto=compress&cs=tinysrgb&w=700',
      'https://images.pexels.com/photos/5713302/pexels-photo-5713302.jpeg?auto=compress&cs=tinysrgb&w=700',
      null,
      true
    ),
    (
      5,
      'Margaux Block Heel',
      'Party Heels',
      410,
      520,
      5,
      187,
      'Best Seller',
      21,
      'https://images.pexels.com/photos/35538850/pexels-photo-35538850.jpeg?auto=compress&cs=tinysrgb&w=700',
      'https://images.pexels.com/photos/12564240/pexels-photo-12564240.jpeg?auto=compress&cs=tinysrgb&w=700',
      null,
      true
    ),
    (
      6,
      'Elora Satin Mule',
      'Limited Edition',
      540,
      null,
      4,
      76,
      'New',
      null,
      'https://images.pexels.com/photos/27023941/pexels-photo-27023941.jpeg?auto=compress&cs=tinysrgb&w=700',
      'https://images.pexels.com/photos/27100516/pexels-photo-27100516.jpeg?auto=compress&cs=tinysrgb&w=700',
      null,
      true
    ),
    (
      7,
      'Capri Knot Heel',
      'Classic Heels',
      390,
      470,
      5,
      132,
      'Trending',
      17,
      'https://images.pexels.com/photos/134064/pexels-photo-134064.jpeg?auto=compress&cs=tinysrgb&w=700',
      'https://images.pexels.com/photos/19927197/pexels-photo-19927197.jpeg?auto=compress&cs=tinysrgb&w=700',
      null,
      true
    ),
    (
      8,
      'Lorraine Pearl Pump',
      'Luxury Collection',
      760,
      920,
      5,
      159,
      'Best Seller',
      17,
      'https://images.pexels.com/photos/5713302/pexels-photo-5713302.jpeg?auto=compress&cs=tinysrgb&w=700',
      'https://images.pexels.com/photos/32285300/pexels-photo-32285300.jpeg?auto=compress&cs=tinysrgb&w=700',
      null,
      true
    )
) AS v(
  id,
  name,
  category,
  price,
  old_price,
  rating,
  reviews,
  badge,
  discount,
  image,
  hover_image,
  description,
  is_active
)
WHERE NOT EXISTS (SELECT 1 FROM public.products)
ORDER BY v.id;

SELECT setval(
  pg_get_serial_sequence('public.products', 'id'),
  COALESCE((SELECT max(id) FROM public.products), 1),
  EXISTS (SELECT 1 FROM public.products)
);
