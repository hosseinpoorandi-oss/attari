import type { Scope } from '../../../shared/types';

/**
 * Every Basalam URL lives here.
 * [seen]  = found in public material while this project was written.
 * [check] = NOT confirmed. Verify against https://developers.basalam.com before relying on it.
 */
export const API_BASE = 'https://openapi.basalam.com';
export const TOKEN_URL = 'https://auth.basalam.com/oauth/token'; // [seen] official authorization page

export const EP = {
  me: '/v1/users/me', // [check]
  vendorProducts: (vendorId: string) => `/v1/vendors/${vendorId}/products`, // [check]
  product: (id: string) => `/v1/products/${id}`, // [seen]
  vendorParcels: '/v1/vendor-parcels', // [seen]
  confirmParcel: (id: string) => `/v1/vendor-parcels/${id}/set-preparation`, // [seen]
  customerOrders: '/v1/customer-orders', // [check]
  walletBalance: (userId: string) => `/v1/users/${userId}/balance`, // [check]
  chats: '/v1/chats', // [check]
};

/** Read-only request used by "Test connection". Write scopes are never tested by writing. */
export const PROBES: Partial<Record<Scope, string>> = {
  'vendor.parcel.read': EP.vendorParcels,
  'customer.order.read': EP.customerOrders,
  'customer.chat.read': EP.chats,
};
