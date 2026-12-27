import dotenv from "dotenv";
import mongoose from "mongoose";

dotenv.config({ path: ".env" });

const CATEGORY_IDS = [
    "6b2b9a0077c2aed81b9dc128", // Cargo Pants
    "6b2b89769d8d21e98133cafd", // Denim Jeans
    "6b2f7fd1714cff67aabf2435", // Hoodies
    "6b2f7f9a714cff67aabf2433", // Jeans
    "6b2f8b89ae3ddb98dc2cff62", // Joggers
    "6b2ba7d3adee78ee40d6bdc0", // Premium Jackets
    "6b2a7257a059ca7824e4cf9a", // Shirts
    "6b2ff265f75129d8be41ac2b", // T-shirts Category
];

const migrateCategoryHierarchy = async (): Promise<void> => {
    try {
        const mongoUri = process.env.MONGODB_URI;

        if (!mongoUri) {
            throw new Error("MONGODB_URI is missing from .env");
        }

        console.log("Connecting to MongoDB...");

        await mongoose.connect(mongoUri);

        console.log("Connected successfully.");

        const collection =
            mongoose.connection.collection("categories");

        const objectIds = CATEGORY_IDS.map(
            (id) => new mongoose.Types.ObjectId(id)
        );

        // Verify that all eight categories exist.
        const existingCategories = await collection
            .find({
                _id: { $in: objectIds },
            })
            .project({
                name: 1,
                rootCategory: 1,
                parentCategory: 1,
            })
            .toArray();

        console.log("\nCategories found:");

        existingCategories.forEach((category) => {
            console.log(`- ${category.name}`);
        });

        if (existingCategories.length !== CATEGORY_IDS.length) {
            throw new Error(
                `Expected ${CATEGORY_IDS.length} categories, but found ${existingCategories.length}. Migration cancelled.`
            );
        }

        console.log("\nUpdating category hierarchy...");

        const result = await collection.updateMany(
            {
                _id: { $in: objectIds },
            },
            {
                $set: {
                    rootCategory: "Clothing",
                    parentCategory: null,
                },
            }
        );

        console.log("\nMigration result:");
        console.log("Matched:", result.matchedCount);
        console.log("Modified:", result.modifiedCount);

        // Verify the updated documents.
        const verifiedCount = await collection.countDocuments({
            _id: { $in: objectIds },
            rootCategory: "Clothing",
            parentCategory: null,
        });

        console.log("\nVerification:");

        if (verifiedCount === CATEGORY_IDS.length) {
            console.log("SUCCESS: All eight categories migrated.");
        } else {
            throw new Error(
                `Verification failed. Only ${verifiedCount} categories were updated correctly.`
            );
        }
    } catch (error) {
        console.error("\nMigration failed:", error);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
        console.log("\nMongoDB connection closed.");
    }
};

migrateCategoryHierarchy();