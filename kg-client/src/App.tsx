import { useState } from 'react'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import LoginForm from './components/LoginForm'
import './App.css'
import './components/LoginForm.css'

const Dashboard = () => {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'integrations' | 'rules' | 'captured'>('dashboard')
  const { user, logout } = useAuth()

  return (
    <div className="app">
      <header className="header">
        <div className="header-content">
          <div className="logo-section">
            <div className="logo">👻</div>
            <h1>Knowledge Ghost</h1>
          </div>
          <nav className="nav">
            <button 
              className={activeTab === 'dashboard' ? 'nav-btn active' : 'nav-btn'}
              onClick={() => setActiveTab('dashboard')}
            >
              Dashboard
            </button>
            <button 
              className={activeTab === 'integrations' ? 'nav-btn active' : 'nav-btn'}
              onClick={() => setActiveTab('integrations')}
            >
              Integrations
            </button>
            <button 
              className={activeTab === 'rules' ? 'nav-btn active' : 'nav-btn'}
              onClick={() => setActiveTab('rules')}
            >
              Capture Rules
            </button>
            <button 
              className={activeTab === 'captured' ? 'nav-btn active' : 'nav-btn'}
              onClick={() => setActiveTab('captured')}
            >
              Captured Items
            </button>
          </nav>
          <div className="user-section">
            <span className="user-name">Welcome, {user?.username || user?.full_name}!</span>
            <button className="btn-secondary" onClick={logout}>
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="main">
        <div className="content">
          {activeTab === 'dashboard' && (
            <div className="tab-content">
              <h2>Dashboard</h2>
              <div className="stats-grid">
                <div className="stat-card">
                  <h3>Active Integrations</h3>
                  <div className="stat-value">0</div>
                  <p>No integrations configured yet</p>
                </div>
                <div className="stat-card">
                  <h3>Items Captured Today</h3>
                  <div className="stat-value">0</div>
                  <p>Waiting for activity...</p>
                </div>
                <div className="stat-card">
                  <h3>Capture Rules</h3>
                  <div className="stat-value">0</div>
                  <p>Create rules to start capturing</p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'integrations' && (
            <div className="tab-content">
              <h2>Integrations</h2>
              <div className="integrations-grid">
                <div className="integration-card">
                  <h3>🔧 GitHub</h3>
                  <p>Monitor repositories, issues, and pull requests</p>
                  <button className="btn-primary">Configure</button>
                </div>
                <div className="integration-card">
                  <h3>💼 Linear</h3>
                  <p>Track issues and project updates</p>
                  <button className="btn-primary">Configure</button>
                </div>
                <div className="integration-card">
                  <h3>💬 Slack</h3>
                  <p>Capture important conversations</p>
                  <button className="btn-primary">Configure</button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'rules' && (
            <div className="tab-content">
              <h2>Capture Rules</h2>
              <div className="rules-section">
                <p>Define rules to automatically capture relevant items from your work activities.</p>
                <button className="btn-primary">+ Create Rule</button>
              </div>
            </div>
          )}

          {activeTab === 'captured' && (
            <div className="tab-content">
              <h2>Captured Items</h2>
              <div className="captured-section">
                <p>Your captured knowledge items will appear here.</p>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

const AuthenticatedApp = () => {
  const { user, isLoading } = useAuth()
  const [isRegisterMode, setIsRegisterMode] = useState(false)

  if (isLoading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner">👻</div>
        <p>Loading Knowledge Ghost...</p>
      </div>
    )
  }

  if (!user) {
    return (
      <LoginForm 
        isRegisterMode={isRegisterMode}
        onToggleMode={() => setIsRegisterMode(!isRegisterMode)}
      />
    )
  }

  return <Dashboard />
}

const App = () => {
  return (
    <AuthProvider>
      <AuthenticatedApp />
    </AuthProvider>
  )
}

export default App
