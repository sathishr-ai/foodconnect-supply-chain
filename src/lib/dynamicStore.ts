// Dynamic Store for FoodConnect
// Supports live cross-role workflow between Supplier, Distributor, Retailer, and Admin
// Persists in localStorage and synchronizes with backend/Supabase when available

export interface BatchItem {
  id: string;
  product: string;
  category: string;
  quantity: number;
  unit: string;
  supplier: string;
  location: string;
  harvestDate: string;
  expiryDate: string;
  destination: string;
  status: 'Registered' | 'Assigned' | 'In Transit' | 'Delayed' | 'Delivered' | 'Pending Dispatch';
  temperature: number;
  tempRange: string;
  qualityStatus: 'Approved' | 'Needs Inspection' | 'Rejected' | 'Under Review';
  inspector: string;
  eta: string;
  image?: string;
  carrier?: string;
  qrPayload?: string;

  // B2B Marketplace & Order Lifecycle (Flipkart / Amazon style)
  pricePerUnit?: number;
  availableQuantity?: number; // Remaining stock available for purchase
  soldQuantity?: number;      // Total quantity sold so far
  parentBatchId?: string;     // Links order batch back to original lot
  isOrderBatch?: boolean;     // True if record represents a specific purchased order
  orderStatus?: 'Listed' | 'Ordered' | 'Packed' | 'In Transit' | 'Out for Delivery' | 'Delivered';
  buyerName?: string;
  buyerStore?: string;
  orderId?: string;
  orderDate?: string;
  orderQuantity?: number;
  totalAmount?: number;
  paymentStatus?: 'Pending' | 'Paid Escrow' | 'Settled';
  vehicleNumber?: string;
  driverName?: string;
  driverPhone?: string;
}

export interface CheckpointItem {
  id: string;
  batchId: string;
  shipmentId: string;
  title: string;
  location: string;
  timestamp: string;
  temperature: number;
  status: string;
  notes?: string;
  updatedBy: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'critical' | 'warning' | 'info';
  timestamp: string;
  batchId?: string;
  read: boolean;
  role?: string; // 'supplier' | 'distributor' | 'retailer' | 'admin' | 'all'
  targetPage?: string;
}

const STORAGE_KEY_BATCHES = 'fc_dynamic_batches';
const STORAGE_KEY_CHECKPOINTS = 'fc_dynamic_checkpoints';
const STORAGE_KEY_NOTIFICATIONS = 'fc_dynamic_notifications';

