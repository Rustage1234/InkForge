import React, { useState } from 'react';
import { useSanctum } from '@/lib/SanctumContext';
import { SHOP_ITEMS, RARITY_COLORS } from '@/lib/gameConfig';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Coins, ShoppingBag, Package, Zap, Clock, Shield, Star, CheckCircle2, Sparkles, Lock } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';

const TYPE_ICONS = {
  boost: <Zap className="w-3 h-3" />,
  consumable: <Clock className="w-3 h-3" />,
};

export default function Shop() {
  const { profile, purchaseItem, useItem: activateItem, useConsumable: consumeItem, pendingBoosts } = useSanctum();
  const [justBought, setJustBought] = useState(null);
  const [filter, setFilter] = useState('all');
  const [sort, setSort] = useState('category');

  const handleBuy = async (item) => {
    if ((profile?.currency || 0) < item.price) {
      toast.error('Not enough currency!');
      return;
    }
    const success = await purchaseItem(item);
    if (success) {
      setJustBought(item.id);
      setTimeout(() => setJustBought(null), 1500);
      toast.success(`Purchased ${item.name}!`);
    }
  };

  const handleUse = async (itemId, name) => {
    const shopItem = SHOP_ITEMS.find(s => s.id === itemId);
    if (shopItem?.type === 'consumable') {
      const result = await consumeItem(itemId);
      if (result?.success) toast.success(result.message || `${name} used!`);
      else toast.error(result?.message || 'Failed to use item.');
    } else {
      const success = await activateItem(itemId);
      if (success) toast.success(`${name} activated for your next session!`);
    }
  };

  const inventory = profile?.inventory?.filter(i => i.quantity > 0) || [];
  const activeBoostIds = (profile?.active_boosts || []).map(b => b.item_id);
  const pendingBoostIds = (pendingBoosts || []).map(b => b.item_id);
  const currency = profile?.currency || 0;

  const filtered = (() => {
    let items = filter === 'all' ? SHOP_ITEMS : SHOP_ITEMS.filter(i => i.category === filter);
    if (sort === 'price_asc') items = [...items].sort((a, b) => a.price - b.price);
    if (sort === 'price_desc') items = [...items].sort((a, b) => b.price - a.price);
    if (sort === 'rarity') {
      const order = { common: 0, epic: 1, legendary: 2 };
      items = [...items].sort((a, b) => order[b.rarity] - order[a.rarity]);
    }
    if (sort === 'category') {
      const order = { xp: 0, time: 1, focus: 2 };
      items = [...items].sort((a, b) => (order[a.category] ?? 9) - (order[b.category] ?? 9));
    }
    return items;
  })();

  return (
    <div className="p-6 lg:p-10 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <ShoppingBag className="w-6 h-6 text-sanctum-gold" /> The Sanctum Shop
          </h1>
          <p className="text-sm text-muted-foreground mt-1">Spend your currency on boosts and consumables to supercharge your sessions.</p>
        </div>
        <div className="flex items-center gap-3">
          {activeBoostIds.length > 0 && (
            <div className="flex items-center gap-1.5 bg-sanctum-purple/10 border border-sanctum-purple/30 rounded-lg px-3 py-2">
              <Shield className="w-3.5 h-3.5 text-sanctum-purple" />
              <span className="text-xs text-sanctum-purple font-medium">{activeBoostIds.length} active boost{activeBoostIds.length > 1 ? 's' : ''}</span>
            </div>
          )}
          <div className="flex items-center gap-2 bg-sanctum-gold/10 border border-sanctum-gold/30 rounded-lg px-4 py-2">
            <Coins className="w-4 h-4 text-sanctum-gold" />
            <span className="font-mono font-bold text-sanctum-gold">{currency.toLocaleString()} ¤</span>
          </div>
        </div>
      </div>

      {/* Active Boosts Banner */}
      <AnimatePresence>
        {activeBoostIds.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="mb-6 p-4 bg-sanctum-purple/10 border border-sanctum-purple/30 rounded-xl flex flex-wrap gap-3 items-center"
          >
            <Shield className="w-4 h-4 text-sanctum-purple flex-shrink-0" />
            <span className="text-sm font-medium text-sanctum-purple">Active boosts ready for your next session:</span>
            <div className="flex flex-wrap gap-2">
              {(profile?.active_boosts || []).map(b => {
                const item = SHOP_ITEMS.find(s => s.id === b.item_id);
                return (
                  <span key={b.item_id} className="inline-flex items-center gap-1.5 bg-sanctum-purple/20 text-sanctum-purple text-xs px-2.5 py-1 rounded-full font-medium">
                    {item?.emoji} {b.name}
                  </span>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2 mb-6">
        <div className="flex gap-2 flex-wrap">
          {[
            { key: 'all', label: '✦ All' },
            { key: 'xp', label: '⚡ XP' },
            { key: 'time', label: '⏱️ Time' },
            { key: 'focus', label: '🛡️ Focus' },
          ].map(f => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                filter === f.key
                  ? 'bg-sanctum-green/20 text-sanctum-green border border-sanctum-green/30'
                  : 'bg-muted text-muted-foreground hover:text-foreground border border-transparent'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="flex gap-2 ml-auto">
          <span className="text-xs text-muted-foreground self-center">Sort:</span>
          {[
            { key: 'category', label: 'Category' },
            { key: 'price_asc', label: 'Price ↑' },
            { key: 'price_desc', label: 'Price ↓' },
            { key: 'rarity', label: 'Rarity' },
          ].map(s => (
            <button
              key={s.key}
              onClick={() => setSort(s.key)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                sort === s.key
                  ? 'bg-sanctum-blue/20 text-sanctum-blue border border-sanctum-blue/30'
                  : 'bg-muted text-muted-foreground hover:text-foreground border border-transparent'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Shop Items Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 mb-12">
        <AnimatePresence>
          {filtered.map((item, i) => {
            const rarity = RARITY_COLORS[item.rarity];
            const canAfford = currency >= item.price;
            const isBought = justBought === item.id;
            const isActiveBoost = activeBoostIds.includes(item.id);
              const isPendingBoost = pendingBoostIds.includes(item.id);
            const ownedQty = inventory.find(inv => inv.item_id === item.id)?.quantity || 0;
            const isLegendary = item.rarity === 'legendary';

            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
                layout
              >
                <Card className={`relative bg-card border p-5 flex flex-col gap-3 h-full transition-all duration-200 hover:shadow-lg hover:-translate-y-0.5 ${rarity.border} ${isActiveBoost ? 'ring-1 ring-sanctum-purple/40' : ''} ${isLegendary ? 'glow-gold' : ''}`}>
                  {/* Rarity shimmer for legendary */}
                  {isLegendary && (
                    <div className="absolute inset-0 rounded-lg bg-gradient-to-br from-sanctum-gold/5 via-transparent to-sanctum-purple/5 pointer-events-none" />
                  )}

                  {/* Active indicator */}
                  {isActiveBoost && (
                    <div className="absolute top-3 right-3">
                      <span className="flex items-center gap-1 text-[10px] text-sanctum-purple bg-sanctum-purple/15 px-2 py-0.5 rounded-full border border-sanctum-purple/30 font-medium">
                        <CheckCircle2 className="w-2.5 h-2.5" /> Active
                      </span>
                    </div>
                  )}
                  {!isActiveBoost && isPendingBoost && (
                    <div className="absolute top-3 right-3">
                      <span className="text-[10px] text-sanctum-gold bg-sanctum-gold/10 px-2 py-0.5 rounded-full border border-sanctum-gold/30 font-medium">⏳ Queued</span>
                    </div>
                  )}

                  {/* Owned badge */}
                  {ownedQty > 0 && !isActiveBoost && (
                    <div className="absolute top-3 right-3">
                      <span className="text-[10px] text-sanctum-green bg-sanctum-green/10 px-2 py-0.5 rounded-full border border-sanctum-green/30 font-medium">×{ownedQty} owned</span>
                    </div>
                  )}

                  <div className="flex items-start gap-3">
                    <div className={`text-2xl w-11 h-11 flex items-center justify-center rounded-xl ${rarity.bg} border ${rarity.border} flex-shrink-0`}>
                      {item.emoji}
                    </div>
                    <div className="flex-1 min-w-0 pr-12">
                      <h3 className="font-semibold text-foreground text-sm leading-tight">{item.name}</h3>
                      <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                        <Badge variant="outline" className={`${rarity.text} ${rarity.border} text-[10px] px-1.5 py-0 capitalize`}>
                          {item.rarity === 'legendary' ? '★ ' : ''}{item.rarity}
                        </Badge>
                        <span className={`inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded ${
                          item.type === 'boost' ? 'bg-sanctum-purple/10 text-sanctum-purple' : 'bg-sanctum-blue/10 text-sanctum-blue'
                        }`}>
                          {TYPE_ICONS[item.type]}
                          <span className="capitalize">{item.type}</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-muted-foreground leading-relaxed flex-1">{item.description}</p>

                  <div className="flex items-center justify-between pt-2 border-t border-border mt-auto">
                    <div className="flex items-center gap-1.5">
                      <Coins className="w-3.5 h-3.5 text-sanctum-gold" />
                      <span className={`font-mono font-bold text-sm ${canAfford ? 'text-sanctum-gold' : 'text-muted-foreground'}`}>{item.price.toLocaleString()}</span>
                    </div>
                    <Button
                      size="sm"
                      onClick={() => handleBuy(item)}
                      disabled={!canAfford || isBought}
                      className={`text-xs h-7 px-3 transition-all ${
                        isBought
                          ? 'bg-sanctum-green text-white'
                          : canAfford
                          ? 'bg-sanctum-green hover:bg-sanctum-green/90 text-white shadow-sm'
                          : 'bg-muted text-muted-foreground cursor-not-allowed opacity-60'
                      }`}
                    >
                      {isBought ? '✓ Bought!' : canAfford ? 'Buy' : <span className="flex items-center gap-1"><Lock className="w-3 h-3" />{(item.price - currency).toLocaleString()} ¤</span>}
                    </Button>
                  </div>
                </Card>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Inventory */}
      <div>
        <h2 className="text-lg font-bold text-foreground mb-4 flex items-center gap-2">
          <Package className="w-5 h-5 text-sanctum-purple" /> Inventory
          {inventory.length > 0 && (
            <span className="text-xs text-muted-foreground font-normal ml-1">({inventory.length} item type{inventory.length !== 1 ? 's' : ''})</span>
          )}
        </h2>
        {inventory.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground border border-dashed border-border rounded-xl">
            <ShoppingBag className="w-10 h-10 mx-auto mb-3 opacity-20" />
            <p className="text-sm">Your inventory is empty.</p>
            <p className="text-xs mt-1 opacity-60">Buy something from the shop above!</p>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {inventory.map(item => {
              const shopItem = SHOP_ITEMS.find(s => s.id === item.item_id);
              const rarity = shopItem ? RARITY_COLORS[shopItem.rarity] : RARITY_COLORS.common;
              const isActive = activeBoostIds.includes(item.item_id);
              return (
                <motion.div key={item.item_id} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                  <Card className={`bg-card border p-4 flex items-center justify-between gap-3 ${isActive ? 'border-sanctum-purple/40' : 'border-border'}`}>
                    <div className="flex items-center gap-3">
                      <div className={`text-xl w-9 h-9 flex items-center justify-center rounded-lg border ${rarity.border} ${rarity.bg}`}>
                        {shopItem?.emoji || '📦'}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-foreground">{item.name}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <p className="text-xs text-muted-foreground">×{item.quantity}</p>
                          {isActive && <span className="text-[10px] text-sanctum-purple font-medium">● Active</span>}
                        </div>
                      </div>
                    </div>
                    {shopItem?.type === 'consumable' && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleUse(item.item_id, item.name)}
                        className="border-sanctum-blue/40 text-sanctum-blue hover:bg-sanctum-blue/10 text-xs h-7 px-3 flex-shrink-0"
                      >
                        <Zap className="w-3 h-3 mr-1" /> Use
                      </Button>
                    )}
                    {shopItem?.type === 'boost' && !isActive && !pendingBoostIds.includes(item.item_id) && (
                       <Button
                         size="sm"
                         variant="outline"
                         onClick={() => handleUse(item.item_id, item.name)}
                         className="border-sanctum-purple/40 text-sanctum-purple hover:bg-sanctum-purple/10 text-xs h-7 px-3 flex-shrink-0"
                       >
                         <Star className="w-3 h-3 mr-1" /> Activate
                       </Button>
                     )}
                    {shopItem?.type === 'boost' && !isActive && pendingBoostIds.includes(item.item_id) && (
                       <div className="flex items-center gap-1 text-xs text-sanctum-gold bg-sanctum-gold/10 px-2 py-1 rounded-lg border border-sanctum-gold/30 flex-shrink-0">
                         ⏳ Next session
                       </div>
                     )}
                    {isActive && (
                       <div className="flex items-center gap-1 text-xs text-sanctum-purple bg-sanctum-purple/10 px-2 py-1 rounded-lg border border-sanctum-purple/30 flex-shrink-0">
                         <CheckCircle2 className="w-3 h-3" /> Ready
                       </div>
                     )}
                  </Card>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}