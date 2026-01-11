import { useEffect, useState } from 'react';
import { supabase, Inspection } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Calendar, MapPin, Building2, FileText, Trash2, Eye } from 'lucide-react';

type InspectionsListProps = {
  onViewDetails: (inspection: Inspection) => void;
  refresh: number;
};

const LABEL_COLORS: Record<string, string> = {
  'A+++++': 'bg-green-600 text-white',
  'A++++': 'bg-green-500 text-white',
  'A+++': 'bg-green-400 text-white',
  'A++': 'bg-lime-500 text-white',
  'A+': 'bg-lime-400 text-white',
  'A': 'bg-yellow-400 text-slate-900',
  'B': 'bg-yellow-500 text-slate-900',
  'C': 'bg-orange-400 text-white',
  'D': 'bg-orange-500 text-white',
  'E': 'bg-red-400 text-white',
  'F': 'bg-red-500 text-white',
  'G': 'bg-red-600 text-white',
};

const STATUS_LABELS: Record<string, string> = {
  draft: 'Concept',
  completed: 'Voltooid',
  approved: 'Goedgekeurd'
};

const STATUS_COLORS: Record<string, string> = {
  draft: 'bg-slate-100 text-slate-700',
  completed: 'bg-blue-100 text-blue-700',
  approved: 'bg-green-100 text-green-700'
};

export default function InspectionsList({ onViewDetails, refresh }: InspectionsListProps) {
  const { user } = useAuth();
  const [inspections, setInspections] = useState<Inspection[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    loadInspections();
  }, [refresh]);

  const loadInspections = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from('inspections')
        .select('*')
        .eq('user_id', user!.id)
        .order('inspection_date', { ascending: false });

      if (filter !== 'all') {
        query = query.eq('status', filter);
      }

      const { data, error } = await query;

      if (error) throw error;
      setInspections(data || []);
    } catch (error) {
      console.error('Error loading inspections:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Weet u zeker dat u deze opname wilt verwijderen?')) return;

    try {
      const { error } = await supabase
        .from('inspections')
        .delete()
        .eq('id', id);

      if (error) throw error;
      loadInspections();
    } catch (error) {
      console.error('Error deleting inspection:', error);
      alert('Er is een fout opgetreden bij het verwijderen');
    }
  };

  useEffect(() => {
    loadInspections();
  }, [filter]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 flex gap-2">
        {['all', 'draft', 'completed', 'approved'].map((status) => (
          <button
            key={status}
            onClick={() => setFilter(status)}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              filter === status
                ? 'bg-blue-600 text-white'
                : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200'
            }`}
          >
            {status === 'all' ? 'Alle' : STATUS_LABELS[status]}
          </button>
        ))}
      </div>

      {inspections.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl border border-slate-200">
          <FileText className="w-12 h-12 text-slate-400 mx-auto mb-3" />
          <h3 className="text-lg font-medium text-slate-900 mb-1">Geen opnames gevonden</h3>
          <p className="text-slate-600">
            {filter === 'all'
              ? 'Klik op "Nieuwe Opname" om te beginnen'
              : 'Geen opnames met deze status'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {inspections.map((inspection) => (
            <div
              key={inspection.id}
              className="bg-white rounded-xl border border-slate-200 p-5 hover:shadow-lg transition-shadow"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    {inspection.energy_label && (
                      <span className={`px-3 py-1 rounded-lg font-bold text-sm ${LABEL_COLORS[inspection.energy_label] || 'bg-slate-200 text-slate-700'}`}>
                        {inspection.energy_label}
                      </span>
                    )}
                    <span className={`px-2 py-1 rounded text-xs font-medium ${STATUS_COLORS[inspection.status]}`}>
                      {STATUS_LABELS[inspection.status]}
                    </span>
                  </div>
                </div>
              </div>

              <h3 className="font-semibold text-slate-900 mb-3 line-clamp-2">
                {inspection.property_address}
              </h3>

              <div className="space-y-2 mb-4">
                <div className="flex items-center gap-2 text-sm text-slate-600">
                  <MapPin className="w-4 h-4" />
                  <span>{inspection.postal_code}, {inspection.city}</span>
                </div>

                <div className="flex items-center gap-2 text-sm text-slate-600">
                  <Building2 className="w-4 h-4" />
                  <span>{inspection.property_type}</span>
                </div>

                <div className="flex items-center gap-2 text-sm text-slate-600">
                  <Calendar className="w-4 h-4" />
                  <span>{new Date(inspection.inspection_date).toLocaleDateString('nl-NL')}</span>
                </div>
              </div>

              {inspection.energy_index && (
                <div className="mb-4 p-3 bg-slate-50 rounded-lg">
                  <p className="text-xs text-slate-600 mb-1">Energie-index</p>
                  <p className="text-lg font-bold text-slate-900">{inspection.energy_index}</p>
                </div>
              )}

              <div className="flex gap-2 pt-4 border-t border-slate-200">
                <button
                  onClick={() => onViewDetails(inspection)}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
                >
                  <Eye className="w-4 h-4" />
                  Bekijken
                </button>
                <button
                  onClick={() => handleDelete(inspection.id)}
                  className="px-4 py-2 border border-red-200 text-red-600 rounded-lg hover:bg-red-50 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