function relDate(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export const INITIAL_BATCHES: BatchItem[] = [
  {
    id: 'FC-TOM-2026-1042',
    product: 'Fresh Tomatoes',
    category: 'Fresh Produce',
    quantity: 250,
    availableQuantity: 0,
    soldQuantity: 250,
    unit: 'kg',
    supplier: 'Green Valley Farm',
    location: 'Coimbatore, Tamil Nadu',
    harvestDate: relDate(-1),
    expiryDate: relDate(6),
    destination: 'Chennai Fresh Mart',
    status: 'In Transit',
    temperature: 8.0,
    tempRange: '6–10°C',
    qualityStatus: 'Approved',
    inspector: 'Dr. Kavya Rao',
    eta: 'Today, 4:30 PM',
    carrier: 'SwiftLogistics (Driver: Priya S.)',
    pricePerUnit: 38,
    orderStatus: 'In Transit',
    buyerName: 'Chennai Fresh Mart',
    buyerStore: 'T. Nagar Hub, Chennai',
    orderId: 'PO-920412',
    orderQuantity: 250,
    totalAmount: 9500,
    paymentStatus: 'Paid Escrow',
    vehicleNumber: 'TN-38-BK-4092',
    driverName: 'Priya S.',
    image: 'https://images.unsplash.com/photo-1509963906410-fceef97f22f8?auto=format&fit=crop&w=900&q=82'
  },
  {
    id: 'FC-BAN-2026-1038',
    product: 'Organic Bananas',
    category: 'Fresh Produce',
    quantity: 500,
    availableQuantity: 500,
    soldQuantity: 0,
    unit: 'kg',
    supplier: 'Southern Groves',
    location: 'Pollachi, Tamil Nadu',
    harvestDate: relDate(-2),
    expiryDate: relDate(8),
    destination: 'Marketplace Available',
    status: 'Pending Dispatch',
    temperature: 14.5,
    tempRange: '13–15°C',
    qualityStatus: 'Approved',
    inspector: 'Arun Iyer',
    eta: 'Available for Order',
    carrier: 'Pending Logistics Assignment',
    pricePerUnit: 42,
    orderStatus: 'Listed',
    image: 'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 'FC-MIL-2026-0981',
    product: 'Farm Fresh Milk',
    category: 'Dairy',
    quantity: 300,
    availableQuantity: 300,
    soldQuantity: 0,
    unit: 'L',
    supplier: 'Nilgiri Dairy Coop',
    location: 'Ooty, Tamil Nadu',
    harvestDate: relDate(0),
    expiryDate: relDate(2),
    destination: 'Marketplace Available',
    status: 'Pending Dispatch',
    temperature: 3.5,
    tempRange: '2–4°C',
    qualityStatus: 'Approved',
    inspector: 'Meera Shah',
    eta: 'Available for Order',
    carrier: 'Pending Logistics Assignment',
    pricePerUnit: 55,
    orderStatus: 'Listed',
    image: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=900&q=82'
  },
  {
    id: 'FC-MAN-2026-0994',
    product: 'Alphonso Mangoes',
    category: 'Fresh Produce',
    quantity: 400,
    availableQuantity: 0,
    soldQuantity: 400,
    unit: 'kg',
    supplier: 'Salem Orchards',
    location: 'Salem, Tamil Nadu',
    harvestDate: relDate(-3),
    expiryDate: relDate(10),
    destination: 'Chennai Fresh Mart',
    status: 'Delivered',
    temperature: 12.0,
    tempRange: '10–14°C',
    qualityStatus: 'Approved',
    inspector: 'Dr. Kavya Rao',
    eta: 'Delivered',
    carrier: 'SwiftLogistics',
    pricePerUnit: 120,
    orderStatus: 'Delivered',
    buyerName: 'Chennai Fresh Mart',
    buyerStore: 'Velachery Superstore',
    orderId: 'PO-817290',
    orderQuantity: 400,
    totalAmount: 48000,
    paymentStatus: 'Settled',
    image: 'https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&w=900&q=82'
  }
];

export const INITIAL_CHECKPOINTS: CheckpointItem[] = [
  {
    id: 'CP-01',
    batchId: 'FC-TOM-2026-1042',
    shipmentId: 'FC-SHP-2026-0847',
    title: 'Dispatched from Farm',
    location: 'Green Valley Packing Centre, Coimbatore',
    timestamp: 'Today, 7:20 AM',
    temperature: 7.8,
    status: 'In Transit',
    notes: 'Refrigerated container inspected. Seals verified.',
    updatedBy: 'Alex Morgan (Supplier)'
  },
  {
    id: 'CP-02',
    batchId: 'FC-TOM-2026-1042',
    shipmentId: 'FC-SHP-2026-0847',
    title: 'Highway Transit Checkpoint',
    location: 'Salem Distribution Checkpoint',
    timestamp: 'Today, 10:30 AM',
    temperature: 8.0,
    status: 'In Transit',
    notes: 'Passed midway checkpoint on schedule. Packaging intact.',
    updatedBy: 'Priya Sharma (Distributor)'
  }
];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  // Supplier Alerts & Notifications (Only farm, harvest, orders & payouts)
  {
    id: 'NOTIF-SUP-01',
    title: 'New Wholesale Order Received',
    message: 'Chennai Fresh Mart placed PO-920412 for 250 kg Fresh Tomatoes (₹9,500 held in escrow). Please pack produce.',
    type: 'warning',
    timestamp: '10 mins ago',
    batchId: 'FC-TOM-2026-1042',
    role: 'supplier',
    targetPage: 'supplier-orders',
    read: false
  },
  {
    id: 'NOTIF-SUP-02',
    title: 'Quality Inspection Approved',
    message: 'Batch FC-BAN-2026-1038 was approved by Dr. Kavya Rao. Available for wholesale marketplace purchase.',
    type: 'info',
    timestamp: '1 hour ago',
    batchId: 'FC-BAN-2026-1038',
    role: 'supplier',
    targetPage: 'batches',
    read: false
  },
  {
    id: 'NOTIF-SUP-03',
    title: 'Escrow Payment Credited',
    message: 'Retailer confirmed delivery of 400 kg Alphonso Mangoes (PO-881923). Escrow payout of ₹16,000 released to your account.',
    type: 'info',
    timestamp: '3 hours ago',
    batchId: 'FC-MAN-2026-0994',
    role: 'supplier',
    targetPage: 'supplier-orders',
    read: true
  },
  {
    id: 'NOTIF-SUP-04',
    title: 'Produce Batch Registered',
    message: 'Green Valley Farm registered 250 kg Fresh Tomatoes with cryptographic QR traceability.',
    type: 'info',
    timestamp: 'Yesterday',
    batchId: 'FC-TOM-2026-1042',
    role: 'supplier',
    targetPage: 'batches',
    read: true
  },

  // Distributor Alerts & Notifications (Only fleet, routes, cold-chain & waypoints)
  {
    id: 'NOTIF-DIS-01',
    title: 'Carrier Dispatch Required',
    message: 'Supplier Green Valley Farm packed 250 kg Fresh Tomatoes (PO-920412). Fleet vehicle dispatch required for delivery to Chennai Fresh Mart.',
    type: 'warning',
    timestamp: '15 mins ago',
    batchId: 'FC-TOM-2026-1042',
    role: 'distributor',
    targetPage: 'distributor-dispatch',
    read: false
  },
  {
    id: 'NOTIF-DIS-02',
    title: 'Cold-Chain Temperature Alert',
    message: 'Reefer ColdBox T-12 reading 7.2°C for Farm Fresh Milk (FC-MIL-2026-0981). Inspect ventilation and cooling compressor.',
    type: 'critical',
    timestamp: '25 mins ago',
    batchId: 'FC-MIL-2026-0981',
    role: 'distributor',
    targetPage: 'update-shipment',
    read: false
  },
  {
    id: 'NOTIF-DIS-03',
    title: 'Transit Waypoint Cleared',
    message: 'Vehicle TN-38-BK-4092 cleared Salem distribution checkpoint on schedule. Route running on time.',
    type: 'info',
    timestamp: '2 hours ago',
    batchId: 'FC-TOM-2026-1042',
    role: 'distributor',
    targetPage: 'tracking',
    read: true
  },
  {
    id: 'NOTIF-DIS-04',
    title: 'Route Assigned: Priya S.',
    message: 'Driver Priya Sharma (TN-38-BK-4092) assigned to corridor Coimbatore-Chennai. Next stop T. Nagar Hub.',
    type: 'info',
    timestamp: '3 hours ago',
    batchId: 'FC-TOM-2026-1042',
    role: 'distributor',
    targetPage: 'distributor-dispatch',
    read: true
  },

  // Retailer Alerts & Notifications (Only store receiving, incoming deliveries & expiry)
  {
    id: 'NOTIF-RET-01',
    title: 'Incoming Delivery Approaching Store',
    message: 'Shipment FC-TOM-2026-1042 (250 kg Fresh Tomatoes) en route to T. Nagar Hub. ETA: Today, 4:30 PM.',
    type: 'info',
    timestamp: '20 mins ago',
    batchId: 'FC-TOM-2026-1042',
    role: 'retailer',
    targetPage: 'tracking',
    read: false
  },
  {
    id: 'NOTIF-RET-02',
    title: 'Carrier Arrived at Store Dock',
    message: 'Vehicle TN-38-BK-4092 arrived at T. Nagar Store Dock. Verify seals and accept delivery into store inventory.',
    type: 'warning',
    timestamp: '45 mins ago',
    batchId: 'FC-TOM-2026-1042',
    role: 'retailer',
    targetPage: 'retailer-orders',
    read: false
  },
  {
    id: 'NOTIF-RET-03',
    title: 'Best-Before Expiry Review Due',
    message: 'Batch FC-SPI-2026-1006 has 2 days shelf life remaining. Store discounting or display adjustment recommended.',
    type: 'warning',
    timestamp: '1 hour ago',
    batchId: 'FC-SPI-2026-1006',
    role: 'retailer',
    targetPage: 'expiry',
    read: false
  },
  {
    id: 'NOTIF-RET-04',
    title: 'Wholesale Purchase Confirmed',
    message: 'PO-920412 for 250 kg Fresh Tomatoes placed with Green Valley Farm. Escrow ₹9,500 locked pending dock inspection.',
    type: 'info',
    timestamp: '2 hours ago',
    batchId: 'FC-TOM-2026-1042',
    role: 'retailer',
    targetPage: 'retailer-orders',
    read: true
  },

  // Admin Alerts & Notifications (Platform-wide health & system ledger audit)
  {
    id: 'NOTIF-ADM-01',
    title: 'Platform Traceability Health: 98%',
    message: 'All supply-chain ledger nodes and cold-chain sensor feeds are operational across 4 regional zones.',
    type: 'info',
    timestamp: '30 mins ago',
    role: 'admin',
    targetPage: 'reports',
    read: false
  },
  {
    id: 'NOTIF-ADM-02',
    title: 'Temperature Deviation Report',
    message: '1 critical alert flagged in ColdBox T-12 container (7.2°C reading). Audit notification sent to fleet manager.',
    type: 'critical',
    timestamp: '1 hour ago',
    role: 'admin',
    targetPage: 'notifications',
    read: false
  },
  {
    id: 'NOTIF-ADM-03',
    title: 'Cryptographic Ledger Consensus',
    message: 'Supply-chain ledger block #8492 validated across distributed nodes with zero hash discrepancies.',
    type: 'info',
    timestamp: '4 hours ago',
    role: 'admin',
    targetPage: 'batches',
    read: true
  }
];

