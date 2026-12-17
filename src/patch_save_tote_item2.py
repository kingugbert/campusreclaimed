#!/usr/bin/env python3
import sys

target = '/Users/rondoyle/Documents/Wake/startuplab/campusreclaimed/src/App.jsx'

old = """      const { data: newItem, error: itemErr } = await supabase
        .from('donation_items')
        .insert({
          donation_id: donationId,
          sku,
          item_description: toteItemForm.itemDescription.trim(),
          category: toteItemForm.category || 'Clothing',
          storage_location: 'Tote Intake',
          metadata: toteItemForm.metadata,
          item_image_url: imageUrl,
          status: 'in_storage',
        })"""

new = """      const { data: newItem, error: itemErr } = await supabase
        .from('donation_items')
        .insert({
          donation_id: donationId,
          tote_id: toteId,
          sku,
          item_description: toteItemForm.itemDescription.trim(),
          category: toteItemForm.category || 'Clothing',
          storage_location: 'Tote Intake',
          metadata: toteItemForm.metadata,
          item_image_url: imageUrl,
          uploaded_by: session?.user?.id,
          status: 'in_storage',
        })"""

with open(target, 'r') as f:
    content = f.read()

if old not in content:
    print("ERROR: target string not found")
    sys.exit(1)

patched = content.replace(old, new, 1)

with open(target, 'w') as f:
    f.write(patched)

print(f"Done. File size: {len(patched.encode())} bytes")
