import { useEffect, useState } from 'react';
import { supabase, Inspection, InspectionItem } from '../lib/supabase';
import { X, MapPin, Building2, Calendar, User, FileText, Award, Grid, Printer } from 'lucide-react';

type InspectionDetailProps = {
  inspection: Inspection;
  onClose: () => void;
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

export default function InspectionDetail({ inspection, onClose }: InspectionDetailProps) {
  const [items, setItems] = useState<InspectionItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadItems();
  }, [inspection.id]);

  const loadItems = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('inspection_items')
        .select('*')
        .eq('inspection_id', inspection.id)
        .order('category', { ascending: true });

      if (error) throw error;
      setItems(data || []);
    } catch (error) {
      console.error('Error loading items:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const groupedItems = items.reduce((acc, item) => {
    if (!acc[item.category]) {
      acc[item.category] = [];
    }
    acc[item.category].push(item);
    return acc;
  }, {} as Record<string, InspectionItem[]>);

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl my-8">
        <div className="flex items-center justify-between p-6 border-b border-slate-200 print:hidden">
          <h2 className="text-2xl font-bold text-slate-900">Opname Details</h2>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
              title="Afdrukken"
            >
              <Printer className="w-5 h-5" />
            </button>
            <button
              onClick={onClose}
              className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-3">
                {inspection.energy_label && (
                  <span className={`px-4 py-2 rounded-lg font-bold text-lg ${LABEL_COLORS[inspection.energy_label] || 'bg-slate-200 text-slate-700'}`}>
                    Label {inspection.energy_label}
                  </span>
                )}
                <span className="px-3 py-1 bg-slate-100 text-slate-700 rounded-lg text-sm font-medium">
                  {STATUS_LABELS[inspection.status]}
                </span>
              </div>
              <h3 className="text-2xl font-bold text-slate-900 mb-2">
                {inspection.property_address}
              </h3>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="bg-slate-50 rounded-xl p-4">
                <h4 className="font-semibold text-slate-900 mb-3 flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-blue-600" />
                  Pand Informatie
                </h4>
                <dl className="space-y-2">
                  {(inspection as any).complex && (
                    <div>
                      <dt className="text-sm text-slate-600">Complex</dt>
                      <dd className="font-medium text-slate-900">{(inspection as any).complex}</dd>
                    </div>
                  )}
                  {(inspection as any).egw_or_mgw && (
                    <div>
                      <dt className="text-sm text-slate-600">Type</dt>
                      <dd className="font-medium text-slate-900">{(inspection as any).egw_or_mgw}</dd>
                    </div>
                  )}
                  <div>
                    <dt className="text-sm text-slate-600">Woningtype</dt>
                    <dd className="font-medium text-slate-900">{inspection.property_type}</dd>
                  </div>
                  <div>
                    <dt className="text-sm text-slate-600">Locatie</dt>
                    <dd className="font-medium text-slate-900">
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4" />
                        {inspection.postal_code}, {inspection.city}
                      </div>
                    </dd>
                  </div>
                  {inspection.construction_year && (
                    <div>
                      <dt className="text-sm text-slate-600">Bouwjaar</dt>
                      <dd className="font-medium text-slate-900">{inspection.construction_year}</dd>
                    </div>
                  )}
                  {inspection.floor_area && (
                    <div>
                      <dt className="text-sm text-slate-600">Vloeroppervlak</dt>
                      <dd className="font-medium text-slate-900">{inspection.floor_area} m²</dd>
                    </div>
                  )}
                  {(inspection as any).building_layer && (
                    <div>
                      <dt className="text-sm text-slate-600">Bouwlaag</dt>
                      <dd className="font-medium text-slate-900">{(inspection as any).building_layer}</dd>
                    </div>
                  )}
                  {(inspection as any).stair_to_attic && (
                    <div>
                      <dt className="text-sm text-slate-600">Trap naar zolder</dt>
                      <dd className="font-medium text-slate-900">{(inspection as any).stair_to_attic}</dd>
                    </div>
                  )}
                </dl>
              </div>

              {inspection.energy_index && (
                <div className="bg-blue-50 rounded-xl p-4 border border-blue-200">
                  <h4 className="font-semibold text-blue-900 mb-2 flex items-center gap-2">
                    <Award className="w-5 h-5" />
                    Energie Prestatie
                  </h4>
                  <div className="text-3xl font-bold text-blue-900">
                    {inspection.energy_index}
                  </div>
                  <p className="text-sm text-blue-700 mt-1">Energie-index</p>
                </div>
              )}
            </div>

            <div className="space-y-4">
              <div className="bg-slate-50 rounded-xl p-4">
                <h4 className="font-semibold text-slate-900 mb-3 flex items-center gap-2">
                  <User className="w-5 h-5 text-blue-600" />
                  Inspectie Details
                </h4>
                <dl className="space-y-2">
                  <div>
                    <dt className="text-sm text-slate-600">Datum</dt>
                    <dd className="font-medium text-slate-900 flex items-center gap-2">
                      <Calendar className="w-4 h-4" />
                      {new Date(inspection.inspection_date).toLocaleDateString('nl-NL', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm text-slate-600">Inspecteur</dt>
                    <dd className="font-medium text-slate-900">{inspection.inspector_name}</dd>
                  </div>
                  {inspection.inspector_license && (
                    <div>
                      <dt className="text-sm text-slate-600">Licentienummer</dt>
                      <dd className="font-medium text-slate-900">{inspection.inspector_license}</dd>
                    </div>
                  )}
                  {(inspection as any).inspector_exam_number && (
                    <div>
                      <dt className="text-sm text-slate-600">Examennummer EP-W</dt>
                      <dd className="font-medium text-slate-900">{(inspection as any).inspector_exam_number}</dd>
                    </div>
                  )}
                </dl>
              </div>

              <div className="bg-green-50 rounded-xl p-4 border border-green-200">
                <h4 className="font-semibold text-green-900 mb-2">NTA8800 Gevalideerd</h4>
                <p className="text-sm text-green-700">
                  Deze opname bevat uitgebreide NTA8800 velden voor constructies, installaties en gevels.
                </p>
              </div>
            </div>
          </div>

          {inspection.notes && (
            <div className="bg-amber-50 rounded-xl p-4 border border-amber-200">
              <h4 className="font-semibold text-amber-900 mb-2 flex items-center gap-2">
                <FileText className="w-5 h-5" />
                Opmerkingen
              </h4>
              <p className="text-slate-700 whitespace-pre-wrap">{inspection.notes}</p>
            </div>
          )}

          {items.length > 0 && (
            <div>
              <h4 className="font-semibold text-slate-900 mb-4 flex items-center gap-2 text-lg">
                <Grid className="w-5 h-5 text-blue-600" />
                Inspectie Items ({items.length})
              </h4>

              {loading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                </div>
              ) : (
                <div className="space-y-4">
                  {Object.entries(groupedItems).map(([category, categoryItems]) => (
                    <div key={category} className="border border-slate-200 rounded-xl overflow-hidden">
                      <div className="bg-slate-100 px-4 py-3 border-b border-slate-200">
                        <h5 className="font-semibold text-slate-900">{category}</h5>
                      </div>
                      <div className="divide-y divide-slate-200">
                        {categoryItems.map((item) => (
                          <div key={item.id} className="p-4 hover:bg-slate-50 transition-colors">
                            <div className="flex items-start justify-between mb-2">
                              <h6 className="font-medium text-slate-900">{item.item_name}</h6>
                              {item.rating && (
                                <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs font-medium rounded">
                                  {item.rating}
                                </span>
                              )}
                            </div>
                            {item.description && (
                              <p className="text-sm text-slate-600">{item.description}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="text-xs text-slate-500 pt-4 border-t border-slate-200">
            <p>Opname aangemaakt op: {new Date(inspection.created_at).toLocaleString('nl-NL')}</p>
            <p>Laatst bijgewerkt: {new Date(inspection.updated_at).toLocaleString('nl-NL')}</p>
          </div>
        </div>

        <div className="p-6 border-t border-slate-200 print:hidden">
          <button
            onClick={onClose}
            className="w-full px-6 py-3 bg-slate-100 text-slate-700 rounded-lg font-medium hover:bg-slate-200 transition-colors"
          >
            Sluiten
          </button>
        </div>
      </div>
    </div>
  );
}
