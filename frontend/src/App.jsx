import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Play, Square, RotateCcw, Plus, Trash2, Activity, Server, Github, Clock, Cpu, HardDrive } from 'lucide-react';

const API_BASE = 'http://localhost:4000/api';

function App() {
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);

  const fetchApps = async () => {
    try {
      const res = await axios.get(`${API_BASE}/apps`);
      setApps(res.data);
    } catch (e) {
      console.error("Failed to fetch apps", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApps();
    const interval = setInterval(fetchApps, 3000);
    return () => clearInterval(interval);
  }, []);

  const handleAction = async (name, action) => {
    try {
      if (action === 'delete' && !window.confirm(`Delete ${name}?`)) return;
      await axios[action === 'delete' ? 'delete' : 'post'](`${API_BASE}/apps/${name}${action !== 'delete' ? '/' + action : ''}`);
      fetchApps();
    } catch (e) {
      alert(`Action failed: ${e.response?.data?.error || e.message}`);
    }
  };

  const handlePullUpdates = async (name) => {
    try {
      setApps(apps.map(a => a.name === name ? { ...a, pulling: true } : a));
      const res = await axios.post(`${API_BASE}/apps/${name}/pull`);
      alert(res.data.updated ? `Updated successfully:\n${res.data.output}` : 'Already up to date.');
      fetchApps();
    } catch (e) {
      alert(`Pull failed: ${e.response?.data?.error || e.message}`);
    }
  };

  return (
    <div className="min-h-screen flex text-textMain relative overflow-hidden bg-background">
      {/* Background Orbs */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/20 blur-[120px] rounded-full point-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-secondary/20 blur-[120px] rounded-full point-events-none"></div>

      {/* Sidebar */}
      <aside className="w-64 glass-panel m-4 flex flex-col z-10">
        <div className="p-6 border-b border-white/10 flex items-center space-x-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-primary to-secondary flex items-center justify-center shadow-lg shadow-primary/20">
            <Server size={18} className="text-white" />
          </div>
          <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-white/60">
            Command Center
          </h1>
        </div>
        <nav className="flex-1 p-4 space-y-2">
          <a href="#" className="flex items-center space-x-3 px-4 py-3 bg-white/5 rounded-xl text-white font-medium transition-colors border border-white/5">
            <Activity size={18} className="text-primary" />
            <span>Dashboard</span>
          </a>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 pl-0 z-10 flex flex-col h-screen">
        <div className="glass-panel p-6 flex justify-between items-center mb-6">
          <div>
            <h2 className="text-2xl font-bold text-white mb-1">Process Manager</h2>
            <p className="text-sm text-textMuted">Monitor and deploy your local projects</p>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center space-x-2 bg-primary hover:bg-primary/90 text-white px-5 py-2.5 rounded-xl font-medium transition-all shadow-lg shadow-primary/20 hover:scale-105 active:scale-95"
          >
            <Plus size={18} />
            <span>New App</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto pr-2">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="w-10 h-10 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
            </div>
          ) : apps.length === 0 ? (
            <div className="glass-panel p-12 text-center rounded-2xl flex flex-col items-center">
              <div className="w-16 h-16 bg-white/5 rounded-2xl flex items-center justify-center mb-4 border border-white/10">
                <Server size={32} className="text-textMuted" />
              </div>
              <h3 className="text-xl font-medium text-white mb-2">No apps deployed yet</h3>
              <p className="text-textMuted mb-6 max-w-md">Add your first project to start monitoring its status, pulling updates, and managing its lifecycle automatically.</p>
              <button onClick={() => setShowAddModal(true)} className="text-primary hover:text-primary/80 font-medium">
                + Add Project
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
              {apps.map(app => (
                <AppCard
                  key={app.name}
                  app={app}
                  onAction={handleAction}
                  onPull={handlePullUpdates}
                />
              ))}
            </div>
          )}
        </div>
      </main>

      {showAddModal && <AddAppModal onClose={() => setShowAddModal(false)} onAdd={() => { setShowAddModal(false); fetchApps(); }} />}
    </div>
  );
}

