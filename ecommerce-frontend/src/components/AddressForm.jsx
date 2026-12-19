import { useEffect, useState } from 'react';
import { BriefcaseBusiness, Home, Loader2 } from 'lucide-react';
import { useToast } from '../context/ToastContext';

export const EMPTY_ADDRESS = {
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

const createFormValues = (address) => Object.fromEntries(
  Object.keys(EMPTY_ADDRESS).map((field) => [field, address?.[field] ?? EMPTY_ADDRESS[field]]),
);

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

export default function AddressForm({
  initialAddress = EMPTY_ADDRESS,
  onSubmit,
  onCancel,
  saving = false,
  submitLabel = 'Save address',
}) {
  const toast = useToast();
  const [form, setForm] = useState(() => createFormValues(initialAddress));
  const [errors, setErrors] = useState({});

  useEffect(() => {
    setForm(createFormValues(initialAddress));
    setErrors({});
  }, [initialAddress]);

  const changeField = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const submit = (event) => {
    event.preventDefault();
    const foundErrors = validate(form);
    setErrors(foundErrors);
    if (Object.keys(foundErrors).length) {
      toast.error('Fix the highlighted fields and try again.');
      return;
    }
    onSubmit(Object.fromEntries(
      Object.entries(form).map(([field, value]) => [field, value.trim()]),
    ));
  };

  return (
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
        {onCancel && <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={saving}>Cancel</button>}
        <button type="submit" className="btn btn-cta" disabled={saving}>
          {saving ? <><Loader2 size={16} className="spin" /> Saving…</> : submitLabel}
        </button>
      </div>
    </form>
  );
}
