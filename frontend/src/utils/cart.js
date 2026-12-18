import { notifyCartChanged } from "./events";

export function addCartItem(product, price, hasVendorOffer = false) {
  const cart = JSON.parse(localStorage.getItem("cart") || "[]");
  const index = cart.findIndex(item => String(item._id) === String(product._id));
  const quantity = index < 0 ? 1 : (cart[index].quantity || 1) + 1;
  if (!hasVendorOffer && Number.isInteger(product.stock) && quantity > product.stock) return false;
  const line = { ...product, price, hasVendorOffer, quantity };
  if (index < 0) cart.push(line);
  else cart[index] = line;
  localStorage.setItem("cart", JSON.stringify(cart));
  notifyCartChanged();
  return true;
}