function AppCard({ app, onAction, onPull }) {
  const isOnline = app.status === 'online';
  const statusColor = isOnline ? 'bg-success' : app.status === 'stopped' ? 'bg-textMuted' : 'bg-danger';

  return (
    <div className="glass-panel p-6 flex flex-col group hover:border-white/20 transition-all duration-300">
      <div className="flex justify-between items-start mb-4">
        <div>
          <div className="flex items-center space-x-3 mb-1">
            <div className={`w-2.5 h-2.5 rounded-full ${statusColor} shadow-[0_0_10px_rgba(0,0,0,0.5)]`} style={isOnline ? { boxShadow: `0 0 10px #22c55e` } : {}}></div>
            <h3 className="text-lg font-bold text-white tracking-wide">{app.name}</h3>
          </div>
          <p className="text-xs text-textMuted flex items-center mt-1">
            <span className="font-mono bg-black/30 px-2 border border-white/5 rounded text-white/70">PID: {app.pid || '-'}</span>
            {app.port && <span className="ml-2 font-mono bg-primary/10 text-primary px-2 border border-primary/20 rounded">PORT: {app.port}</span>}
          </p>
        </div>
        <div className="flex space-x-1 opacity-80 group-hover:opacity-100 transition-opacity bg-black/20 rounded-lg p-1 border border-white/5">
          {isOnline ? (
            <button onClick={() => onAction(app.name, 'stop')} className="p-1.5 hover:bg-white/10 rounded-md text-warning transition-colors" title="Stop">
              <Square size={16} fill="currentColor" />
            </button>
          ) : (
            <button onClick={() => onAction(app.name, 'start')} className="p-1.5 hover:bg-white/10 rounded-md text-success transition-colors" title="Start">
              <Play size={16} fill="currentColor" />
            </button>
          )}
          <button onClick={() => onAction(app.name, 'restart')} className="p-1.5 hover:bg-white/10 rounded-md text-primary transition-colors" title="Restart">
            <RotateCcw size={16} />
          </button>
          <button onClick={() => onAction(app.name, 'delete')} className="p-1.5 hover:bg-danger/20 rounded-md text-danger transition-colors" title="Delete">
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-5 mt-auto">
        <div className="bg-black/20 rounded-lg p-3 border border-white/5 flex flex-col items-center justify-center">
          <Cpu size={14} className="text-primary mb-1 opacity-70" />
          <span className="text-sm font-medium text-white">{app.cpu}%</span>
        </div>
        <div className="bg-black/20 rounded-lg p-3 border border-white/5 flex flex-col items-center justify-center">
          <HardDrive size={14} className="text-secondary mb-1 opacity-70" />
          <span className="text-sm font-medium text-white">{(app.memory / 1024 / 1024).toFixed(1)} MB</span>
        </div>
      </div>

      <div className="pt-4 border-t border-white/10 flex justify-between items-center text-xs text-textMuted">
        <div className="flex items-center space-x-1 truncate max-w-[150px]" title={app.cwd}>
          <span className="truncate">{app.cwd || '/'}</span>
        </div>

        {app.gitRepo && (
          <button
            onClick={() => onPull(app.name)}
            disabled={app.pulling}
            className="flex items-center space-x-1 bg-white/5 hover:bg-white/10 px-2.5 py-1.5 rounded-md border border-white/10 transition-colors text-white"
          >
            <Github size={12} className={app.pulling ? 'animate-pulse text-primary' : ''} />
            <span>{app.pulling ? 'Updating...' : 'Pull Update'}</span>
          </button>
        )}
      </div>
    </div>
  );
}

function AddAppModal({ onClose, onAdd }) {
  const [formData, setFormData] = useState({
    name: '', script: '', cwd: '', interpreter: '', port: '', gitRepo: ''
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await axios.post(`${API_BASE}/apps/add`, formData);
      onAdd();
    } catch (e) {
      alert(`Error: ${e.response?.data?.error || e.message}`);
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-background/80 backdrop-blur-sm" onClick={onClose}></div>
      <div className="glass-panel w-full max-w-md p-6 relative z-10 animate-[fadeIn_0.2s_ease-out]">
        <h2 className="text-xl font-bold text-white mb-6">Add New Project</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-textMuted uppercase tracking-wider mb-2">App Name</label>
            <input required placeholder="e.g. flight-scraper" className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-textMuted uppercase tracking-wider mb-2">Working Directory (CWD)</label>
            <input required placeholder="C:\Users\Denis\Documents\Coding\Project" className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-primary transition-all" value={formData.cwd} onChange={e => setFormData({ ...formData, cwd: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-textMuted uppercase tracking-wider mb-2">Start Script</label>
              <input required placeholder="npm start or app.py" className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-primary transition-all" value={formData.script} onChange={e => setFormData({ ...formData, script: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-textMuted uppercase tracking-wider mb-2">Internal Port <span className="text-white/30 lowercase">(opt)</span></label>
              <input placeholder="3000" className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-primary transition-all" value={formData.port} onChange={e => setFormData({ ...formData, port: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-textMuted uppercase tracking-wider mb-2">Interpreter <span className="text-white/30 lowercase">(opt)</span></label>
              <input placeholder="venv/Scripts/python" className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-primary transition-all" value={formData.interpreter} onChange={e => setFormData({ ...formData, interpreter: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-textMuted uppercase tracking-wider mb-2">Git Remote <span className="text-white/30 lowercase">(opt)</span></label>
              <input placeholder="origin/main" className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-primary transition-all" value={formData.gitRepo} onChange={e => setFormData({ ...formData, gitRepo: e.target.value })} />
            </div>
          </div>

          <div className="pt-4 flex justify-end space-x-3">
            <button type="button" onClick={onClose} className="px-5 py-2.5 rounded-xl font-medium text-white hover:bg-white/5 transition-colors">Cancel</button>
            <button disabled={loading} type="submit" className="px-5 py-2.5 rounded-xl font-medium bg-primary hover:bg-primary/90 text-white shadow-lg shadow-primary/20 transition-all active:scale-95 disabled:opacity-50 flex items-center">
              {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2"></div> : null}
              Add Project
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default App;
