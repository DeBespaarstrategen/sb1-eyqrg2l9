import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Inspection } from '../lib/supabase';
import { Zap, Plus, LogOut, BarChart3 } from 'lucide-react';
import InspectionFormExtended from './InspectionFormExtended';
import InspectionsList from './InspectionsList';
import InspectionDetail from './InspectionDetail';
import DashboardStats from './DashboardStats';

export default function Dashboard() {
  const { user, signOut } = useAuth();
  const [showForm, setShowForm] = useState(false);
  const [selectedInspection, setSelectedInspection] = useState<Inspection | null>(null);
  const [refresh, setRefresh] = useState(0);
  const [activeTab, setActiveTab] = useState<'list' | 'stats'>('list');

  const handleSuccess = () => {
    setRefresh(prev => prev + 1);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100">
      <nav className="bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="bg-blue-600 p-2 rounded-lg">
                <Zap className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900">Energielabel Opname</h1>
                <p className="text-xs text-slate-600">Professionele inspectie tool</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="text-right mr-3">
                <p className="text-sm font-medium text-slate-900">
                  {user?.user_metadata?.full_name || user?.email}
                </p>
                <p className="text-xs text-slate-600">Inspecteur</p>
              </div>
              <button
                onClick={() => signOut()}
                className="flex items-center gap-2 px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Uitloggen
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-8">
          <div className="flex gap-2">
            <button
              onClick={() => setActiveTab('list')}
              className={`px-6 py-3 rounded-lg font-medium transition-colors ${
                activeTab === 'list'
                  ? 'bg-blue-600 text-white shadow-lg'
                  : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200'
              }`}
            >
              Opnames
            </button>
            <button
              onClick={() => setActiveTab('stats')}
              className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-colors ${
                activeTab === 'stats'
                  ? 'bg-blue-600 text-white shadow-lg'
                  : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200'
              }`}
            >
              <BarChart3 className="w-5 h-5" />
              Statistieken
            </button>
          </div>

          {activeTab === 'list' && (
            <button
              onClick={() => setShowForm(true)}
              className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors shadow-lg"
            >
              <Plus className="w-5 h-5" />
              Nieuwe Opname
            </button>
          )}
        </div>

        {activeTab === 'list' ? (
          <InspectionsList
            onViewDetails={setSelectedInspection}
            refresh={refresh}
          />
        ) : (
          <DashboardStats refresh={refresh} />
        )}
      </main>

      {showForm && (
        <InspectionFormExtended
          onClose={() => setShowForm(false)}
          onSuccess={handleSuccess}
        />
      )}

      {selectedInspection && (
        <InspectionDetail
          inspection={selectedInspection}
          onClose={() => setSelectedInspection(null)}
        />
      )}
    </div>
  );
}
