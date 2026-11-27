'use client';

import { useState, useMemo, useEffect, useCallback } from 'react';
import { Layers, Package, Plus, X, Search, Filter, Trash2, Edit3, Bike, IndianRupee, Copy } from 'lucide-react';
import NewGraphicKitForm from '@/components/admin/NewGraphicKitForm';
import { getProductsWithVariantsAction, deleteProductAction, updateGraphicKitAction, duplicateProductAction } from '@/app/admin/products/actions';
import Image from 'next/image';
import Sheet from '@/components/ui/Sheet';
import { GRAPHIC_KITS_STRUCTURE } from '@/data';

function parseModels(modelStr: string): string[] {
  if (!modelStr.includes('/')) return [modelStr];
  const parenMatch = modelStr.match(/^(.*?)\s*\((.*?)\)$/);
  if (parenMatch && parenMatch[2].includes('/')) {
    const base = parenMatch[1].trim();
    return parenMatch[2].split('/').map(v => `${base} (${v.trim()})`);
  }
  const parts = modelStr.split(' ');
  const slashPartIndex = parts.findIndex(p => p.includes('/'));
  if (slashPartIndex === -1) return [modelStr];
  const slashPart = parts[slashPartIndex];
  const dashSplit = slashPart.split('-');
  let prefix = dashSplit.length > 1 ? dashSplit.slice(0, -1).join('-') + '-' : '';
  const varsStr = dashSplit[dashSplit.length - 1];
  const vars = varsStr.split('/');
  return vars.map(v => {
    const newParts = [...parts];
    newParts[slashPartIndex] = `${prefix}${v}`;
    return newParts.join(' ');
  });
}

const defaultPricing = {
  Standard: { Matte: '1499', Glossy: '1499' },
  Premium: { Matte: '2499', Glossy: '2499' }
};