export function getStoredBatches(): BatchItem[] {
  const data = localStorage.getItem(STORAGE_KEY_BATCHES);
  if (!data) {
    localStorage.setItem(STORAGE_KEY_BATCHES, JSON.stringify(INITIAL_BATCHES));
    return INITIAL_BATCHES;
  }
  try {
    const list: BatchItem[] = JSON.parse(data);
    let changed = false;
    const normalized = list.map(b => {
      let item = b;
      if (item.product?.toLowerCase().includes('banana') && (!item.image || item.image.includes('1561136594'))) {
        changed = true;
        item = { ...item, image: 'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=800&q=80' };
      }
      if (typeof item.availableQuantity !== 'number') {
        changed = true;
        if (item.orderStatus === 'Delivered' || item.status === 'Delivered' || item.orderStatus === 'In Transit' || item.status === 'In Transit') {
          return { ...item, availableQuantity: 0, soldQuantity: item.quantity };
        } else {
          return { ...item, availableQuantity: item.quantity, soldQuantity: 0 };
        }
      }
      return item;
    });
    if (changed) {
      saveBatches(normalized);
    }
    return normalized;
  } catch {
    return INITIAL_BATCHES;
  }
}

export function saveBatches(batches: BatchItem[]): void {
  // Deduplicate by ID
  const seen = new Set<string>();
  const unique = batches.filter(b => {
    if (!b || !b.id || seen.has(b.id)) return false;
    seen.add(b.id);
    return true;
  });
  localStorage.setItem(STORAGE_KEY_BATCHES, JSON.stringify(unique));
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('fc_batches_updated'));
  }
}

