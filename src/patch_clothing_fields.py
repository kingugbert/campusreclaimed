#!/usr/bin/env python3
import sys

target = '/Users/rondoyle/Documents/Wake/startuplab/campusreclaimed/src/App.jsx'

old = """                                    <div className="cr-field">
                                      <label>Gender</label>
                                      <select value={toteItemForm.metadata.gender || ''} onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, gender: e.target.value } }))}>
                                        <option value="">Select…</option>
                                        {CLOTHING_GENDERS.map(v => <option key={v}>{v}</option>)}
                                      </select>
                                    </div>
                                    <div className="cr-field">
                                      <label>Size</label>
                                      <select value={toteItemForm.metadata.size || ''} onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, size: e.target.value } }))}>
                                        <option value="">Select…</option>
                                        {CLOTHING_SIZES.map(v => <option key={v}>{v}</option>)}
                                      </select>
                                    </div>
                                    <div className="cr-field">
                                      <label>Brand</label>
                                      <input type="text" placeholder="e.g. Levi's" value={toteItemForm.metadata.brand || ''}
                                        onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, brand: e.target.value } }))} />
                                    </div>
                                    <div className="cr-field">
                                      <label>Color</label>
                                      <input type="text" placeholder="e.g. Navy Blue" value={toteItemForm.metadata.color || ''}
                                        onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, color: e.target.value } }))} />
                                    </div>
                                    <div className="cr-field">
                                      <label>Fabric</label>
                                      <select value={toteItemForm.metadata.fabric || ''} onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, fabric: e.target.value } }))}>
                                        <option value="">Select…</option>
                                        {CLOTHING_FABRICS.map(v => <option key={v}>{v}</option>)}
                                      </select>
                                    </div>
                                    <div className="cr-field">
                                      <label>New With Tags?</label>
                                      <select value={toteItemForm.metadata.nwt || ''} onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, nwt: e.target.value } }))}>
                                        <option value="">Select…</option>
                                        <option value="Yes">Yes</option>
                                        <option value="No">No</option>
                                      </select>
                                    </div>"""

new = """                                    {toteItemForm.category === 'Clothing' && (<>
                                    <div className="cr-field">
                                      <label>Gender</label>
                                      <select value={toteItemForm.metadata.gender || ''} onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, gender: e.target.value } }))}>
                                        <option value="">Select…</option>
                                        {CLOTHING_GENDERS.map(v => <option key={v}>{v}</option>)}
                                      </select>
                                    </div>
                                    <div className="cr-field">
                                      <label>Size</label>
                                      <select value={toteItemForm.metadata.size || ''} onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, size: e.target.value } }))}>
                                        <option value="">Select…</option>
                                        {CLOTHING_SIZES.map(v => <option key={v}>{v}</option>)}
                                      </select>
                                    </div>
                                    <div className="cr-field">
                                      <label>Brand</label>
                                      <input type="text" placeholder="e.g. Levi's" value={toteItemForm.metadata.brand || ''}
                                        onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, brand: e.target.value } }))} />
                                    </div>
                                    <div className="cr-field">
                                      <label>Color</label>
                                      <input type="text" placeholder="e.g. Navy Blue" value={toteItemForm.metadata.color || ''}
                                        onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, color: e.target.value } }))} />
                                    </div>
                                    <div className="cr-field">
                                      <label>Fabric</label>
                                      <select value={toteItemForm.metadata.fabric || ''} onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, fabric: e.target.value } }))}>
                                        <option value="">Select…</option>
                                        {CLOTHING_FABRICS.map(v => <option key={v}>{v}</option>)}
                                      </select>
                                    </div>
                                    <div className="cr-field">
                                      <label>New With Tags?</label>
                                      <select value={toteItemForm.metadata.nwt || ''} onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, nwt: e.target.value } }))}>
                                        <option value="">Select…</option>
                                        <option value="Yes">Yes</option>
                                        <option value="No">No</option>
                                      </select>
                                    </div>
                                    </>)}"""

with open(target, 'r') as f:
    content = f.read()

if old not in content:
    print("ERROR: target string not found — file may already be patched or has changed")
    sys.exit(1)

count = content.count(old)
if count != 1:
    print(f"ERROR: found {count} occurrences — expected exactly 1")
    sys.exit(1)

patched = content.replace(old, new, 1)

with open(target, 'w') as f:
    f.write(patched)

print(f"Done. File size: {len(patched.encode())} bytes")
