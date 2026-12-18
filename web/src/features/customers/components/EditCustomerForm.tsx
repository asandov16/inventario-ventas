import { useState } from 'react';

import { GUIDE_TARGETS } from '@/shared/domain/guideTargets';
import { formatPhone, formatPhoneInput, toE164 } from '@/shared/domain/phone';
import { Banner } from '@/shared/ui/Banner';
import { BusyButton } from '@/shared/ui/BusyButton';
import { Button } from '@/shared/ui/Button';
import { TextField } from '@/shared/ui/TextField';

import { validateNewCustomer } from '../domain/customer';
import { useEditCustomer } from '../hooks/useEditCustomer';
import { CUSTOMERS_MESSAGES } from '../messages.es';
import styles from './CustomerPicker.module.css';

export interface EditableCustomer {
  id: string;
  name: string;
  phoneE164: string;
  whatsappOptIn: boolean;
}

interface EditCustomerFormProps {
  customer: EditableCustomer;
  onDone: () => void;
}

/**
 * "Editar cliente" (plan D4): corrects the name, the phone (the common typo) and the
 * WhatsApp consent, from a sale or an account. The database refuses a phone that
 * another customer already has (RN-01) and the form says whose it is.
 */
export function EditCustomerForm({ customer, onDone }: EditCustomerFormProps) {
  const { save, isPending } = useEditCustomer();
  const [name, setName] = useState(customer.name);
  const [phone, setPhone] = useState(formatPhone(customer.phoneE164));
  const [whatsappOptIn, setWhatsappOptIn] = useState(customer.whatsappOptIn);
  const [fieldError, setFieldError] = useState<{ field: 'name' | 'phone'; message: string } | null>(
    null,
  );
  const [saveError, setSaveError] = useState<string | null>(null);

  const isChanged =
    name.trim() !== customer.name ||
    toE164(phone) !== customer.phoneE164 ||
    whatsappOptIn !== customer.whatsappOptIn;

  async function submit() {
    const input = { id: customer.id, name, phone, whatsappOptIn };
    const invalid = validateNewCustomer(input);
    if (invalid) {
      setFieldError({
        field: invalid.field,
        message:
          invalid.field === 'name'
            ? CUSTOMERS_MESSAGES.nameRequired
            : CUSTOMERS_MESSAGES.phoneInvalid,
      });
      return;
    }
    setFieldError(null);
    setSaveError(null);
    const outcome = await save(input);
    if (outcome.type === 'saved') onDone();
    else if (outcome.type === 'phone_taken') {
      setFieldError({
        field: 'phone',
        message: CUSTOMERS_MESSAGES.phoneTakenBy(outcome.ownerName, outcome.ownerPhone),
      });
    } else if (outcome.type === 'failed') setSaveError(outcome.message);
  }

  return (
    <form
      className={styles.newForm}
      aria-label={CUSTOMERS_MESSAGES.editTitle}
      data-guide={GUIDE_TARGETS.customerEditForm}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      {saveError && <Banner kind="error" title={saveError} />}
      <TextField
        label={CUSTOMERS_MESSAGES.nameLabel}
        autoComplete="off"
        value={name}
        error={fieldError?.field === 'name' ? fieldError.message : null}
        onChange={(event) => {
          setName(event.target.value);
          setFieldError(null);
        }}
      />
      <TextField
        label={CUSTOMERS_MESSAGES.phoneLabel}
        type="tel"
        inputMode="numeric"
        autoComplete="off"
        maxLength={9}
        value={phone}
        error={fieldError?.field === 'phone' ? fieldError.message : null}
        onChange={(event) => {
          setPhone(formatPhoneInput(event.target.value));
          setFieldError(null);
        }}
      />
      <label className={styles.checkbox}>
        <input
          type="checkbox"
          checked={whatsappOptIn}
          onChange={(event) => {
            setWhatsappOptIn(event.target.checked);
          }}
        />
        {CUSTOMERS_MESSAGES.whatsappOptIn}
      </label>
      <div className={styles.formActions}>
        <Button variant="ghost" onClick={onDone}>
          {CUSTOMERS_MESSAGES.cancel}
        </Button>
        <BusyButton
          variant="save"
          data-guide={GUIDE_TARGETS.customerEditSave}
          type="submit"
          busy={isPending}
          busyLabel={CUSTOMERS_MESSAGES.saving}
          disabled={!isChanged}
        >
          {CUSTOMERS_MESSAGES.saveChanges}
        </BusyButton>
      </div>
    </form>
  );
}
