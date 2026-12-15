import app from "../src/app.js";
import { connectToDB } from "../src/config/prisma.js";

// Initialize DB connection (warm up)
connectToDB();

export default app;
