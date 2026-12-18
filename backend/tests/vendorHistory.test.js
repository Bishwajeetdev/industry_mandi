import test from "node:test";
import assert from "node:assert/strict";
import Order from "../models/Order.js";
import { get, cancelOrder, updateOrder } from "../controllers/accountController.js";

test("vendor archive applies to listing, cancellation and updates without filtering buyer history", async t => {
  const filters = [];
  t.mock.method(Order, "find", filter => {
    filters.push(filter);
    return { populate() { return this; } };
  });
  t.mock.method(Order, "findOne", async filter => {
    filters.push(filter);
    return null;
  });
  const vendor = { user: { _id: "v", role: "vendor" }, params: { id: "order" } };
  const res = { json() {}, status(code) { assert.equal(code, 404); return this; } };
  await get(vendor, res);
  await cancelOrder(vendor, res);
  await updateOrder(vendor, res);
  await get({ user: { _id: "b", role: "buyer" } }, res);
  assert.deepEqual(filters, [
    { vendor: "v", vendorArchivedAt: null },
    { _id: "order", vendor: "v", vendorArchivedAt: null },
    { _id: "order", vendor: "v", vendorArchivedAt: null },
    { buyer: "b" },
  ]);
});
