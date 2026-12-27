import dotenv from "dotenv";
import mongoose from "mongoose";

dotenv.config({ path: ".env" });

const resetStoreData = async (): Promise<void> => {
    try {
        if (process.argv[2] !== "RESET_HIPSTER_STORE") {
            throw new Error(
                "Reset blocked. Run with RESET_HIPSTER_STORE confirmation."
            );
        }

        const mongoUri = process.env.MONGODB_URI;

        if (!mongoUri) {
            throw new Error("MONGODB_URI is missing from .env");
        }

        await mongoose.connect(mongoUri);

        console.log("\nConnected to MongoDB.");

        const db = mongoose.connection.db;

        if (!db) {
            throw new Error("Database connection unavailable.");
        }

        const collectionNames = (
            await db.listCollections().toArray()
        ).map((collection) => collection.name);

        const requiredCollections = [
            "categories",
            "products",
            "orders",
            "users",
        ];

        for (const name of requiredCollections) {
            if (!collectionNames.includes(name)) {
                throw new Error(
                    `Required collection "${name}" was not found. Nothing deleted.`
                );
            }
        }

        const categories = db.collection("categories");
        const products = db.collection("products");
        const orders = db.collection("orders");
        const users = db.collection("users");

        const categoryCount = await categories.countDocuments();
        const productCount = await products.countDocuments();
        const orderCount = await orders.countDocuments();
        const userCount = await users.countDocuments();

        console.log("\n========== BEFORE RESET ==========");
        console.log("Categories:", categoryCount);
        console.log("Products:", productCount);
        console.log("Orders:", orderCount);
        console.log("Users:", userCount);

        // Prevent execution if the inspected data has changed.
        if (categoryCount !== 21 || productCount !== 9) {
            throw new Error(
                "Category or product counts have changed since inspection. Reset cancelled."
            );
        }

        console.log("\nStarting permanent store data reset...\n");

        const deletedOrders = await orders.deleteMany({});
        console.log("Deleted orders:", deletedOrders.deletedCount);

        const deletedProducts = await products.deleteMany({});
        console.log("Deleted products:", deletedProducts.deletedCount);

        const deletedCategories = await categories.deleteMany({});
        console.log("Deleted categories:", deletedCategories.deletedCount);

        const remainingUsers = await users.countDocuments();

        console.log("\n========== AFTER RESET ==========");
        console.log("Remaining categories:", await categories.countDocuments());
        console.log("Remaining products:", await products.countDocuments());
        console.log("Remaining orders:", await orders.countDocuments());
        console.log("Remaining users:", remainingUsers);

        console.log("\nStore data reset completed successfully.");
        console.log("User accounts and admin accounts were preserved.");

    } catch (error) {
        console.error("\nRESET FAILED:", error);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
};

resetStoreData();