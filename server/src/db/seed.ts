import { count } from "drizzle-orm";
import type { DB } from "./index.js";
import { stores, products } from "./schema.js";

export async function seedDatabase(db: DB): Promise<void> {
  const [{ total }] = await db.select({ total: count() }).from(stores);
  if (total > 0) return;

  console.log('Seeding database…')

  const insertedStores = await db
    .insert(stores)
    .values([
      { name: "Downtown Electronics", address: "123 Main St, New York, NY 10001" },
      { name: "Green Grocery Market", address: "456 Oak Ave, San Francisco, CA 94102" },
      { name: "Sports & Outdoors Plus", address: "789 Pine Rd, Austin, TX 78701" },
    ])
    .returning();

  const [electronics, grocery, sports] = insertedStores;

  await db
    .insert(products)
    .values([
      // Downtown Electronics
      { storeId: electronics.id, name: 'Wireless Keyboard', category: 'Electronics', price: 49.99, quantity: 150 },
      { storeId: electronics.id, name: 'USB-C Hub', category: 'Electronics', price: 29.99, quantity: 85 },
      { storeId: electronics.id, name: '27" Monitor Stand', category: 'Electronics', price: 79.99, quantity: 30 },
      { storeId: electronics.id, name: 'Laptop Sleeve 15"', category: 'Electronics', price: 24.99, quantity: 200 },
      { storeId: electronics.id, name: 'HD Webcam', category: 'Electronics', price: 59.99, quantity: 8 },

      // Green Grocery Market
      { storeId: grocery.id, name: 'Organic Bananas', category: 'Food', price: 2.99, quantity: 500 },
      { storeId: grocery.id, name: 'Almond Milk', category: 'Food', price: 4.49, quantity: 120 },
      { storeId: grocery.id, name: 'Sourdough Bread', category: 'Food', price: 6.99, quantity: 45 },
      { storeId: grocery.id, name: 'Greek Yogurt Pack', category: 'Food', price: 3.99, quantity: 200 },
      { storeId: grocery.id, name: 'Extra Virgin Olive Oil', category: 'Food', price: 12.99, quantity: 3 },
      { storeId: grocery.id, name: 'Vitamin D Supplements', category: 'Health', price: 15.99, quantity: 75 },

      // Sports & Outdoors Plus
      { storeId: sports.id, name: 'Running Shoes', category: 'Sports', price: 89.99, quantity: 60 },
      { storeId: sports.id, name: 'Yoga Mat', category: 'Sports', price: 29.99, quantity: 100 },
      { storeId: sports.id, name: 'Water Bottle 32oz', category: 'Sports', price: 14.99, quantity: 250 },
      { storeId: sports.id, name: 'Hiking Backpack', category: 'Sports', price: 119.99, quantity: 5 },
      { storeId: sports.id, name: 'Fitness Tracker', category: 'Electronics', price: 49.99, quantity: 40 },
    ])
    .returning()

  console.log('Database seeded with 3 stores and 16 products')
}