export function deleteBatch(id: string): BatchItem[] {
  const current = getStoredBatches();
  const updated = current.filter(b => b.id.trim().toLowerCase() !== id.trim().toLowerCase());
  saveBatches(updated);
  return updated;
}

export function getStoredCheckpoints(): CheckpointItem[] {
  const data = localStorage.getItem(STORAGE_KEY_CHECKPOINTS);
  if (!data) {
    localStorage.setItem(STORAGE_KEY_CHECKPOINTS, JSON.stringify(INITIAL_CHECKPOINTS));
    return INITIAL_CHECKPOINTS;
  }
  try {
    return JSON.parse(data);
  } catch {
    return INITIAL_CHECKPOINTS;
  }
}

export function saveCheckpoints(cps: CheckpointItem[]): void {
  localStorage.setItem(STORAGE_KEY_CHECKPOINTS, JSON.stringify(cps));
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('fc_checkpoints_updated'));
  }
}

export function recordBatchCreatedCheckpoint(batch: BatchItem): CheckpointItem {
  const cps = getStoredCheckpoints();
  const newCp: CheckpointItem = {
    id: `CP-${Date.now()}-${Math.floor(10 + Math.random() * 90)}`,
    batchId: batch.id,
    shipmentId: `SHP-${batch.id}`,
    title: 'Batch Registered & Listed',
    location: `${batch.supplier}, ${batch.location}`,
    timestamp: 'Today, ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    temperature: batch.temperature || 8.0,
    status: 'Created',
    notes: `${batch.quantity} ${batch.unit} of ${batch.product} harvested (${batch.harvestDate}) and listed on B2B marketplace.`,
    updatedBy: `${batch.supplier} (Supplier)`
  };
  saveCheckpoints([newCp, ...cps]);
  return newCp;
}

export function getStoredNotifications(): NotificationItem[] {
  const data = localStorage.getItem(STORAGE_KEY_NOTIFICATIONS);
  if (!data) {
    localStorage.setItem(STORAGE_KEY_NOTIFICATIONS, JSON.stringify(INITIAL_NOTIFICATIONS));
    return INITIAL_NOTIFICATIONS;
  }
  try {
    const list: NotificationItem[] = JSON.parse(data);
    // If stored notifications don't have role tags, or have the old generic untagged IDs, upgrade them
    const hasLegacyWithoutRole = list.some(item => !item.role);
    const hasRoleTags = list.some(item => item.role === 'supplier' || item.role === 'distributor' || item.role === 'retailer');
    if (hasLegacyWithoutRole || !hasRoleTags) {
      localStorage.setItem(STORAGE_KEY_NOTIFICATIONS, JSON.stringify(INITIAL_NOTIFICATIONS));
      return INITIAL_NOTIFICATIONS;
    }
    return list;
  } catch {
    localStorage.setItem(STORAGE_KEY_NOTIFICATIONS, JSON.stringify(INITIAL_NOTIFICATIONS));
    return INITIAL_NOTIFICATIONS;
  }
}

export function saveNotifications(notifs: NotificationItem[]): void {
  localStorage.setItem(STORAGE_KEY_NOTIFICATIONS, JSON.stringify(notifs));
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('fc_notifications_updated'));
  }
}

export function getRoleNotifications(role: string): NotificationItem[] {
  const notifs = getStoredNotifications();
  const normalized = (role || '').toLowerCase().trim();
  // STRICT role isolation: Only return notifications explicitly designated for this role, or broadcast 'all'
  return notifs.filter(n => {
    if (!n.role) return false;
    const r = n.role.toLowerCase().trim();
    return r === normalized || r === 'all';
  });
}

