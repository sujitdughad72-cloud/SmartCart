import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, BriefcaseBusiness, Home, Loader2, MapPin, Pencil, Plus, Trash2 } from 'lucide-react';
import * as addressApi from '../services/addressService';
import { ADDRESS_SELECTION_STORAGE_KEY } from '../services/addressService';
import { useToast } from '../context/ToastContext';
import { errorMessage } from '../utils/format';

const EMPTY_ADDRESS = {
  fullName: '',
  phoneNumber: '',
  houseNumber: '',
  street: '',
  landmark: '',
  city: '',
  state: '',
  pincode: '',
  addressType: 'Home',
};

const FIELDS = [
  ['fullName', 'Full name', 'text', 'name'],
  ['phoneNumber', 'Mobile number', 'tel', 'tel'],
  ['houseNumber', 'House / flat number', 'text', 'address-line1'],
  ['street', 'Street / area', 'text', 'address-line2'],
  ['landmark', 'Landmark', 'text', 'address-line3'],
  ['city', 'City', 'text', 'address-level2'],
  ['state', 'State', 'text', 'address-level1'],
  ['pincode', 'PIN code', 'text', 'postal-code'],
];

function validate(address) {
  const errors = {};
  for (const [field, label] of FIELDS) {
    if (!address[field].trim()) errors[field] = `Enter ${label.toLowerCase()}.`;
  }
  const phone = address.phoneNumber.replace(/[\s()-]/g, '');
  if (address.phoneNumber.trim() && !/^(?:\+?91)?[6-9]\d{9}$/.test(phone))
    errors.phoneNumber = 'Enter a valid 10-digit Indian mobile number.';
  if (address.pincode.trim() && !/^\d{6}$/.test(address.pincode.trim()))
    errors.pincode = 'Enter a valid 6-digit PIN code.';
  return errors;
}

function AddressField({ field, label, type, autoComplete, value, error, onChange }) {
  const numeric = field === 'pincode';
  return (
    <label className={`field ${error ? 'invalid' : ''}`} htmlFor={`address-${field}`}>
      <span>{label}</span>
      <input
        id={`address-${field}`}
        type={type}
        autoComplete={autoComplete}
        inputMode={numeric ? 'numeric' : undefined}
        maxLength={numeric ? 6 : field === 'phoneNumber' ? 14 : 120}
        value={value}
        onChange={onChange}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `address-${field}-error` : undefined}
      />
      {error && <small id={`address-${field}-error`} role="alert">{error}</small>}
    </label>
  );
}