export default function AdminGraphicKitsPage() {
  const [isAddSheetOpen, setIsAddSheetOpen] = useState(false);
  const [isEditSheetOpen, setIsEditSheetOpen] = useState(false);
  const [editingKit, setEditingKit] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterBrand, setFilterBrand] = useState('all');
  const [kits, setKits] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    const res = await getProductsWithVariantsAction('graphic-kits');
    if (res.success && res.data) {
      setKits(res.data);
    }
    setIsLoading(false);
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const handleDelete = async (productId: string) => {
    if (!confirm('Delete this kit? All pricing variants will be removed.')) return;
    setDeletingId(productId);
    await deleteProductAction(productId);
    setDeletingId(null);
    loadData();
  };

  const handleDuplicate = async (productId: string) => {
    setDuplicatingId(productId);
    await duplicateProductAction(productId);
    setDuplicatingId(null);
    loadData();
  };

  const filteredKits = useMemo(() => {
    return kits.filter((k) => {
      const matchesSearch = k.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            k.meta_data?.brand?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            k.meta_data?.model?.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesBrand = filterBrand === 'all' || k.meta_data?.brand === filterBrand;
      return matchesSearch && matchesBrand;
    });
  }, [kits, searchQuery, filterBrand]);

  const brands = useMemo(() => {
    return GRAPHIC_KITS_STRUCTURE.map(b => b.brand);
  }, []);

  return (
    <div className="space-y-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-white/5">
        <div>
          <p className="font-mono text-[10px] text-wu-red tracking-[0.4em] uppercase mb-2 opacity-50">// Decal Division</p>
          <h1 className="font-display font-black text-4xl sm:text-5xl text-white tracking-tight uppercase leading-none">Graphic Kits</h1>
        </div>
        <button
          onClick={() => setIsAddSheetOpen(true)}
          className="bg-wu-red text-white px-8 py-4 rounded-xl font-display font-black text-xs uppercase tracking-[0.2em] hover:bg-red-600 transition-all flex items-center gap-3 shadow-[0_10px_30px_rgba(232,22,27,0.2)]"
        >
          <Plus size={18} /> Add Design
        </button>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-8 rounded-3xl bg-white/[0.02] border border-white/5 relative overflow-hidden group">
          <div className="relative z-10">
            <h3 className="font-display font-black text-4xl text-white mb-1 tracking-tight">{kits.length}</h3>
            <p className="font-mono text-[10px] text-white/40 uppercase tracking-widest italic">Total Designs</p>
          </div>
          <Layers className="absolute -bottom-4 -right-4 text-white/[0.03] group-hover:scale-110 transition-transform" size={120} />
        </div>
        <div className="p-8 rounded-3xl bg-white/[0.02] border border-white/5 relative overflow-hidden group">
          <div className="relative z-10">
            <h3 className="font-display font-black text-4xl text-white mb-1 tracking-tight">{brands.length}</h3>
            <p className="font-mono text-[10px] text-white/40 uppercase tracking-widest italic">Brands Covered</p>
          </div>
          <Bike className="absolute -bottom-4 -right-4 text-white/[0.03] group-hover:scale-110 transition-transform" size={120} />
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
        <div className="relative w-full sm:w-96">
          <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-white/20" size={18} />
          <input
            type="text"
            placeholder="Search kits..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white/[0.02] border border-white/5 rounded-2xl py-4 pl-14 pr-6 text-white focus:outline-none focus:border-wu-red/50 transition-all font-body text-sm"
          />
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <select
            value={filterBrand}
            onChange={(e) => setFilterBrand(e.target.value)}
            className="flex-1 sm:w-48 appearance-none bg-white/[0.02] border border-white/5 rounded-2xl px-6 py-4 font-mono text-[10px] uppercase tracking-widest text-white/60 focus:outline-none focus:border-wu-red/50 cursor-pointer"
          >
            <option value="all" className="bg-[#0A0A0A] text-white">All Brands</option>
            {brands.map(b => <option key={b as string} value={b as string} className="bg-[#0A0A0A] text-white">{b as string}</option>)}
          </select>
        </div>
      </div>

      {/* List */}
      {isLoading ? (
        <div className="py-32 flex flex-col items-center justify-center">
          <div className="w-10 h-10 border-2 border-white/10 border-t-wu-red rounded-full animate-spin mb-4" />
          <p className="font-mono text-[10px] text-white/20 uppercase tracking-widest">Syncing with R2 Database...</p>
        </div>
      ) : filteredKits.length === 0 ? (
        <div className="py-32 text-center border border-dashed border-white/10 rounded-3xl bg-white/[0.01]">
          <Package className="mx-auto text-white/10 mb-6" size={48} />
          <h3 className="font-display font-black text-xl text-white uppercase tracking-widest mb-2">No Designs Found</h3>
          <p className="text-white/40 text-sm">Try adjusting your filters or add a new kit.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredKits.map((k) => (
            <div key={k.id} className="group bg-white/[0.02] border border-white/5 rounded-3xl p-6 hover:bg-white/[0.04] transition-all relative overflow-hidden">
              <div className="flex gap-6 relative z-10">
                <div className="w-24 h-24 rounded-2xl bg-white/5 overflow-hidden border border-white/10 shrink-0 relative">
                  {k.images?.[0] ? (
                    <Image src={k.images[0]} alt={k.name} fill className="object-cover group-hover:scale-110 transition-transform duration-500" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-white/10 font-display font-black text-2xl uppercase">{k.name.charAt(0)}</div>
                  )}
                </div>
                <div className="flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-mono text-[9px] text-wu-red tracking-[0.2em] uppercase">{k.meta_data?.brand}</span>
                      <div className="flex gap-2">
                        <button onClick={() => handleDuplicate(k.id)} disabled={duplicatingId === k.id} className="text-white/20 hover:text-white transition-colors" title="Duplicate Design">
                          {duplicatingId === k.id ? <div className="w-3 h-3 border border-white/20 border-t-white rounded-full animate-spin" /> : <Copy size={14} />}
                        </button>
                        <button onClick={() => { setEditingKit(k); setIsEditSheetOpen(true); }} className="text-white/20 hover:text-white transition-colors" title="Edit Design"><Edit3 size={14} /></button>
                        <button onClick={() => handleDelete(k.id)} disabled={deletingId === k.id} className="text-white/20 hover:text-wu-red transition-colors" title="Delete Design">
                          {deletingId === k.id ? <div className="w-3 h-3 border border-white/20 border-t-wu-red rounded-full animate-spin" /> : <Trash2 size={14} />}
                        </button>
                      </div>
                    </div>
                    <h3 className="font-display font-black text-xl text-white uppercase tracking-tight leading-none mb-2">{k.name}</h3>
                    <p className="font-mono text-[10px] text-white/40 uppercase tracking-widest">{k.meta_data?.model}</p>
                  </div>
                  <div className="flex items-center gap-4 pt-4 mt-4 border-t border-white/5">
                    <div className="flex items-center gap-2">
                      <IndianRupee size={12} className="text-wu-red" />
                      <span className="font-display font-bold text-white text-sm">Starts at ₹{k.price}</span>
                    </div>
                    <span className="text-white/10 text-xs px-2 py-1 bg-white/5 rounded font-mono uppercase tracking-tighter">{k.variants?.length || 0} Pricing Variants</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Sheets */}
      <Sheet isOpen={isAddSheetOpen} onClose={() => setIsAddSheetOpen(false)} title="New Kit Design">
        <NewGraphicKitForm onSuccess={() => { setIsAddSheetOpen(false); loadData(); }} />
      </Sheet>
      <Sheet isOpen={isEditSheetOpen} onClose={() => { setIsEditSheetOpen(false); setEditingKit(null); }} title="Edit Design">
        {editingKit && <EditGraphicKitForm kit={editingKit} onSuccess={() => { setIsEditSheetOpen(false); loadData(); }} />}
      </Sheet>
    </div>
  );
}

function EditGraphicKitForm({ kit, onSuccess }: any) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [preview, setPreview] = useState(kit.images?.[0]);

  const [pricingMatrix, setPricingMatrix] = useState<any>(kit.meta_data?.pricing_matrix || {});
  
  const [selectedBrand, setSelectedBrand] = useState(kit.meta_data?.brand || kit.meta_data?.specs?.brand || '');
  const [selectedModel, setSelectedModel] = useState(kit.meta_data?.model || kit.meta_data?.specs?.model || '');
  const [parsedModels, setParsedModels] = useState<string[]>(
    kit.meta_data?.compatible_models || (kit.meta_data?.specs?.model ? [kit.meta_data.specs.model] : [])
  );

  useEffect(() => {
    if (!selectedModel) { setParsedModels([]); return; }
    // Only parse models if it doesn't match the initial one to preserve initial load state
    if (selectedModel === kit.meta_data?.model && parsedModels.length > 0) return;
    
    const models = parseModels(selectedModel);
    setParsedModels(models);
    setPricingMatrix((prev: any) => {
      const newMatrix: any = {};
      models.forEach(m => { newMatrix[m] = prev[m] || JSON.parse(JSON.stringify(defaultPricing)); });
      return newMatrix;
    });
  }, [selectedModel]);

  const updatePrice = (model: string, quality: string, finish: string, value: string) => {
    setPricingMatrix((prev: any) => ({
      ...prev,
      [model]: { ...prev[model], [quality]: { ...prev[model][quality], [finish]: value } }
    }));
  };

  const clientAction = async (formData: FormData) => {
    setError(null);
    setPending(true);
    if (parsedModels.length > 0) {
      formData.append('brand', selectedBrand);
      formData.append('model', selectedModel);
      formData.append('compatibleModels', JSON.stringify(parsedModels));
      formData.append('pricingMatrix', JSON.stringify(pricingMatrix));
    }
    const res = await updateGraphicKitAction(kit.id, formData);
    setPending(false);
    if (res.success) onSuccess();
    else setError(res.error || 'Update failed.');
  };

  return (
    <form action={clientAction} className="space-y-6 max-h-[70vh] overflow-y-auto pr-4">
      {error && <p className="text-red-500 text-xs font-mono uppercase">{error}</p>}
      
      <div className="space-y-3">
        <label className="font-mono text-[10px] text-white/30 uppercase tracking-widest">Image Preview</label>
        {preview && <div className="relative aspect-video rounded-2xl overflow-hidden border border-white/10"><Image src={preview} alt="" fill className="object-cover" /></div>}
        <input type="file" name="image" accept="image/*" onChange={(e: any) => e.target.files[0] && setPreview(URL.createObjectURL(e.target.files[0]))} className="hidden" id="edit-kit-img" />
        <label htmlFor="edit-kit-img" className="block p-4 bg-white/5 border border-white/10 rounded-xl text-center text-[10px] font-mono text-white/40 cursor-pointer uppercase hover:bg-white/10 transition-all">Replace Design Image</label>
      </div>

      <div className="space-y-2">
        <label className="font-mono text-[10px] text-white/30 uppercase tracking-widest">Design Name</label>
        <input name="name" defaultValue={kit.name} className="w-full bg-white/5 border border-white/5 rounded-xl py-4 px-6 text-white text-sm focus:border-wu-red/50 transition-all" required />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="font-mono text-[10px] text-white/30 tracking-[0.2em] uppercase">Bike Brand</label>
          <select value={selectedBrand} onChange={(e) => { setSelectedBrand(e.target.value); setSelectedModel(''); }} className="w-full bg-white/5 border border-white/5 rounded-xl py-4 px-6 text-white focus:border-wu-red/50 transition-all text-sm appearance-none cursor-pointer" required>
            <option value="" disabled className="bg-[#0A0A0A]">Select Brand</option>
            {GRAPHIC_KITS_STRUCTURE.map(b => <option key={b.brand} value={b.brand} className="bg-[#0A0A0A]">{b.brand}</option>)}
          </select>
        </div>

        <div className="space-y-2">
          <label className="font-mono text-[10px] text-white/30 tracking-[0.2em] uppercase">Bike Model</label>
          <select value={selectedModel} onChange={(e) => setSelectedModel(e.target.value)} disabled={!selectedBrand} className="w-full bg-white/5 border border-white/5 rounded-xl py-4 px-6 text-white focus:border-wu-red/50 transition-all text-sm appearance-none cursor-pointer disabled:opacity-30" required>
            <option value="" disabled className="bg-[#0A0A0A]">Select Model</option>
            {(GRAPHIC_KITS_STRUCTURE.find(b => b.brand === selectedBrand)?.models || []).map(m => <option key={m} value={m} className="bg-[#0A0A0A]">{m}</option>)}
          </select>
        </div>
      </div>

      {parsedModels.length > 0 ? (
        <div className="space-y-6 pt-6 border-t border-white/5">
          <h3 className="font-display font-black text-white text-lg uppercase tracking-tight">Pricing & Variants</h3>
          <div className="space-y-4">
            {parsedModels.map((model: string) => (
              <div key={model} className="bg-white/[0.02] border border-white/5 rounded-2xl p-6 space-y-6">
                <p className="font-display font-bold text-wu-red text-xs uppercase tracking-widest">{model}</p>
                <div className="grid grid-cols-2 gap-8">
                  {['Standard', 'Premium'].map(q => (
                    <div key={q} className="space-y-4">
                      <p className="font-mono text-[9px] text-white/30 uppercase tracking-[0.2em] border-b border-white/5 pb-2">{q} Quality</p>
                      {['Matte', 'Glossy'].map(f => (
                        <div key={f} className="flex items-center gap-4">
                          <span className="w-12 text-[10px] font-mono text-white/20 uppercase">{f}</span>
                          <div className="relative flex-1">
                            <IndianRupee className="absolute left-4 top-1/2 -translate-y-1/2 text-white/10" size={12} />
                            <input type="number" value={pricingMatrix[model]?.[q]?.[f] || ''} onChange={e => updatePrice(model, q, f, e.target.value)} className="w-full bg-black/40 border border-white/5 rounded-lg py-2 pl-10 pr-4 text-white text-xs focus:border-[#E8161B]/30 transition-all" required />
                          </div>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <label className="font-mono text-[10px] text-white/30 uppercase tracking-widest">Starting Price (₹)</label>
          <div className="relative">
            <IndianRupee className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20" size={14} />
            <input name="price" type="number" defaultValue={kit.price} className="w-full bg-white/5 border border-white/5 rounded-xl py-4 pl-12 pr-6 text-white text-sm focus:border-wu-red/50 transition-all" required />
          </div>
        </div>
      )}

      <div className="space-y-2">
        <label className="font-mono text-[10px] text-white/30 uppercase tracking-widest">Quantity (Pieces)</label>
        <div className="relative">
          <Package className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20" size={14} />
          <input name="stock" type="number" defaultValue={kit.stock} className="w-full bg-white/5 border border-white/5 rounded-xl py-4 pl-12 pr-6 text-white text-sm focus:border-wu-red/50 transition-all" required />
        </div>
      </div>

      <div className="space-y-2">
        <label className="font-mono text-[10px] text-white/30 uppercase tracking-widest">Description</label>
        <textarea name="description" defaultValue={kit.description} rows={4} className="w-full bg-white/5 border border-white/5 rounded-xl py-4 px-6 text-white text-sm focus:border-wu-red/50 transition-all" />
      </div>

      <button type="submit" disabled={pending} className="w-full py-5 bg-wu-red text-white rounded-xl font-display font-black text-xs uppercase tracking-[0.2em] transition-all hover:bg-red-600">
        {pending ? 'Syncing...' : 'Save Changes'}
      </button>
    </form>
  );
}
