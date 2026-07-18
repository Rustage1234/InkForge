import React, { useState } from 'react';
import { useSanctum } from '@/lib/SanctumContext';
import { SHOP_ITEMS, RARITY_COLORS } from '@/lib/gameConfig';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Package, Star, CheckCircle2, ShoppingBag, Filter, ArrowUpDown, Zap } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { Link } from 'react-router-dom';
import { userStorage } from '@/lib/userStorage';

const SORT_OPTIONS = [
  { key: 'name', label: 'Name' },
  { key: 'rarity', label: 'Rarity' },
  { key: 'quantity', label: 'Quantity' },
];

const FILTER_OPTIONS = [
  { key: 'all', label: 'All' },
  { key: 'boost', label: 'Boosts' },
  { key: 'consumable', label: 'Consumables' },
];

export default function Inventory() {
  const { profile, useItem: activateItem, useConsumable: activateConsumable, pendingBoosts } = useSanctum();
  const [sort, setSort] = useState('name');
  const [filter, setFilter] = useState('all');

  const inventory = profile?.inventory?.filter(i => i.quantity > 0) || [];
  const activeBoostIds = (profile?.active_boosts || []).map(b => b.item_id);
  const pendingBoostIds = (pendingBoosts || []).map(b => b.item_id);

  const handleUse = async (itemId, name) => {
    const success = await activateItem(itemId);
    if (success) toast.success(`${name} activated for your next session!`);
    else toast.error('Could not activate item.');
  };

  const handleUseConsumable = async (itemId) => {
    const result = await activateConsumable(itemId);
    if (result.success) toast.success(result.message);
    else toast.error(result.message);
  };

  const enriched = inventory
    .map(inv => {
      const shopItem = SHOP_ITEMS.find(s => s.id === inv.item_id);
      return { ...inv, shopItem };
    })
    .filter(inv => {
      if (!inv.shopItem) return true;
      if (filter === 'all') return true;
      return inv.shopItem.type === filter;
    })
    .sort((a, b) => {
      if (sort === 'name') return (a.name || '').localeCompare(b.name || '');
      if (sort === 'quantity') return b.quantity - a.quantity;
      if (sort === 'rarity') {
        const order = { legendary: 0, epic: 1, common: 2 };
        return (order[a.shopItem?.rarity] ?? 3) - (order[b.shopItem?.rarity] ?? 3);
      }
      return 0;
    });

  return (
    <div className="p-6 lg:p-10 max-w-5xl">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Package className="w-6 h-6 text-sanctum-purple" /> Inventory
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage and use items you've collected. Items are obtained from the{' '}
            <Link to="/Shop" className="text-sanctum-gold underline underline-offset-2">Shop</Link>.
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground bg-card border border-border rounded-lg px-4 py-2">
          <Package className="w-4 h-4" />
          <span>{inventory.length} item{inventory.length !== 1 ? 's' : ''}</span>
        </div>
      </div>

      {/* Active Boosts Banner */}
      {activeBoostIds.length > 0 && (
        <div className="mb-6 p-4 bg-sanctum-purple/10 border border-sanctum-purple/30 rounded-xl flex flex-wrap gap-3 items-center">
          <Star className="w-4 h-4 text-sanctum-purple flex-shrink-0" />
          <span className="text-sm font-medium text-sanctum-purple">Active for next session:</span>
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
        </div>
      )}

      {/* Filters & Sort */}
      {inventory.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 mb-6">
          <div className="flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-muted-foreground" />
            <div className="flex gap-1">
              {FILTER_OPTIONS.map(f => (
                <button
                  key={f.key}
                  onClick={() => setFilter(f.key)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                    filter === f.key
                      ? 'bg-sanctum-purple/20 text-sanctum-purple border border-sanctum-purple/30'
                      : 'bg-muted text-muted-foreground hover:text-foreground border border-transparent'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-1.5 ml-auto">
            <ArrowUpDown className="w-3.5 h-3.5 text-muted-foreground" />
            <div className="flex gap-1">
              {SORT_OPTIONS.map(s => (
                <button
                  key={s.key}
                  onClick={() => setSort(s.key)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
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
        </div>
      )}

      {/* Inventory Grid */}
      {enriched.length === 0 ? (
        <div className="text-center py-20 border border-dashed border-border rounded-xl text-muted-foreground">
          <ShoppingBag className="w-12 h-12 mx-auto mb-4 opacity-20" />
          <p className="text-sm font-medium">
            {inventory.length === 0 ? 'Your inventory is empty.' : 'No items match this filter.'}
          </p>
          {inventory.length === 0 && (
            <p className="text-xs mt-2 opacity-60">
              Visit the <Link to="/Shop" className="text-sanctum-gold underline underline-offset-2">Shop</Link> to get started.
            </p>
          )}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence>
            {enriched.map((inv, i) => {
              const shopItem = inv.shopItem;
              const rarity = shopItem ? RARITY_COLORS[shopItem.rarity] : RARITY_COLORS.common;
              const isActive = activeBoostIds.includes(inv.item_id);
              const isBoost = shopItem?.type === 'boost';
                const isPending = pendingBoostIds.includes(inv.item_id);

              return (
                <motion.div
                  key={inv.item_id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ delay: i * 0.04 }}
                  layout
                >
                  <Card className={`bg-card border p-4 flex flex-col gap-3 h-full transition-all ${
                    isActive ? 'border-sanctum-purple/40 ring-1 ring-sanctum-purple/20' : rarity.border
                  }`}>
                    {/* Item header */}
                    <div className="flex items-start gap-3">
                      <div className={`text-2xl w-11 h-11 flex items-center justify-center rounded-xl border flex-shrink-0 ${rarity.bg} ${rarity.border}`}>
                        {shopItem?.emoji || '📦'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-sm font-semibold text-foreground">{inv.name}</p>
                          {shopItem && (
                            <Badge variant="outline" className={`${rarity.text} ${rarity.border} text-[10px] px-1.5 py-0 capitalize`}>
                              {shopItem.rarity}
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs text-muted-foreground font-mono">×{inv.quantity}</span>
                          {shopItem?.type && (
                            <span className={`text-[10px] px-1.5 py-0.5 rounded capitalize ${
                              isBoost ? 'bg-sanctum-purple/10 text-sanctum-purple' : 'bg-sanctum-blue/10 text-sanctum-blue'
                            }`}>
                              {shopItem.type}
                            </span>
                          )}
                          {isActive && (
                            <span className="text-[10px] text-sanctum-green font-medium flex items-center gap-0.5">
                              <CheckCircle2 className="w-2.5 h-2.5" /> Active this session
                            </span>
                          )}
                          {!isActive && isPending && (
                            <span className="text-[10px] text-sanctum-gold font-medium">⏳ Queued for next session</span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Description */}
                    {shopItem?.description && (
                      <p className="text-xs text-muted-foreground leading-relaxed flex-1">{shopItem.description}</p>
                    )}

                    {/* Action */}
                    <div className="mt-auto pt-2 border-t border-border">
                      {isBoost && !isActive && !isPending && (
                         <Button
                           size="sm"
                           className="w-full text-xs h-8 bg-sanctum-purple/20 text-sanctum-purple hover:bg-sanctum-purple/30 border border-sanctum-purple/30"
                           onClick={() => handleUse(inv.item_id, inv.name)}
                         >
                           <Star className="w-3 h-3 mr-1.5" /> Schedule for Next Session
                         </Button>
                       )}
                       {isBoost && !isActive && isPending && (
                         <div className="text-center text-xs text-sanctum-gold font-medium py-1 flex items-center justify-center gap-1">
                           ⏳ Will activate at next session start
                         </div>
                       )}
                       {isBoost && isActive && (
                         <div className="text-center text-xs text-sanctum-purple font-medium py-1 flex items-center justify-center gap-1">
                           <CheckCircle2 className="w-3.5 h-3.5" /> Active this session
                         </div>
                       )}
                      {shopItem?.type === 'consumable' && shopItem?.id !== 'ai_assist' && (
                        <Button
                          size="sm"
                          className="w-full text-xs h-8 bg-sanctum-blue/20 text-sanctum-blue hover:bg-sanctum-blue/30 border border-sanctum-blue/30"
                          onClick={() => handleUseConsumable(inv.item_id)}
                        >
                          <Zap className="w-3 h-3 mr-1.5" /> Use
                        </Button>
                      )}
                      {shopItem?.id === 'ai_assist' && (() => {
                        const usesKey = 'ai_assist_uses';
                        const cooldownKey = 'ai_assist_last_use';
                        const usesLeft = 5 - parseInt(userStorage.getItem(usesKey) || '0', 10);
                        const lastUse = parseInt(userStorage.getItem(cooldownKey) || '0', 10);
                        const cooldownLeft = lastUse ? Math.max(0, 30 - Math.floor((Date.now() - lastUse) / 60000)) : 0;
                        return (
                          <p className="text-center text-xs text-muted-foreground py-1">
                            {usesLeft} use{usesLeft !== 1 ? 's' : ''} remaining
                            {cooldownLeft > 0 ? ` · ${cooldownLeft}min cooldown` : ''}
                          </p>
                        );
                      })()}
                    </div>
                  </Card>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}