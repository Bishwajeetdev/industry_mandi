import mongoose from "mongoose";
import Order from "../models/Order.js";
import Product from "../models/Product.js";

// Historical orders and vendor offers never debited platform inventory.
export function cancelWithInventory(filter, changes = {}) {
  return mongoose.connection.transaction(async session => {
    const order = await Order.findOne(filter).session(session);
    if (!order || order.status === "Cancelled") return order;
    if (order.inventoryDebited) {
      for (const item of order.items) {
        await Product.updateOne({ _id: item.product }, { $inc: { stock: item.quantity } }, { session });
      }
      order.inventoryDebited = false;
    }
    order.set({ ...changes, status: "Cancelled" });
    return order.save({ session });
  });
}
