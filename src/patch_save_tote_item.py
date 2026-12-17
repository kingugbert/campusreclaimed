#!/usr/bin/env python3
import sys

target = '/Users/rondoyle/Documents/Wake/startuplab/campusreclaimed/src/App.jsx'

# Fix 1: Change bucket from 'donation-images' to 'inventory'
old1 = "        const { error: upErr } = await supabase.storage.from('donation-images').upload(path, toteItemFiles[0]);\n        if (!upErr) {\n          const { data: urlData } = supabase.storage.from('donation-images').getPublicUrl(path);"

new1 = "        const { error: upErr } = await supabase.storage.from('inventory').upload(path, toteItemFiles[0]);\n        if (!upErr) {\n          const { data: urlData } = supabase.storage.from('inventory').getPublicUrl(path);"

# Fix 2: Add storage_location to the insert, remove tote_id and uploaded_by (may not exist)
old2 = """      const { data: newItem, error: itemErr } = await supabase
        .from('donation_items')
        .insert({
          donation_id: donationId,
          tote_id: toteId,
          sku,
          item_description: toteItemForm.itemDescription.trim(),
          category: toteItemForm.category || 'Clothing',
          metadata: toteItemForm.metadata,
          item_image_url: imageUrl,
          uploaded_by: session?.user?.id,
          status: 'in_storage',
        })"""

new2 = """      const { data: newItem, error: itemErr } = await supabase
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

with open(target, 'r') as f:
    content = f.read()

# Apply fix 1
if old1 not in content:
    print("ERROR: fix 1 target string not found")
    sys.exit(1)
content = content.replace(old1, new1, 1)

# Apply fix 2
if old2 not in content:
    print("ERROR: fix 2 target string not found")
    sys.exit(1)
content = content.replace(old2, new2, 1)

with open(target, 'w') as f:
    f.write(content)

print(f"Done. File size: {len(content.encode())} bytes")
