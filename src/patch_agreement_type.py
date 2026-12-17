#!/usr/bin/env python3
import sys

target = '/Users/rondoyle/Documents/Wake/startuplab/campusreclaimed/src/App.jsx'

with open(target, 'r') as f:
    content = f.read()

# Fix 1a: reset after save (line 825)
old1a = "      setToteItemForm({ itemDescription: '', category: 'Clothing', metadata: {} });"
new1a = "      setToteItemForm({ itemDescription: '', category: 'Clothing', agreementType: 'donation', metadata: {} });"

# Fix 1b: reset on Cancel button (line 1787)
old1b = "setToteItemForm({ itemDescription: '', category: 'Clothing', metadata: {} }); setToteItemPreviews"
new1b = "setToteItemForm({ itemDescription: '', category: 'Clothing', agreementType: 'donation', metadata: {} }); setToteItemPreviews"

# Fix 2: Add Agreement Type field after Category field
old2 = """                                    <div className="cr-field cr-span-2">
                                      <label>Description <span className="cr-req">*</span></label>
                                      <input type="text" placeholder="e.g. Red cotton t-shirt" value={toteItemForm.itemDescription}
                                        onChange={e => setToteItemForm(p => ({ ...p, itemDescription: e.target.value }))} />
                                    </div>"""

new2 = """                                    <div className="cr-field">
                                      <label>Agreement Type <span className="cr-req">*</span></label>
                                      <select value={toteItemForm.agreementType || 'donation'}
                                        onChange={e => setToteItemForm(p => ({ ...p, agreementType: e.target.value }))}>
                                        <option value="donation">Donation</option>
                                        <option value="consignment">Consignment</option>
                                      </select>
                                    </div>
                                    <div className="cr-field cr-span-2">
                                      <label>Description <span className="cr-req">*</span></label>
                                      <input type="text" placeholder="e.g. Red cotton t-shirt" value={toteItemForm.itemDescription}
                                        onChange={e => setToteItemForm(p => ({ ...p, itemDescription: e.target.value }))} />
                                    </div>"""

# Fix 3: Add agreement_type to the insert
old3 = """          tote_id: toteId,
          sku,
          item_description: toteItemForm.itemDescription.trim(),
          category: toteItemForm.category || 'Clothing',
          storage_location: 'Tote Intake',"""

new3 = """          tote_id: toteId,
          sku,
          item_description: toteItemForm.itemDescription.trim(),
          category: toteItemForm.category || 'Clothing',
          agreement_type: toteItemForm.agreementType || 'donation',
          storage_location: 'Tote Intake',"""

errors = []
for i, (old, new) in enumerate([(old1a, new1a), (old1b, new1b), (old2, new2), (old3, new3)], 1):
    if old not in content:
        errors.append(f"Fix {i}: target string not found")
    elif content.count(old) != 1:
        errors.append(f"Fix {i}: found {content.count(old)} occurrences — expected 1")

if errors:
    for e in errors: print("ERROR:", e)
    sys.exit(1)

for old, new in [(old1a, new1a), (old1b, new1b), (old2, new2), (old3, new3)]:
    content = content.replace(old, new, 1)

with open(target, 'w') as f:
    f.write(content)

print(f"Done. File size: {len(content.encode())} bytes")
