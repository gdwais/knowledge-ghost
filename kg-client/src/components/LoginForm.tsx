import { useState } from 'react'
import { useAuth } from '../contexts/AuthContext'

interface LoginFormProps {
  onToggleMode?: () => void
  isRegisterMode?: boolean
}

const LoginForm = ({ onToggleMode, isRegisterMode = false }: LoginFormProps) => {
  const { login, register, isLoading, error } = useAuth()
  const [formData, setFormData] = useState({
    email: '',
    username: '',
    password: '',
    fullName: '',
  })
  const [localError, setLocalError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLocalError(null)

    if (!formData.email || !formData.password) {
      setLocalError('Please fill in all required fields')
      return
    }

    if (isRegisterMode && !formData.username) {
      setLocalError('Username is required for registration')
      return
    }

    try {
      if (isRegisterMode) {
        await register(
          formData.email,
          formData.username,
          formData.password,
          formData.fullName || undefined
        )
      } else {
        await login(formData.email, formData.password)
      }
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Authentication failed')
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }))
  }

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-header">
          <div className="logo">👻</div>
          <h1>Knowledge Ghost</h1>
          <p>{isRegisterMode ? 'Create your account' : 'Sign in to your account'}</p>
        </div>

        <form onSubmit={handleSubmit} className="login-form">
          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              required
              placeholder="you@example.com"
            />
          </div>

          {isRegisterMode && (
            <>
              <div className="form-group">
                <label htmlFor="username">Username</label>
                <input
                  type="text"
                  id="username"
                  name="username"
                  value={formData.username}
                  onChange={handleChange}
                  required
                  placeholder="Choose a username"
                />
              </div>
              
              <div className="form-group">
                <label htmlFor="fullName">Full Name (Optional)</label>
                <input
                  type="text"
                  id="fullName"
                  name="fullName"
                  value={formData.fullName}
                  onChange={handleChange}
                  placeholder="Your full name"
                />
              </div>
            </>
          )}

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              type="password"
              id="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              required
              placeholder="Enter your password"
            />
          </div>

          {(error || localError) && (
            <div className="error-message">
              {localError || error}
            </div>
          )}

          <button type="submit" className="btn-primary btn-full" disabled={isLoading}>
            {isLoading ? 'Please wait...' : (isRegisterMode ? 'Create Account' : 'Sign In')}
          </button>
        </form>

        {onToggleMode && (
          <div className="login-footer">
            <p>
              {isRegisterMode ? 'Already have an account?' : "Don't have an account?"}{' '}
              <button type="button" className="link-button" onClick={onToggleMode}>
                {isRegisterMode ? 'Sign in' : 'Sign up'}
              </button>
            </p>
          </div>
        )}

        <div className="demo-credentials">
          <p><strong>Demo Credentials:</strong></p>
          <p>Email: demo@knowledgeghost.com</p>
          <p>Password: demo123</p>
        </div>
      </div>
    </div>
  )
}

export default LoginForm
