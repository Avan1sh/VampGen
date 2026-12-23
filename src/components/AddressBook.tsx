import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Star, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { api, type AddressInput, type SavedAddress } from '@/lib/api';

const inputClass =
  'w-full bg-void border border-white/15 rounded-md px-4 py-3 font-inter text-sm text-ghost placeholder:text-smoke focus:outline-none focus:border-blood/60 transition-colors';

const EMPTY: AddressInput = {
  fullName: '',
  line1: '',
  line2: '',
  city: '',
  state: '',
  postalCode: '',
  country: '',
  phone: '',
};

export default function AddressBook() {
  const qc = useQueryClient();
  const [adding, setAdding] = useState(false);

  const { data, isLoading } = useQuery({ queryKey: ['addresses'], queryFn: () => api.addresses() });
  const invalidate = () => qc.invalidateQueries({ queryKey: ['addresses'] });
  const onError = (e: Error) => toast.error(e.message);

  const remove = useMutation({
    mutationFn: (id: string) => api.deleteAddress(id),
    onSuccess: () => {
      toast.success('Address removed');
      invalidate();
    },
    onError,
  });

  const promote = useMutation({
    mutationFn: (id: string) => api.setDefaultAddress(id),
    onSuccess: () => {
      toast.success('Default address updated');
      invalidate();
    },
    onError,
  });

  const addresses = data?.items ?? [];

  return (
    <section>
      <div className="flex items-center justify-between mb-5">
        <h2 className="font-cinzel text-2xl text-ghost">Address book</h2>
        {!adding && (
          <button
            onClick={() => setAdding(true)}
            className="inline-flex items-center gap-2 border border-blood/40 text-ember px-4 py-2 rounded-full text-xs font-inter uppercase tracking-[0.15em] hover:bg-blood hover:text-white hover:border-blood transition-all duration-400"
          >
            <Plus className="w-3.5 h-3.5" /> Add
          </button>
        )}
      </div>

      {adding && (
        <div className="mb-6">
          <AddressForm
            onCancel={() => setAdding(false)}
            onSaved={() => {
              setAdding(false);
              invalidate();
            }}
          />
        </div>
      )}

      {isLoading ? (
        <div className="space-y-3">
          {[0, 1].map((i) => (
            <div key={i} className="h-28 bg-white/[0.06] border border-white/10 rounded-lg animate-pulse" />
          ))}
        </div>
      ) : addresses.length === 0 && !adding ? (
        <p className="font-inter text-sm text-mist border border-white/10 rounded-lg p-6 text-center">
          No saved addresses yet. Add one to check out faster.
        </p>
      ) : (
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {addresses.map((a) => (
            <AddressCard
              key={a.id}
              address={a}
              onDelete={() => remove.mutate(a.id)}
              onMakeDefault={() => promote.mutate(a.id)}
              busy={remove.isPending || promote.isPending}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

function AddressCard({
  address: a,
  onDelete,
  onMakeDefault,
  busy,
}: {
  address: SavedAddress;
  onDelete: () => void;
  onMakeDefault: () => void;
  busy: boolean;
}) {
  return (
    <li className="group relative border border-white/10 rounded-lg p-5 bg-crypt">
      {a.isDefault && (
        <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.15em] text-ember border border-blood/40 rounded-full px-2 py-0.5 mb-2">
          <Star className="w-3 h-3 fill-blood text-blood" /> Default
        </span>
      )}

      <p className="font-inter text-sm text-ghost">{a.fullName}</p>
      <address className="mt-1 font-inter text-xs text-white/50 not-italic leading-relaxed">
        {a.line1}
        {a.line2 ? `, ${a.line2}` : ''}
        <br />
        {a.city}, {a.state} {a.postalCode}
        <br />
        {a.country}
        {a.phone ? (
          <>
            <br />
            {a.phone}
          </>
        ) : null}
      </address>

      <div className="mt-3 flex items-center gap-3 can-hover:opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
        {!a.isDefault && (
          <button
            onClick={onMakeDefault}
            disabled={busy}
            className="font-inter text-[11px] uppercase tracking-[0.1em] text-mist hover:text-ghost transition-colors disabled:opacity-50"
          >
            Make default
          </button>
        )}
        <button
          onClick={onDelete}
          disabled={busy}
          aria-label="Delete address"
          className="inline-flex items-center gap-1 font-inter text-[11px] uppercase tracking-[0.1em] text-mist hover:text-blood transition-colors disabled:opacity-50"
        >
          <Trash2 className="w-3.5 h-3.5" /> Remove
        </button>
      </div>
    </li>
  );
}

function AddressForm({ onSaved, onCancel }: { onSaved: () => void; onCancel: () => void }) {
  const [f, setF] = useState<AddressInput>(EMPTY);
  const set = (k: keyof AddressInput) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setF((prev) => ({ ...prev, [k]: e.target.value }));

  const save = useMutation({
    mutationFn: () => api.createAddress(f),
    onSuccess: () => {
      toast.success('Address saved');
      onSaved();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
      className="border border-white/10 rounded-lg p-5 bg-crypt space-y-3"
    >
      <div className="flex items-center justify-between">
        <h3 className="font-cinzel text-lg text-ghost">New address</h3>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Cancel"
          className="p-1.5 rounded-full text-mist hover:text-ghost hover:bg-white/5 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <input className={inputClass} placeholder="Full name" value={f.fullName} onChange={set('fullName')} required autoComplete="name" />
      <input className={inputClass} placeholder="Address" value={f.line1} onChange={set('line1')} required autoComplete="address-line1" />
      <input className={inputClass} placeholder="Apartment, suite (optional)" value={f.line2 ?? ''} onChange={set('line2')} autoComplete="address-line2" />
      <div className="grid grid-cols-2 gap-3">
        <input className={inputClass} placeholder="City" value={f.city} onChange={set('city')} required />
        <input className={inputClass} placeholder="State / Province" value={f.state} onChange={set('state')} required />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <input className={inputClass} placeholder="Postal code" value={f.postalCode} onChange={set('postalCode')} required />
        <input className={inputClass} placeholder="Country" value={f.country} onChange={set('country')} required />
      </div>
      <input className={inputClass} placeholder="Phone (optional)" value={f.phone ?? ''} onChange={set('phone')} autoComplete="tel" />

      <label className="flex items-center gap-2 font-inter text-xs text-mist">
        <input
          type="checkbox"
          checked={Boolean(f.isDefault)}
          onChange={(e) => setF((p) => ({ ...p, isDefault: e.target.checked }))}
          className="accent-blood"
        />
        Make this my default address
      </label>

      <button
        type="submit"
        disabled={save.isPending}
        className="w-full bg-blood text-white rounded-full py-3 font-inter text-sm uppercase tracking-[0.15em] hover:bg-dark-blood transition-all duration-300 disabled:opacity-50"
      >
        {save.isPending ? 'Saving…' : 'Save address'}
      </button>
    </form>
  );
}