function selectedAddressId() {
  try {
    return localStorage.getItem(ADDRESS_SELECTION_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export default function ManageAddresses() {
  const toast = useToast();
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [form, setForm] = useState(EMPTY_ADDRESS);
  const [errors, setErrors] = useState({});
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [confirmingAddress, setConfirmingAddress] = useState(null);
  const [selectedId, setSelectedId] = useState(selectedAddressId);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const list = await addressApi.getAddresses();
      setAddresses(list);
      setLoadError('');
      return true;
    } catch (error) {
      setLoadError(errorMessage(error, 'Could not load your saved addresses.'));
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  useEffect(() => {
    if (!loading && !loadError && selectedId && !addresses.some((address) => String(address.id) === selectedId)) {
      setSelectedId('');
      try { localStorage.removeItem(ADDRESS_SELECTION_STORAGE_KEY); } catch { /* storage is optional */ }
    }
  }, [addresses, loadError, loading, selectedId]);

  const changeField = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const resetForm = () => {
    setForm(EMPTY_ADDRESS);
    setErrors({});
    setEditingId(null);
  };

  const beginEdit = (address) => {
    setForm(Object.fromEntries(
      Object.keys(EMPTY_ADDRESS).map((field) => [field, address[field] ?? EMPTY_ADDRESS[field]]),
    ));
    setErrors({});
    setEditingId(address.id);
    document.getElementById('address-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const submit = async (event) => {
    event.preventDefault();
    const foundErrors = validate(form);
    setErrors(foundErrors);
    if (Object.keys(foundErrors).length) {
      toast.error('Fix the highlighted fields and try again.');
      return;
    }

    const payload = Object.fromEntries(
      Object.entries(form).map(([field, value]) => [field, value.trim()]),
    );
    setSaving(true);
    try {
      if (editingId !== null) {
        await addressApi.updateAddress(editingId, payload);
        toast.success('Address updated.');
      } else {
        await addressApi.addAddress(payload);
        toast.success('Address saved.');
      }
      resetForm();
      await refresh();
    } catch (error) {
      toast.error(errorMessage(error, 'The address could not be saved.'));
    } finally {
      setSaving(false);
    }
  };

  const chooseAddress = (id) => {
    const nextId = String(id);
    setSelectedId(nextId);
    try { localStorage.setItem(ADDRESS_SELECTION_STORAGE_KEY, nextId); } catch { /* storage is optional */ }
    toast.success('Delivery address selected.');
  };

  const confirmDelete = async () => {
    if (!confirmingAddress) return;
    const address = confirmingAddress;
    setDeletingId(address.id);
    try {
      await addressApi.deleteAddress(address.id);
      if (String(address.id) === selectedId) {
        setSelectedId('');
        try { localStorage.removeItem(ADDRESS_SELECTION_STORAGE_KEY); } catch { /* storage is optional */ }
      }
      if (editingId === address.id) resetForm();
      setConfirmingAddress(null);
      toast.success('Address deleted.');
      await refresh();
    } catch (error) {
      toast.error(errorMessage(error, 'The address could not be deleted.'));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <main className="container section address-page">
      <Link to="/cart" className="back-link"><ArrowLeft size={16} /> Back to cart</Link>
      <div className="address-page-heading">
        <div>
          <h1 className="page-title">Manage addresses</h1>
          <p className="muted">Save and choose where you’d like your order delivered.</p>
        </div>
        <a className="btn btn-secondary" href="#address-form"><Plus size={17} /> Add address</a>
      </div>

      <section id="address-form" className="address-form-section">
        <h2>{editingId === null ? 'Add a new address' : 'Edit address'}</h2>
        <form className="card form address-form" onSubmit={submit} noValidate>
          <div className="form-grid">
            {FIELDS.map(([field, label, type, autoComplete]) => (
              <AddressField
                key={field}
                field={field}
                label={label}
                type={type}
                autoComplete={autoComplete}
                value={form[field]}
                error={errors[field]}
                onChange={changeField(field)}
              />
            ))}
          </div>
          <fieldset className="address-type-field">
            <legend>Address type</legend>
            <div className="address-type-options">
              {['Home', 'Work'].map((type) => {
                const Icon = type === 'Home' ? Home : BriefcaseBusiness;
                return (
                  <label key={type} className={`address-type-option ${form.addressType === type ? 'active' : ''}`}>
                    <input
                      type="radio"
                      name="addressType"
                      value={type}
                      checked={form.addressType === type}
                      onChange={changeField('addressType')}
                    />
                    <Icon size={18} /> {type}
                  </label>
                );
              })}
            </div>
          </fieldset>
          <div className="form-actions">
            {editingId !== null && <button type="button" className="btn btn-secondary" onClick={resetForm} disabled={saving}>Cancel</button>}
            <button type="submit" className="btn btn-cta" disabled={saving}>
              {saving ? <><Loader2 size={16} className="spin" /> Saving…</> : editingId === null ? 'Save address' : 'Update address'}
            </button>
          </div>
        </form>
      </section>

      <section className="saved-addresses" aria-labelledby="saved-addresses-title">
        <div className="saved-addresses-heading">
          <h2 id="saved-addresses-title">Saved addresses</h2>
          {!loading && !loadError && <span className="muted">{addresses.length} {addresses.length === 1 ? 'address' : 'addresses'}</span>}
        </div>
        {loading ? (
          <div className="card address-loading"><Loader2 className="spin" size={22} /> Loading addresses…</div>
        ) : loadError ? (
          <div className="card address-load-error" role="alert">
            <p>{loadError}</p>
            <button className="btn btn-secondary" onClick={refresh}>Try again</button>
          </div>
        ) : addresses.length === 0 ? (
          <div className="card address-empty">
            <MapPin size={30} />
            <h3>No saved addresses yet</h3>
            <p>Add an address above to use it for delivery.</p>
          </div>
        ) : (
          <div className="address-grid">
            {addresses.map((address) => {
              const isSelected = String(address.id) === selectedId;
              const TypeIcon = address.addressType === 'Work' ? BriefcaseBusiness : Home;
              const deleting = deletingId === address.id;
              return (
                <article key={address.id} className={`card address-card ${isSelected ? 'selected' : ''} ${deleting ? 'is-busy' : ''}`}>
                  <div className="address-card-heading">
                    <span className="address-type-badge"><TypeIcon size={15} /> {address.addressType}</span>
                    {isSelected && <span className="selected-badge">Delivery address</span>}
                  </div>
                  <h3>{address.fullName}</h3>
                  <p>{address.houseNumber}, {address.street}</p>
                  {address.landmark && <p>Near {address.landmark}</p>}
                  <p>{address.city}, {address.state} {address.pincode}</p>
                  <p className="address-phone">Mobile: {address.phoneNumber}</p>
                  <div className="address-card-actions">
                    {!isSelected && (
                      <button className="btn btn-secondary btn-address-select" onClick={() => chooseAddress(address.id)} disabled={deleting}>
                        Use for delivery
                      </button>
                    )}
                    <button className="link-btn" onClick={() => beginEdit(address)} disabled={deleting}>
                      <Pencil size={15} /> Edit
                    </button>
                    <button className="link-btn danger" onClick={() => setConfirmingAddress(address)} disabled={deleting}>
                      <Trash2 size={15} /> Delete
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {confirmingAddress && (
        <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget && deletingId === null) setConfirmingAddress(null);
        }}>
          <section className="card confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="delete-address-title">
            <h2 id="delete-address-title">Delete this address?</h2>
            <p>This will permanently remove the address for {confirmingAddress.fullName}.</p>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setConfirmingAddress(null)} disabled={deletingId !== null}>Cancel</button>
              <button className="btn btn-danger" onClick={confirmDelete} disabled={deletingId !== null}>
                {deletingId !== null ? <><Loader2 size={16} className="spin" /> Deleting…</> : 'Delete address'}
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
