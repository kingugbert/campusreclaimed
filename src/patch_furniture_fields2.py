#!/usr/bin/env python3
import sys

target = '/Users/rondoyle/Documents/Wake/startuplab/campusreclaimed/src/App.jsx'

with open(target, 'r') as f:
    content = f.read()

old = """                                    {toteItemForm.category === 'Furniture' && (<>
                                    <div className="cr-field">
                                      <label>Subcategory</label>
                                      <select value={toteItemForm.metadata.subcategory || ''} onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, subcategory: e.target.value } }))}>
                                        <option value="">Select…</option>
                                        {FURNITURE_SUBCATEGORIES.map(v => <option key={v}>{v}</option>)}
                                      </select>
                                    </div>
                                    <div className="cr-field">
                                      <label>Material</label>
                                      <select value={toteItemForm.metadata.material || ''} onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, material: e.target.value } }))}>
                                        <option value="">Select…</option>
                                        {FURNITURE_MATERIALS.map(v => <option key={v}>{v}</option>)}
                                      </select>
                                    </div>
                                    <div className="cr-field">
                                      <label>Style</label>
                                      <select value={toteItemForm.metadata.style || ''} onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, style: e.target.value } }))}>
                                        <option value="">Select…</option>
                                        {FURNITURE_STYLES.map(v => <option key={v}>{v}</option>)}
                                      </select>
                                    </div>
                                    <div className="cr-field">
                                      <label>Dimensions</label>
                                      <input type="text" placeholder='e.g. 60" × 30" × 36"' value={toteItemForm.metadata.dimensions || ''}
                                        onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, dimensions: e.target.value } }))} />
                                    </div>
                                    <div className="cr-field">
                                      <label>Condition</label>
                                      <select value={toteItemForm.metadata.condition || ''} onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, condition: e.target.value } }))}>
                                        <option value="">Select…</option>
                                        {FURNITURE_CONDITIONS.map(v => <option key={v}>{v}</option>)}
                                      </select>
                                    </div>
                                    </>)}"""

new = """                                    {toteItemForm.category === 'Furniture' && (<>
                                    <div className="cr-field">
                                      <label>Type</label>
                                      <select value={toteItemForm.metadata.subcategory || ''} onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, subcategory: e.target.value } }))}>
                                        <option value="">Select…</option>
                                        {FURNITURE_SUBCATEGORIES.map(v => <option key={v}>{v}</option>)}
                                      </select>
                                    </div>
                                    <div className="cr-field">
                                      <label>Color / Finish</label>
                                      <input type="text" placeholder="e.g. Walnut Brown" value={toteItemForm.metadata.color || ''}
                                        onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, color: e.target.value } }))} />
                                    </div>
                                    <div className="cr-field">
                                      <label>Material</label>
                                      <select value={toteItemForm.metadata.material || ''} onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, material: e.target.value } }))}>
                                        <option value="">Select…</option>
                                        {FURNITURE_MATERIALS.map(v => <option key={v}>{v}</option>)}
                                      </select>
                                    </div>
                                    <div className="cr-field">
                                      <label>Style</label>
                                      <select value={toteItemForm.metadata.style || ''} onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, style: e.target.value } }))}>
                                        <option value="">Select…</option>
                                        {FURNITURE_STYLES.map(v => <option key={v}>{v}</option>)}
                                      </select>
                                    </div>
                                    <div className="cr-field">
                                      <label>Condition</label>
                                      <select value={toteItemForm.metadata.condition || ''} onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, condition: e.target.value } }))}>
                                        <option value="">Select…</option>
                                        {FURNITURE_CONDITIONS.map(v => <option key={v}>{v}</option>)}
                                      </select>
                                    </div>
                                    </>)}"""

if old not in content:
    print("ERROR: target string not found")
    sys.exit(1)
if content.count(old) != 1:
    print(f"ERROR: found {content.count(old)} occurrences — expected 1")
    sys.exit(1)

patched = content.replace(old, new, 1)

with open(target, 'w') as f:
    f.write(patched)

print(f"Done. File size: {len(patched.encode())} bytes")