export function getRoleUnreadCount(role: string): number {
  const notifs = getRoleNotifications(role);
  return notifs.filter(n => !n.read).length;
}

export function markAllRoleNotificationsRead(role: string): void {
  const notifs = getStoredNotifications();
  const normalized = (role || '').toLowerCase().trim();
  const updated = notifs.map(n => {
    if (n.role && (n.role.toLowerCase().trim() === normalized || n.role.toLowerCase().trim() === 'all')) {
      return { ...n, read: true };
    }
    return n;
  });
  saveNotifications(updated);
}

export function markNotificationRead(id: string): void {
  const notifs = getStoredNotifications();
  const updated = notifs.map(n => n.id === id ? { ...n, read: true } : n);
  saveNotifications(updated);
}

export function addNotification(
  notif: Omit<NotificationItem, 'id' | 'read' | 'timestamp'> & { timestamp?: string }
): NotificationItem {
  const notifs = getStoredNotifications();
  const newNotif: NotificationItem = {
    id: `NOTIF-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
    read: false,
    timestamp: notif.timestamp || 'Just now',
    ...notif
  };
  saveNotifications([newNotif, ...notifs]);
  return newNotif;
}

// -------------------------------------------------------------
// B2B MARKETPLACE & SUPPLY CHAIN LIFECYCLE (Flipkart / Amazon B2B)
// -------------------------------------------------------------

export function purchaseBatch(
  batchId: string,
  details: {
    buyerName: string;
    buyerStore: string;
    quantity: number;
    destination: string;
    deliveryDate: string;
  }
): BatchItem | null {
  const batches = getStoredBatches();
  const idx = batches.findIndex(b => b.id.trim().toLowerCase() === batchId.trim().toLowerCase());
  if (idx === -1) return null;

  const parent = batches[idx];
  const currentAvail = typeof parent.availableQuantity === 'number' ? parent.availableQuantity : parent.quantity;
  const currentSold = parent.soldQuantity || 0;
  if (currentAvail <= 0) return null;

  // Determine purchased quantity (capped at available)
  const buyQty = Math.min(Math.max(1, details.quantity), currentAvail);
  const remainingAvail = Math.max(0, currentAvail - buyQty);
  const updatedSold = currentSold + buyQty;
  const orderId = `PO-${Math.floor(100000 + Math.random() * 900000)}`;
  const price = parent.pricePerUnit || 40;

  // Update parent lot remaining stock
  parent.availableQuantity = remainingAvail;
  parent.soldQuantity = updatedSold;
  if (remainingAvail === 0) {
    parent.status = 'Sold Out';
    parent.orderStatus = 'Ordered';
  }
  batches[idx] = parent;

  // Create child order batch for tracking and fulfillment
  const orderBatchId = `${parent.id}-ORD-${Math.floor(100 + Math.random() * 900)}`;
  const orderBatch: BatchItem = {
    ...parent,
    id: orderBatchId,
    parentBatchId: parent.id,
    isOrderBatch: true,
    quantity: buyQty,
    availableQuantity: 0,
    soldQuantity: buyQty,
    destination: details.destination,
    buyerName: details.buyerName,
    buyerStore: details.buyerStore,
    orderId,
    orderDate: 'Today, ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    orderQuantity: buyQty,
    totalAmount: buyQty * price,
    orderStatus: 'Ordered',
    status: 'Pending Dispatch',
    eta: details.deliveryDate,
    paymentStatus: 'Paid Escrow'
  };

  saveBatches([orderBatch, ...batches]);

  // Record real chronological checkpoints for this purchase order
  const cps = getStoredCheckpoints();
  const nowStr = 'Today, ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const orderCp: CheckpointItem = {
    id: `CP-${Date.now()}-1`,
    batchId: orderBatch.id,
    shipmentId: `SHP-${orderBatch.id}`,
    title: `Order Placed (${orderId})`,
    location: details.buyerStore,
    timestamp: nowStr,
    temperature: parent.temperature || 8.0,
    status: 'Ordered',
    notes: `${details.buyerName} purchased ${buyQty} ${parent.unit} of ${parent.product} (₹${(buyQty * price).toLocaleString()} in escrow). Supplier notified to pack.`,
    updatedBy: `${details.buyerName} (Retailer)`
  };
  const originCp: CheckpointItem = {
    id: `CP-${Date.now()}-2`,
    batchId: orderBatch.id,
    shipmentId: `SHP-${orderBatch.id}`,
    title: 'Harvested & Listed at Farm',
    location: `${parent.supplier}, ${parent.location}`,
    timestamp: parent.harvestDate,
    temperature: parent.temperature || 8.0,
    status: 'Created',
    notes: `Source batch ${parent.id} (${parent.product}) verified with QR traceability.`,
    updatedBy: `${parent.supplier} (Supplier)`
  };
  saveCheckpoints([orderCp, originCp, ...cps]);

  // Cross-role notifications
  addNotification({
    title: `New Wholesale Order: ${orderId} (${buyQty} ${parent.unit})`,
    message: `${details.buyerName} purchased ${buyQty} ${parent.unit} of ${parent.product} (₹${(buyQty * price).toLocaleString()}). Remaining stock: ${remainingAvail} ${parent.unit}. Please pack goods.`,
    type: 'info',
    batchId: orderBatch.id,
    role: 'supplier',
    targetPage: 'supplier-orders'
  });

  addNotification({
    title: `Order Placed: ${orderId} (${buyQty} ${parent.unit})`,
    message: `You purchased ${buyQty} ${parent.unit} of ${parent.product} from ${parent.supplier}. Scheduled for delivery to ${details.buyerStore}.`,
    type: 'info',
    batchId: orderBatch.id,
    role: 'retailer',
    targetPage: 'retailer-orders'
  });

  addNotification({
    title: `Upcoming Carrier Pickup: ${orderId}`,
    message: `${buyQty} ${parent.unit} of ${parent.product} ordered at ${parent.supplier}. Prepare reefer vehicle for route.`,
    type: 'warning',
    batchId: orderBatch.id,
    role: 'distributor',
    targetPage: 'distributor-dispatch'
  });

  if (remainingAvail <= 10 && remainingAvail > 0) {
    addNotification({
      title: `Low Stock Alert: ${parent.product}`,
      message: `Batch ${parent.id} has only ${remainingAvail} ${parent.unit} remaining. Tap to restock fresh produce.`,
      type: 'warning',
      batchId: parent.id,
      role: 'supplier',
      targetPage: 'batches'
    });
  } else if (remainingAvail === 0) {
    addNotification({
      title: `Batch Sold Out: ${parent.product}`,
      message: `All ${parent.quantity} ${parent.unit} of batch ${parent.id} have been purchased by retailers! Tap to restock.`,
      type: 'info',
      batchId: parent.id,
      role: 'supplier',
      targetPage: 'batches'
    });
  }

  return orderBatch;
}

export function restockBatch(
  batchId: string,
  addQuantity: number,
  newPrice?: number
): BatchItem | null {
  const batches = getStoredBatches();
  const idx = batches.findIndex(b => b.id.trim().toLowerCase() === batchId.trim().toLowerCase());
  if (idx === -1) return null;

  const b = batches[idx];
  const prevAvailable = typeof b.availableQuantity === 'number' ? b.availableQuantity : b.quantity;
  const added = Math.max(1, addQuantity);
  const updatedAvailable = prevAvailable + added;
  const updatedTotal = (b.quantity || prevAvailable) + added;

  const updated: BatchItem = {
    ...b,
    quantity: updatedTotal,
    availableQuantity: updatedAvailable,
    status: 'Pending Dispatch',
    orderStatus: 'Listed',
    pricePerUnit: typeof newPrice === 'number' && newPrice > 0 ? newPrice : b.pricePerUnit
  };
  batches[idx] = updated;
  saveBatches(batches);

  addNotification({
    title: `Batch Restocked: +${added} ${updated.unit} ${updated.product}`,
    message: `You added +${added} ${updated.unit} to batch ${updated.id}. Total available in Marketplace: ${updatedAvailable} ${updated.unit}.`,
    type: 'info',
    batchId: updated.id,
    role: 'supplier',
    targetPage: 'batches'
  });

  addNotification({
    title: `Fresh Produce Restocked: ${updated.product}`,
    message: `${updated.supplier} added +${added} ${updated.unit} of fresh ${updated.product}. Available now in Farm Marketplace!`,
    type: 'info',
    batchId: updated.id,
    role: 'retailer',
    targetPage: 'marketplace'
  });

  return updated;
}

export function packAndDispatchReady(batchId: string): BatchItem | null {
  const batches = getStoredBatches();
  const idx = batches.findIndex(b => b.id.trim().toLowerCase() === batchId.trim().toLowerCase());
  if (idx === -1) return null;

  const updatedBatch: BatchItem = {
    ...batches[idx],
    orderStatus: 'Packed',
    status: 'Assigned',
  };
  batches[idx] = updatedBatch;
  saveBatches(batches);

  const cps = getStoredCheckpoints();
  const newCp: CheckpointItem = {
    id: `CP-${Date.now()}`,
    batchId: updatedBatch.id,
    shipmentId: `SHP-${updatedBatch.id}`,
    title: 'Packed & Awaiting Carrier Pickup',
    location: `${updatedBatch.supplier}, ${updatedBatch.location}`,
    timestamp: 'Today, ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    temperature: updatedBatch.temperature,
    status: 'Packed',
    notes: 'Produce packed into temperature-controlled shipping containers. QR code attached.',
    updatedBy: updatedBatch.supplier
  };
  saveCheckpoints([newCp, ...cps]);

  // Notifications for Distributor, Retailer & Supplier
  addNotification({
    title: `Order Packed & Ready for Pickup: ${updatedBatch.orderId || updatedBatch.id}`,
    message: `${updatedBatch.product} (${updatedBatch.quantity} ${updatedBatch.unit}) is packed at ${updatedBatch.supplier}. Carrier dispatch needed.`,
    type: 'warning',
    batchId: updatedBatch.id,
    role: 'distributor',
    targetPage: 'distributor-dispatch'
  });

  addNotification({
    title: `Order Packed by Farm: ${updatedBatch.orderId || updatedBatch.id}`,
    message: `${updatedBatch.supplier} packed your order of ${updatedBatch.product}. Waiting for carrier route pickup.`,
    type: 'info',
    batchId: updatedBatch.id,
    role: 'retailer',
    targetPage: 'retailer-orders'
  });

  addNotification({
    title: `Produce Packed & Ready: ${updatedBatch.orderId || updatedBatch.id}`,
    message: `You packed ${updatedBatch.quantity} ${updatedBatch.unit} of ${updatedBatch.product}. Logistics carrier notified for vehicle pickup.`,
    type: 'info',
    batchId: updatedBatch.id,
    role: 'supplier',
    targetPage: 'supplier-orders'
  });

  return updatedBatch;
}

export function assignAndTransitBatch(
  batchId: string,
  details: {
    carrier: string;
    vehicleNumber: string;
    driverName: string;
    driverPhone?: string;
  }
): BatchItem | null {
  const batches = getStoredBatches();
  const idx = batches.findIndex(b => b.id.trim().toLowerCase() === batchId.trim().toLowerCase());
  if (idx === -1) return null;

  const updatedBatch: BatchItem = {
    ...batches[idx],
    carrier: details.carrier,
    vehicleNumber: details.vehicleNumber,
    driverName: details.driverName,
    driverPhone: details.driverPhone || '+91 98765 43210',
    orderStatus: 'In Transit',
    status: 'In Transit',
  };
  batches[idx] = updatedBatch;
  saveBatches(batches);

  const cps = getStoredCheckpoints();
  const newCp: CheckpointItem = {
    id: `CP-${Date.now()}`,
    batchId: updatedBatch.id,
    shipmentId: `SHP-${updatedBatch.id}`,
    title: 'Dispatched & Transit Checkpoint',
    location: updatedBatch.location,
    timestamp: 'Today, ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    temperature: updatedBatch.temperature,
    status: 'In Transit',
    notes: `Carrier ${details.carrier} vehicle ${details.vehicleNumber} (${details.driverName}) loaded and en route to ${updatedBatch.destination}.`,
    updatedBy: details.carrier
  };
  saveCheckpoints([newCp, ...cps]);

  // Notifications for Retailer, Supplier & Distributor
  addNotification({
    title: `Shipment In Transit: ${updatedBatch.orderId || updatedBatch.id}`,
    message: `${updatedBatch.product} departed with carrier ${details.carrier} (${details.vehicleNumber}). Expected arrival: ${updatedBatch.eta}.`,
    type: 'info',
    batchId: updatedBatch.id,
    role: 'retailer',
    targetPage: 'tracking'
  });

  addNotification({
    title: `Carrier Pickup Completed: ${updatedBatch.orderId || updatedBatch.id}`,
    message: `Vehicle ${details.vehicleNumber} departed your facility with ${updatedBatch.product}.`,
    type: 'info',
    batchId: updatedBatch.id,
    role: 'supplier',
    targetPage: 'supplier-orders'
  });

  addNotification({
    title: `Vehicle Dispatched on Route: ${updatedBatch.orderId || updatedBatch.id}`,
    message: `Driver ${details.driverName} (${details.vehicleNumber}) departed farm en route to ${updatedBatch.destination}. Reefer: ${updatedBatch.temperature}°C.`,
    type: 'info',
    batchId: updatedBatch.id,
    role: 'distributor',
    targetPage: 'tracking'
  });

  return updatedBatch;
}

export function deliverAndAcceptBatch(batchId: string, notes?: string): BatchItem | null {
  const batches = getStoredBatches();
  const idx = batches.findIndex(b => b.id.trim().toLowerCase() === batchId.trim().toLowerCase());
  if (idx === -1) return null;

  const updatedBatch: BatchItem = {
    ...batches[idx],
    orderStatus: 'Delivered',
    status: 'Delivered',
    paymentStatus: 'Settled',
    eta: 'Delivered & Accepted'
  };
  batches[idx] = updatedBatch;
  saveBatches(batches);

  const cps = getStoredCheckpoints();
  const newCp: CheckpointItem = {
    id: `CP-${Date.now()}`,
    batchId: updatedBatch.id,
    shipmentId: `SHP-${updatedBatch.id}`,
    title: 'Delivered & Verified by Retailer',
    location: updatedBatch.destination,
    timestamp: 'Today, ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    temperature: updatedBatch.temperature,
    status: 'Delivered',
    notes: notes || 'Batch received at store dock. Barcode verified, temperature cold chain intact. Accepted into store inventory.',
    updatedBy: updatedBatch.buyerName || 'Retailer Receiving'
  };
  saveCheckpoints([newCp, ...cps]);

  // Notifications for Supplier, Retailer & Distributor
  addNotification({
    title: `Escrow Payment Settled: ${updatedBatch.orderId || updatedBatch.id}`,
    message: `Retailer accepted delivery of ${updatedBatch.product}. Escrow payout of ₹${updatedBatch.totalAmount?.toLocaleString()} released to your account.`,
    type: 'info',
    batchId: updatedBatch.id,
    role: 'supplier',
    targetPage: 'supplier-orders'
  });

  addNotification({
    title: `Delivery Confirmed & Stocked: ${updatedBatch.orderId || updatedBatch.id}`,
    message: `${updatedBatch.product} (${updatedBatch.quantity} ${updatedBatch.unit}) received at store dock and added to active inventory.`,
    type: 'info',
    batchId: updatedBatch.id,
    role: 'retailer',
    targetPage: 'retailer-orders'
  });

  addNotification({
    title: `Route Delivery Completed: ${updatedBatch.orderId || updatedBatch.id}`,
    message: `Store signed receipt for ${updatedBatch.product} at ${updatedBatch.destination}. Waypoint completed.`,
    type: 'info',
    batchId: updatedBatch.id,
    role: 'distributor',
    targetPage: 'distributor-dispatch'
  });

  return updatedBatch;
}

export function updateBatch(batchId: string, updates: Partial<BatchItem>): BatchItem | null {
  const batches = getStoredBatches();
  const idx = batches.findIndex(b => b.id.trim().toLowerCase() === batchId.trim().toLowerCase());
  if (idx === -1) return null;

  const updated: BatchItem = {
    ...batches[idx],
    ...updates,
    id: batches[idx].id // Preserve original ID
  };
  batches[idx] = updated;
  saveBatches(batches);
  return updated;
}

export function getBatchCheckpoints(batchId: string): CheckpointItem[] {
  const cps = getStoredCheckpoints();
  return cps.filter(c => c.batchId.trim().toLowerCase() === batchId.trim().toLowerCase());
}

export function addCustomCheckpoint(
  batchId: string,
  checkpoint: {
    location: string;
    status: string;
    notes?: string;
    temperature?: number;
    updatedBy?: string;
  }
): CheckpointItem {
  const cps = getStoredCheckpoints();
  const newCp: CheckpointItem = {
    id: `CP-${Date.now()}`,
    batchId,
    shipmentId: `SHP-${batchId}`,
    title: checkpoint.status,
    location: checkpoint.location,
    timestamp: 'Today, ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    temperature: checkpoint.temperature || 8.0,
    status: checkpoint.status,
    notes: checkpoint.notes || `Waypoint recorded at ${checkpoint.location}.`,
    updatedBy: checkpoint.updatedBy || 'Southern Route Logistics'
  };
  saveCheckpoints([newCp, ...cps]);

  // Update batch status if relevant
  const batches = getStoredBatches();
  const idx = batches.findIndex(b => b.id.trim().toLowerCase() === batchId.trim().toLowerCase());
  if (idx !== -1) {
    const updatedStatus: any = checkpoint.status.toLowerCase().includes('deliver')
      ? 'Delivered'
      : checkpoint.status.toLowerCase().includes('delay')
      ? 'Delayed'
      : 'In Transit';
    batches[idx] = {
      ...batches[idx],
      status: updatedStatus,
      temperature: typeof checkpoint.temperature === 'number' ? checkpoint.temperature : batches[idx].temperature,
      orderStatus: updatedStatus === 'Delivered' ? 'Delivered' : batches[idx].orderStatus || 'In Transit'
    };
    saveBatches(batches);

    // Notifications for Retailer and Distributor
    addNotification({
      title: `Route Checkpoint: ${checkpoint.status}`,
      message: `${batches[idx].product} reached ${checkpoint.location} (${checkpoint.temperature || 8.0}°C).`,
      type: 'info',
      batchId,
      role: 'retailer',
      targetPage: 'tracking'
    });

    addNotification({
      title: `Transit Waypoint Recorded: ${checkpoint.status}`,
      message: `Waypoint logged at ${checkpoint.location} for ${batches[idx].product} (Temp: ${checkpoint.temperature || 8.0}°C).`,
      type: 'info',
      batchId,
      role: 'distributor',
      targetPage: 'update-shipment'
    });
  }
  return newCp;
}
