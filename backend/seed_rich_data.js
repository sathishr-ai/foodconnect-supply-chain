import { supabase } from './src/supabase.js';
import QRCode from 'qrcode';

async function seedRichData() {
  console.log('🌱 Starting rich database seeding...');

  // 1. Ensure products
  const products = [
    { id: 'e0000000-0000-0000-0000-000000000001', name: 'Fresh Tomatoes', category: 'Fresh Produce', description: 'Farm-fresh organic tomatoes' },
    { id: 'e0000000-0000-0000-0000-000000000002', name: 'Organic Bananas', category: 'Fresh Produce', description: 'Naturally ripened organic bananas' },
    { id: 'e0000000-0000-0000-0000-000000000003', name: 'Farm Fresh Milk', category: 'Dairy', description: 'Pasteurized whole milk from local dairy farms' },
    { id: 'e0000000-0000-0000-0000-000000000004', name: 'Basmati Rice', category: 'Grains', description: 'Premium aged basmati rice' },
    { id: 'e0000000-0000-0000-0000-000000000005', name: 'Green Spinach', category: 'Fresh Produce', description: 'Freshly harvested organic spinach leaves' },
    { id: 'e0000000-0000-0000-0000-000000000006', name: 'Alphonso Mangoes', category: 'Fresh Produce', description: 'Premium Alphonso mangoes' },
  ];
  for (const p of products) {
    await supabase.from('products').upsert(p, { onConflict: 'id' });
  }
  console.log('✅ Products ready.');

  // 2. Batches
  const batches = [
    {
      id: 'f0000000-0000-0000-0000-000000000001',
      batch_id: 'FC-TOM-2026-1042',
      product_id: 'e0000000-0000-0000-0000-000000000001',
      supplier_id: 'b0000000-0000-0000-0000-000000000002',
      quantity: 250,
      unit: 'kg',
      harvest_date: '2026-02-14',
      expiry_date: '2026-02-28',
      source_farm: 'Green Valley Farm',
      source_location: 'Coimbatore, Tamil Nadu',
    },
    {
      id: 'f0000000-0000-0000-0000-000000000002',
      batch_id: 'FC-BAN-2026-1038',
      product_id: 'e0000000-0000-0000-0000-000000000002',
      supplier_id: 'b0000000-0000-0000-0000-000000000002',
      quantity: 180,
      unit: 'kg',
      harvest_date: '2026-02-15',
      expiry_date: '2026-02-26',
      source_farm: 'Hillview Organics',
      source_location: 'Ooty, Tamil Nadu',
    },
    {
      id: 'f0000000-0000-0000-0000-000000000003',
      batch_id: 'FC-MIL-2026-0981',
      product_id: 'e0000000-0000-0000-0000-000000000003',
      supplier_id: 'b0000000-0000-0000-0000-000000000002',
      quantity: 320,
      unit: 'L',
      harvest_date: '2026-02-16',
      expiry_date: '2026-02-18',
      source_farm: 'Sunrise Dairy',
      source_location: 'Erode, Tamil Nadu',
    },
    {
      id: 'f0000000-0000-0000-0000-000000000004',
      batch_id: 'FC-MAN-2026-0994',
      product_id: 'e0000000-0000-0000-0000-000000000006',
      supplier_id: 'b0000000-0000-0000-0000-000000000002',
      quantity: 140,
      unit: 'kg',
      harvest_date: '2026-02-10',
      expiry_date: '2026-03-02',
      source_farm: 'Konkan Harvests',
      source_location: 'Ratnagiri, Maharashtra',
    },
    {
      id: 'f0000000-0000-0000-0000-000000000005',
      batch_id: 'FC-SPI-2026-1006',
      product_id: 'e0000000-0000-0000-0000-000000000005',
      supplier_id: 'b0000000-0000-0000-0000-000000000002',
      quantity: 95,
      unit: 'kg',
      harvest_date: '2026-02-15',
      expiry_date: '2026-02-20',
      source_farm: 'Nilgiri Greens',
      source_location: 'Coonoor, Tamil Nadu',
    },
    {
      id: 'f0000000-0000-0000-0000-000000000006',
      batch_id: 'FC-RIC-2026-1015',
      product_id: 'e0000000-0000-0000-0000-000000000004',
      supplier_id: 'b0000000-0000-0000-0000-000000000002',
      quantity: 500,
      unit: 'kg',
      harvest_date: '2026-01-20',
      expiry_date: '2026-12-31',
      source_farm: 'Punjab Fields',
      source_location: 'Karnal, Haryana',
    },
  ];
  for (const b of batches) {
    await supabase.from('food_batches').upsert(b, { onConflict: 'id' });
  }
  console.log('✅ Food batches ready.');

  // 3. QR Codes
  for (const b of batches) {
    const qrDataUrl = await QRCode.toDataURL(JSON.stringify({
      batch_id: b.batch_id,
      product: b.batch_id,
      source: b.source_farm,
      url: `http://localhost:8443/?batch=${b.batch_id}`,
    }));
    await supabase.from('qr_codes').upsert({
      batch_id: b.id,
      qr_image_url: qrDataUrl,
    }, { onConflict: 'batch_id' });
  }
  console.log('✅ QR codes ready.');

  // 4. Shipments
  const shipments = [
    {
      id: '10000000-0000-0000-0000-000000000001',
      batch_id: 'f0000000-0000-0000-0000-000000000001',
      distributor_id: 'c0000000-0000-0000-0000-000000000003',
      retailer_id: 'd0000000-0000-0000-0000-000000000004',
      status: 'IN_TRANSIT',
      expected_delivery: new Date(Date.now() + 4 * 3600 * 1000).toISOString(),
      actual_delivery: null,
    },
    {
      id: '10000000-0000-0000-0000-000000000002',
      batch_id: 'f0000000-0000-0000-0000-000000000002',
      distributor_id: 'c0000000-0000-0000-0000-000000000003',
      retailer_id: 'd0000000-0000-0000-0000-000000000004',
      status: 'DELAYED',
      expected_delivery: new Date(Date.now() + 8 * 3600 * 1000).toISOString(),
      actual_delivery: null,
    },
    {
      id: '10000000-0000-0000-0000-000000000003',
      batch_id: 'f0000000-0000-0000-0000-000000000003',
      distributor_id: 'c0000000-0000-0000-0000-000000000003',
      retailer_id: 'd0000000-0000-0000-0000-000000000004',
      status: 'ASSIGNED',
      expected_delivery: new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
      actual_delivery: null,
    },
    {
      id: '10000000-0000-0000-0000-000000000004',
      batch_id: 'f0000000-0000-0000-0000-000000000004',
      distributor_id: 'c0000000-0000-0000-0000-000000000003',
      retailer_id: 'd0000000-0000-0000-0000-000000000004',
      status: 'DELIVERED',
      expected_delivery: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
      actual_delivery: new Date(Date.now() - 12 * 3600 * 1000).toISOString(),
    },
    {
      id: '10000000-0000-0000-0000-000000000005',
      batch_id: 'f0000000-0000-0000-0000-000000000005',
      distributor_id: 'c0000000-0000-0000-0000-000000000003',
      retailer_id: 'd0000000-0000-0000-0000-000000000004',
      status: 'IN_TRANSIT',
      expected_delivery: new Date(Date.now() + 2 * 3600 * 1000).toISOString(),
      actual_delivery: null,
    },
  ];
  for (const s of shipments) {
    await supabase.from('shipments').upsert(s, { onConflict: 'id' });
  }
  console.log('✅ Shipments ready.');

  // 5. Shipment checkpoints for FC-TOM-2026-1042
  const checkpoints = [
    {
      shipment_id: '10000000-0000-0000-0000-000000000001',
      location: 'Green Valley Farm, Coimbatore',
      status_update: 'Batch registered & packed',
      notes: '250 kg packed in ventilated crates under temperature control',
      recorded_at: new Date(Date.now() - 20 * 3600 * 1000).toISOString(),
    },
    {
      shipment_id: '10000000-0000-0000-0000-000000000001',
      location: 'Coimbatore Dispatch Hub',
      status_update: 'Dispatched with logistics carrier',
      notes: 'Vehicle refrigerated unit verified at 8°C. Dispatch documents sealed.',
      recorded_at: new Date(Date.now() - 14 * 3600 * 1000).toISOString(),
    },
    {
      shipment_id: '10000000-0000-0000-0000-000000000001',
      location: 'Salem Distribution Checkpoint',
      status_update: 'In transit - checkpoint cleared',
      notes: 'Packaging intact; temperature maintained at 8.0°C. Continuing to Chennai.',
      recorded_at: new Date(Date.now() - 4 * 3600 * 1000).toISOString(),
    },
  ];
  for (const cp of checkpoints) {
    await supabase.from('shipment_checkpoints').insert(cp);
  }
  console.log('✅ Checkpoints ready.');

  // 6. Quality reports
  const qualityReports = [
    {
      batch_id: 'f0000000-0000-0000-0000-000000000001',
      inspector_id: 'a0000000-0000-0000-0000-000000000001',
      status: 'APPROVED',
      temperature: 8.0,
      notes: 'Firm texture, even colour, packaging intact. Meets Grade-A criteria.',
    },
    {
      batch_id: 'f0000000-0000-0000-0000-000000000002',
      inspector_id: 'a0000000-0000-0000-0000-000000000001',
      status: 'NEEDS_INSPECTION',
      temperature: 14.5,
      notes: 'Slight transit delay. Recheck peel firmness and ripening state upon arrival.',
    },
    {
      batch_id: 'f0000000-0000-0000-0000-000000000003',
      inspector_id: 'a0000000-0000-0000-0000-000000000001',
      status: 'NEEDS_INSPECTION',
      temperature: 7.2,
      notes: 'Temperature threshold exceeded: 7.2°C recorded vs 4.0°C limit. Hold for lab test.',
    },
    {
      batch_id: 'f0000000-0000-0000-0000-000000000004',
      inspector_id: 'a0000000-0000-0000-0000-000000000001',
      status: 'APPROVED',
      temperature: 12.0,
      notes: 'Premium export grade Alphonso mangoes. Aroma, brix, and skin verified.',
    },
    {
      batch_id: 'f0000000-0000-0000-0000-000000000005',
      inspector_id: 'a0000000-0000-0000-0000-000000000001',
      status: 'APPROVED',
      temperature: 4.2,
      notes: 'Crisp green leaves, pesticide residue test negative. Clean cold chain maintained.',
    },
  ];
  for (const qr of qualityReports) {
    await supabase.from('quality_reports').insert(qr);
  }
  console.log('✅ Quality reports ready.');

  // 7. Temperature records
  const tempLogs = [
    { batch_id: 'f0000000-0000-0000-0000-000000000001', temperature: 8.0, recorded_by: 'b0000000-0000-0000-0000-000000000002', location: 'Farm Cold Storage' },
    { batch_id: 'f0000000-0000-0000-0000-000000000001', temperature: 7.8, recorded_by: 'c0000000-0000-0000-0000-000000000003', location: 'Transit Reefer Unit #08' },
    { batch_id: 'f0000000-0000-0000-0000-000000000001', temperature: 8.2, recorded_by: 'c0000000-0000-0000-0000-000000000003', location: 'Salem Distribution Checkpoint' },
    { batch_id: 'f0000000-0000-0000-0000-000000000003', temperature: 7.2, recorded_by: 'c0000000-0000-0000-0000-000000000003', location: 'Transit Reefer Unit #12' },
  ];
  for (const tl of tempLogs) {
    await supabase.from('temperature_records').insert(tl);
  }
  console.log('✅ Temperature records ready.');

  // 8. Delivery confirmation for delivered shipment
  await supabase.from('delivery_confirmations').upsert({
    shipment_id: '10000000-0000-0000-0000-000000000004',
    retailer_id: 'd0000000-0000-0000-0000-000000000004',
    confirmed_at: new Date(Date.now() - 12 * 3600 * 1000).toISOString(),
    remarks: 'Received 140 kg Alphonso Mangoes in pristine condition. QR scanned and verified.',
  }, { onConflict: 'shipment_id' });
  console.log('✅ Delivery confirmation ready.');

  console.log('🎉 Database seeding complete!');
  process.exit(0);
}

seedRichData().catch((err) => {
  console.error('Seeding error:', err);
  process.exit(1);
});
