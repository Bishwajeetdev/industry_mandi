import mongoose from "mongoose";
import Product from "../models/Product.js";
import VendorOffer from "../models/VendorOffer.js";
import User from "../models/User.js";
import Order from "../models/Order.js";
import Notification from "../models/Notification.js";

const orderNumber = () =>
  `ORD-${Date.now().toString(36).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;

class CheckoutError extends Error {}

export async function create(req, res) {
  const requested = Array.isArray(req.body.items) ? req.body.items : [];
  if (!requested.length)
    return res.status(422).json({ success: false, message: "Your cart is empty" });

  const savedAddress = req.user.profile?.addresses?.find(
    (address) => String(address._id) === String(req.body.addressId),
  );
  if (!savedAddress)
    return res.status(422).json({ success: false, message: "Select a saved delivery address before placing your order" });
  const shippingAddress = {
    label: savedAddress.label,
    line1: savedAddress.line1,
    line2: savedAddress.line2,
    city: savedAddress.city,
    state: savedAddress.state,
    postalCode: savedAddress.postalCode,
    country: savedAddress.country,
  };

  if (requested.some(item => !item || !Number.isSafeInteger(item.quantity) || item.quantity < 1)) {
    return res.status(422).json({ success: false, message: "Enter a positive whole quantity for every item." });
  }

  try {
    const orders = await mongoose.connection.transaction(async session => {
      const grouped = new Map();
      const admins = await User.find({ role: "admin", status: "approved" }).select("_id").session(session);
      const vendors = await User.distinct("_id", { role: "vendor", status: "approved" }).session(session);
      for (const item of requested) {
        const key = String(item.product || item._id || item.slug || item.sku || "").trim();
        const lookup = mongoose.isObjectIdOrHexString(key)
          ? { _id: key }
          : { $or: [{ slug: key }, { sku: key }] };
        const product = key && await Product.findOne({
          ...lookup, status: { $in: ["approved", "published"] },
        }).session(session);
        if (!product) throw new CheckoutError("A product is no longer listed. Please update your cart.");

        // Vendor offers track availability separately from platform inventory.
        const offer = await VendorOffer.findOne({
          product: product._id, vendor: { $in: vendors }, status: "approved", stock: { $ne: "out_of_stock" },
        }).sort("price").session(session);
        const price = offer?.price ?? product.price;
        if (!(price > 0)) throw new CheckoutError("Price unavailable for " + product.name);
        if (item.expectedPrice != null && item.expectedPrice !== price) {
          throw new CheckoutError("Price changed for " + product.name + ". Remove it and add it again.");
        }
        if (!offer) {
          const result = await Product.updateOne(
            { _id: product._id, stock: { $gte: item.quantity } },
            { $inc: { stock: -item.quantity } },
            { session },
          );
          if (!result.modifiedCount) {
            throw new CheckoutError(product.name + ": only " + (product.stock || 0) + " available. Update your cart.");
          }
        }
        const vendor = offer ? String(offer.vendor) : "platform";
        if (!grouped.has(vendor)) grouped.set(vendor, []);
        grouped.get(vendor).push({ name: product.name, product: product._id, quantity: item.quantity, price });
      }

      const created = [];
      for (const [key, items] of grouped) {
        const vendor = key === "platform" ? undefined : key;
        const number = orderNumber();
        const order = await new Order({
          orderNumber: number, buyer: req.user._id, vendor, items, shippingAddress,
          inventoryDebited: !vendor,
          total: items.reduce((sum, line) => sum + line.price * line.quantity, 0),
          invoiceNumber: "INV-" + number,
        }).save({ session });
        created.push(order);
        const recipients = admins.map(admin => admin._id);
        if (vendor) recipients.push(vendor);
        if (recipients.length) {
          await Notification.insertMany(recipients.map(user => ({
            user, type: "Order_created", entityId: order._id,
            message: "New order " + number + " requires processing.",
          })), { session });
        }
      }
      return created;
    });
    res.status(201).json({ success: true, message: "Order placed successfully", data: { orders } });
  } catch (error) {
    if (!(error instanceof CheckoutError)) throw error;
    res.status(409).json({ success: false, message: error.message });
  }
}
