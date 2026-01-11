import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { FileText, CheckCircle, Clock, TrendingUp, Award } from 'lucide-react';

type DashboardStatsProps = {
  refresh: number;
};

type Stats = {
  total: number;
  draft: number;
  completed: number;
  approved: number;
  labelDistribution: Record<string, number>;
  recentInspections: number;
};

const LABEL_COLORS: Record<string, string> = {
  'A+++++': 'bg-green-600',
  'A++++': 'bg-green-500',
  'A+++': 'bg-green-400',
  'A++': 'bg-lime-500',
  'A+': 'bg-lime-400',
  'A': 'bg-yellow-400',
  'B': 'bg-yellow-500',
  'C': 'bg-orange-400',
  'D': 'bg-orange-500',
  'E': 'bg-red-400',
  'F': 'bg-red-500',
  'G': 'bg-red-600',
};

export default function DashboardStats({ refresh }: DashboardStatsProps) {
  const { user } = useAuth();
  const [stats, setStats] = useState<Stats>({
    total: 0,
    draft: 0,
    completed: 0,
    approved: 0,
    labelDistribution: {},
    recentInspections: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, [refresh]);

  const loadStats = async () => {
    setLoading(true);
    try {
      const { data: inspections, error } = await supabase
        .from('inspections')
        .select('*')
        .eq('user_id', user!.id);

      if (error) throw error;

      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const recentCount = inspections?.filter(
        i => new Date(i.created_at) >= thirtyDaysAgo
      ).length || 0;

      const labelDist: Record<string, number> = {};
      inspections?.forEach(i => {
        if (i.energy_label) {
          labelDist[i.energy_label] = (labelDist[i.energy_label] || 0) + 1;
        }
      });

      setStats({
        total: inspections?.length || 0,
        draft: inspections?.filter(i => i.status === 'draft').length || 0,
        completed: inspections?.filter(i => i.status === 'completed').length || 0,
        approved: inspections?.filter(i => i.status === 'approved').length || 0,
        labelDistribution: labelDist,
        recentInspections: recentCount
      });
    } catch (error) {
      console.error('Error loading stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const totalLabeled = Object.values(stats.labelDistribution).reduce((a, b) => a + b, 0);
  const maxLabelCount = Math.max(...Object.values(stats.labelDistribution), 1);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-blue-100 rounded-lg">
              <FileText className="w-6 h-6 text-blue-600" />
            </div>
          </div>
          <h3 className="text-3xl font-bold text-slate-900 mb-1">{stats.total}</h3>
          <p className="text-slate-600 text-sm">Totaal Opnames</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-amber-100 rounded-lg">
              <Clock className="w-6 h-6 text-amber-600" />
            </div>
          </div>
          <h3 className="text-3xl font-bold text-slate-900 mb-1">{stats.draft}</h3>
          <p className="text-slate-600 text-sm">Concepten</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-green-100 rounded-lg">
              <CheckCircle className="w-6 h-6 text-green-600" />
            </div>
          </div>
          <h3 className="text-3xl font-bold text-slate-900 mb-1">{stats.completed + stats.approved}</h3>
          <p className="text-slate-600 text-sm">Afgerond</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-cyan-100 rounded-lg">
              <TrendingUp className="w-6 h-6 text-cyan-600" />
            </div>
          </div>
          <h3 className="text-3xl font-bold text-slate-900 mb-1">{stats.recentInspections}</h3>
          <p className="text-slate-600 text-sm">Laatste 30 dagen</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <h3 className="text-lg font-semibold text-slate-900 mb-6 flex items-center gap-2">
          <Award className="w-5 h-5 text-blue-600" />
          Energielabel Verdeling
        </h3>

        {totalLabeled === 0 ? (
          <div className="text-center py-8 text-slate-600">
            Nog geen opnames met energielabels
          </div>
        ) : (
          <div className="space-y-3">
            {Object.entries(stats.labelDistribution)
              .sort((a, b) => {
                const labels = ['A+++++', 'A++++', 'A+++', 'A++', 'A+', 'A', 'B', 'C', 'D', 'E', 'F', 'G'];
                return labels.indexOf(a[0]) - labels.indexOf(b[0]);
              })
              .map(([label, count]) => {
                const percentage = (count / totalLabeled) * 100;
                const barWidth = (count / maxLabelCount) * 100;

                return (
                  <div key={label} className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <span className={`w-16 text-center px-2 py-1 rounded font-bold text-white ${LABEL_COLORS[label] || 'bg-slate-400'}`}>
                          {label}
                        </span>
                        <span className="text-slate-700">{count} {count === 1 ? 'opname' : 'opnames'}</span>
                      </div>
                      <span className="text-slate-600 font-medium">{percentage.toFixed(1)}%</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${LABEL_COLORS[label] || 'bg-slate-400'}`}
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                  </div>
                );
              })}
          </div>
        )}
      </div>

      <div className="bg-gradient-to-r from-blue-600 to-cyan-600 rounded-xl p-6 text-white">
        <h3 className="text-lg font-semibold mb-2">Professioneel Advies</h3>
        <p className="text-blue-100">
          {stats.total === 0 && "Begin met het uitvoeren van energielabel opnames om waardevolle inzichten te krijgen."}
          {stats.total > 0 && stats.total < 10 && "Goede start! Blijf opnames uitvoeren om meer data te verzamelen."}
          {stats.total >= 10 && stats.total < 50 && "Uitstekend werk! U bouwt een solide database van energielabel opnames op."}
          {stats.total >= 50 && "Indrukwekkend! U heeft een uitgebreide database van energielabel opnames."}
        </p>
      </div>
    </div>
  );
}
