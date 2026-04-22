import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';

function AuthPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [mode, setMode] = useState('login');
  const [formData, setFormData] = useState({ email: '', password: '', displayName: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const data = await apiRequest(endpoint, { method: 'POST', body: formData });
      login(data);
      navigate('/');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="auth-page">
      <div className="panel auth-card">
        <p className="eyebrow">Orbis</p>
        <h1>{mode === 'login' ? 'Entrar' : 'Criar conta'}</h1>
        <p className="muted">Avalie locais reais, publique fotos e ajude outras pessoas a decidir melhor.</p>

        <form className="form-grid" onSubmit={handleSubmit}>
          {mode === 'register' && (
            <label>
              Nome de exibicao
              <input
                value={formData.displayName}
                onChange={(event) =>
                  setFormData((current) => ({ ...current, displayName: event.target.value }))
                }
                required
              />
            </label>
          )}

          <label>
            Email
            <input
              type="email"
              value={formData.email}
              onChange={(event) => setFormData((current) => ({ ...current, email: event.target.value }))}
              required
            />
          </label>

          <label>
            Senha
            <input
              type="password"
              value={formData.password}
              onChange={(event) => setFormData((current) => ({ ...current, password: event.target.value }))}
              required
            />
          </label>

          {error && <p className="error-text">{error}</p>}

          <button className="button" type="submit" disabled={loading}>
            {loading ? 'Enviando...' : mode === 'login' ? 'Entrar' : 'Registrar'}
          </button>
        </form>

        <button
          type="button"
          className="button button--ghost"
          onClick={() => {
            setMode((current) => (current === 'login' ? 'register' : 'login'));
            setError('');
          }}
        >
          {mode === 'login' ? 'Criar uma conta' : 'Ja tenho uma conta'}
        </button>
      </div>
    </section>
  );
}

export default AuthPage;
