import { useState } from 'react';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from './firebase';

export default function AccessForm({ onSuccess }) {
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setPending(true);
    const fields = new FormData(event.currentTarget);
    try {
      await signInWithEmailAndPassword(auth, fields.get('email').trim(), fields.get('password'));
      onSuccess();
    } catch (failure) {
      setError(failure.code === 'auth/operation-not-allowed'
        ? 'Habilita el proveedor Correo electrónico/Contraseña en Firebase Authentication.'
        : 'No se pudo iniciar sesión. Revisa el correo y la contraseña.');
    } finally {
      setPending(false);
    }
  }

  return <form className="form-grid" onSubmit={submit}>
    <label className="span-two">Correo<input name="email" type="email" autoComplete="username" required /></label>
    <label className="span-two">Contraseña<input name="password" type="password" autoComplete="current-password" required /></label>
    {error && <p className="notice error span-two" role="alert">{error}</p>}
    <button className="primary-button full" disabled={pending}>{pending ? 'Ingresando…' : 'Ingresar'}</button>
  </form>;
}
