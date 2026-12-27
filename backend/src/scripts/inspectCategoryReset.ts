import dotenv from "dotenv";
import mongoose from "mongoose";

dotenv.config({ path: ".env" });

const inspectCategoryReset = async (): Promise<void> => {
    try {
        const mongoUri = process.env.MONGODB_URI;

        if (!mongoUri) {
            throw new Error("MONGODB_URI is missing from .env");
        }

        await mongoose.connect(mongoUri);

        console.log("Connected to MongoDB.\n");

        const categoriesCollection =
            mongoose.connection.collection("categories");

        const productsCollection =
            mongoose.connection.collection("products");

        const categories = await categoriesCollection
            .find({})
            .sort({ name: 1 })
            .toArray();

        const productCounts = await productsCollection
            .aggregate([
                {
                    $group: {
                        _id: "$category",
                        productCount: { $sum: 1 },
                    },
                },
            ])
            .toArray();

        const countMap = new Map(
            productCounts.map((item) => [
                item._id?.toString(),
                item.productCount,
            ])
        );

        console.log("========== CATEGORY RESET INSPECTION ==========\n");

        for (const category of categories) {
            const parentId =
                category.parentCategory?._id ??
                category.parentCategory ??
                null;

            console.log("----------------------------------------");
            console.log("Name:", category.name);
            console.log("ID:", category._id.toString());
            console.log("Root:", category.rootCategory ?? "NOT SET");
            console.log("Parent:", parentId?.toString() ?? "NULL");
            console.log("Active:", category.isActive);
            console.log(
                "Referenced by products:",
                countMap.get(category._id.toString()) ?? 0
            );
        }

        console.log("\n========== SUMMARY ==========");
        console.log("Total categories:", categories.length);

        const totalProducts =
            await productsCollection.countDocuments();

        console.log("Total products:", totalProducts);

        console.log("\nInspection completed. No data was modified.");
    } catch (error) {
        console.error("Inspection failed:", error);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
};

inspectCategoryReset();