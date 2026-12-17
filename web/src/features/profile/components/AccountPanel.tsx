import { useState } from 'react';

import { useCurrentProfile } from '@/features/session';
import { usePermission } from '@/shared/hooks/usePermission';
import { BusyButton } from '@/shared/ui/BusyButton';
import { TextField } from '@/shared/ui/TextField';

import { MIN_PASSWORD_LENGTH, orderedPermissions, reviewPassword } from '../domain/profile';
import { useChangePassword } from '../hooks/useProfile';
import { PROFILE_MESSAGES } from '../messages.es';
import styles from './ProfileSection.module.css';

/** Lo que puedo hacer (CU-14): the person's permissions in plain words. */
export function PermissionsPanel() {
  const profile = useCurrentProfile();
  const canSeeCosts = usePermission('costs.read');
  return (
    <section className={styles.card} aria-labelledby="permissions-title">
      <h3 id="permissions-title" className={styles.cardTitle}>
        {PROFILE_MESSAGES.permissionsTitle}
      </h3>
      <ul className={styles.permissions}>
        {orderedPermissions(profile.permissions).map((code) => (
          <li key={code}>{PROFILE_MESSAGES.permissions[code]}</li>
        ))}
      </ul>
      {!canSeeCosts && <p className={styles.muted}>{PROFILE_MESSAGES.noCostsNote}</p>}
    </section>
  );
}

/** Uso de los datos (RNF-06, Ley 8968, F9-T06). */
export function PrivacyPanel() {
  return (
    <section className={styles.card} aria-labelledby="privacy-title">
      <h3 id="privacy-title" className={styles.cardTitle}>
        {PROFILE_MESSAGES.dataUseTitle}
      </h3>
      <ul className={styles.permissions}>
        {PROFILE_MESSAGES.dataUse.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </section>
  );
}

/** Acerca de la app. */
export function AboutPanel() {
  return (
    <section className={styles.card}>
      <p>{PROFILE_MESSAGES.aboutBody}</p>
    </section>
  );
}

/** Cambiar contraseña (CU-14). */
export function PasswordForm() {
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [showErrors, setShowErrors] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const { change, isPending } = useChangePassword();
  const issue = reviewPassword(password, confirmation);

  async function submit() {
    if (issue) {
      setShowErrors(true);
      return;
    }
    setFailure(null);
    const outcome = await change(password);
    if (outcome.ok) {
      setPassword('');
      setConfirmation('');
      setShowErrors(false);
    } else {
      setFailure(outcome.message);
    }
  }

  return (
    <form
      className={styles.card}
      noValidate
      aria-labelledby="password-title"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <h3 id="password-title" className={styles.cardTitle}>
        {PROFILE_MESSAGES.passwordTitle}
      </h3>
      <TextField
        label={PROFILE_MESSAGES.newPassword}
        type="password"
        autoComplete="new-password"
        minLength={MIN_PASSWORD_LENGTH}
        hint={PROFILE_MESSAGES.newPasswordHint}
        value={password}
        error={showErrors && issue === 'too_short' ? PROFILE_MESSAGES.passwordTooShort : null}
        onChange={(event) => {
          setPassword(event.target.value);
        }}
      />
      <TextField
        label={PROFILE_MESSAGES.confirmPassword}
        type="password"
        autoComplete="new-password"
        value={confirmation}
        error={showErrors && issue === 'mismatch' ? PROFILE_MESSAGES.passwordMismatch : null}
        onChange={(event) => {
          setConfirmation(event.target.value);
        }}
      />
      {failure && (
        <p className={styles.error} role="alert">
          {failure}
        </p>
      )}
      <BusyButton type="submit" block busy={isPending} busyLabel={PROFILE_MESSAGES.savingPassword}>
        {PROFILE_MESSAGES.savePassword}
      </BusyButton>
    </form>
  );
}
