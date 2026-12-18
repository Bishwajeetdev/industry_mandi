import test from "node:test";
import assert from "node:assert/strict";
import User from "../models/User.js";
import { addAddress } from "../controllers/buyerController.js";
import { create } from "../controllers/orderController.js";

function response() {
  return {
    status(code) { this.code = code; return this; },
    json(body) { this.body = body; },
  };
}

test("a new checkout address is immediately selectable by its saved ID", async () => {
  const user = new User({ profile: { company: "Example" } });
  user.save = async () => user;
  const res = response();
  await addAddress({ user, body: { line1: "Unit 1", city: "Pune", state: "MH", postalCode: "411001" } }, res);
  assert.equal(res.code, 201);
  assert.ok(res.body.data[0]._id);
  assert.equal(String(res.body.data[0]._id), String(user.profile.addresses[0]._id));
  assert.equal(user.profile.company, "Example");
});

test("checkout rejects invalid quantities before reserving inventory", async () => {
  for (const quantity of [0, -1, 1.5, null, "2", Number.MAX_SAFE_INTEGER + 1]) {
    const res = response();
    await create({
      user: { profile: { addresses: [{ _id: "address" }] } },
      body: { addressId: "address", items: [{ product: "abc", quantity }] },
    }, res);
    assert.equal(res.code, 422);
    assert.match(res.body.message, /quantity/);
  }
});
