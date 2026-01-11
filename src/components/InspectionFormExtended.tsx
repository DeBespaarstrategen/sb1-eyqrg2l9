import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { X, Save, ChevronRight, ChevronLeft, Plus, Trash2, Camera, Pencil } from 'lucide-react';
import DrawingCanvas from './DrawingCanvas';
import CameraCapture from './CameraCapture';

type InspectionFormProps = {
  onClose: () => void;
  onSuccess: () => void;
};

const PROPERTY_TYPES = ['Eengezinswoning', 'Appartement', 'Tussenwoning', 'Hoekwoning', 'Vrijstaand', 'Bedrijfspand'];
const ENERGY_LABELS = ['A+++++', 'A++++', 'A+++', 'A++', 'A+', 'A', 'B', 'C', 'D', 'E', 'F', 'G'];

const CONSTRUCTION_TYPES = [
  'Betonvloer',
  'Houten vloer',
  'Keldervloer',
  'Begane grondvloer',
  'Verdiepingsvloer',
  'Anders'
];

const FLOOR_STRUCTURE_TYPES = [
  'Massieve betonvloer',
  'Houten balkenvloer',
  'Betonnen breedplaatvloer',
  'Kruipruimte met houten vloer',
  'Anders'
];

const ROOF_STRUCTURE_TYPES = [
  'Plat dak met bitumen',
  'Plat dak met EPDM',
  'Plat dak met dakbedekking',
  'Hellend dak met pannen',
  'Hellend dak met leien',
  'Hellend dak met riet',
  'Anders'
];

const INSULATION_THICKNESSES = ['0', '20', '30', '40', '50', '60', '70', '80', '90', '100', '120', '140', '160', '180', '200', '250', '300'];

const FACADE_ORIENTATIONS = ['Voorgevel', 'Achtergevel', 'Linkergevel', 'Rechtergevel'];

export default function InspectionFormExtended({ onClose, onSuccess }: InspectionFormProps) {
  const { user } = useAuth();
  const [currentStep, setCurrentStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [cameraOpen, setCameraOpen] = useState(false);
  const [activeFloorPlanIndex, setActiveFloorPlanIndex] = useState<number | null>(null);

  const [formData, setFormData] = useState({
    // Basis gegevens
    complex: '',
    egw_or_mgw: 'EGW',
    property_type: 'Eengezinswoning',
    property_address: '',
    postal_code: '',
    city: '',
    inspection_date: new Date().toISOString().split('T')[0],
    inspector_name: user?.user_metadata?.full_name || '',
    inspector_license: '',
    inspector_exam_number: '',
    building_layer: '',
    stair_to_attic: '',

    // Pand details
    construction_year: '',
    floor_area: '',
    energy_label: '',
    energy_index: '',
    notes: '',
    status: 'draft',

    // Constructies - Vloeren
    floors: [{
      structure: '',
      insulation_mm: '',
      boundary: '',
      construction_type: '',
      post_insulation: false,
      remarks: ''
    }],

    // Constructies - Platte daken
    flatRoofs: [{
      structure: '',
      insulation_mm: '',
      boundary: '',
      construction_type: '',
      remarks: ''
    }],

    // Constructies - Hellende daken
    slopedRoofs: [{
      structure: '',
      insulation_mm: '',
      slope_angle: '',
      boundary: '',
      construction_type: '',
      remarks: ''
    }],

    // Installatie - Ventilatie
    ventilation: {
      system: 'Individueel',
      installation_type: ''
    },

    // Installatie - Verwarming
    heating: {
      system: 'Individueel',
      preferent_device: 'HR107',
      device_brand: '',
      device_type: '',
      device_location: '',
      manufacturing_year: '',
      second_generator: false,
      distribution_type: '2 pijpssysteem',
      circulation_pump_power: '',
      extra_circulation_pump: false,
      appendages_insulated: false,
      pipes_unheated_space: false,
      pipes_unheated_space_insulated: false,
      pipes_crawlspace: '',
      pipes_attic: '',
      pipes_storage: '',
      pipes_cellar: '',
      delivery_system: '',
      radiator_other_room: '',
      heat_delivery_control: ''
    },

    // Installatie - Tapwater
    tapwater: {
      number_of_systems: 1,
      connected_to: 'Hele woning',
      system_equals_heating: false,
      has_shower_wtw: false
    },

    // Installatie - Koeling
    cooling: {
      has_cooling: false,
      cooling_type: ''
    },

    // Installatie - Zonnepanelen (meerdere dakvlakken mogelijk)
    solarPanels: {
      has_solar_panels: false,
      installations: [{
        roof_surface_name: 'Hoofddak',
        number_of_panels: '',
        panel_power: '',
        orientation: 'Z',
        facade_orientation: 'Voorgevel',
        tilt_angle: '',
        remarks: ''
      }]
    },

    // Installatie - Zonneboiler
    solarBoiler: {
      has_solar_boiler: false,
      collector_area: '',
      boiler_volume: ''
    },

    // Gevels
    facades: [{
      name: 'Voorgevel',
      frame_type: '',
      has_draft_proofing: false,
      has_wood_plastic_frames: false,
      sketch_data: '',
      parts: [{
        part_name: 'Alle',
        structure: '',
        insulation_mm: '',
        has_cavity: false,
        post_insulation: false,
        cavity_width_mm: '',
        boundary: 'Buitenlucht',
        remarks: ''
      }],
      panels: [{
        panel_code: 'P1',
        total_thickness_mm: '',
        insulation_thickness_mm: ''
      }],
      shading: [{
        panel_code: 'Z1',
        shading_type: '',
        control_type: '',
        color: ''
      }]
    }],

    // Plattegronden
    floorPlans: [{
      floor_name: 'Begane grond',
      floor_height: '',
      sketch_notes: '',
      background_image: '',
      sketch_data: ''
    }],

    // Aanbouw
    extension: {
      has_extension: false,
      is_living_space: false,
      sufficient_daylight: false,
      has_wood_plastic_frames: false,
      has_draft_proofing: false,
      has_radiator: false,
      sketch_data: '',
      remarks: '',
      facades: [{
        facade_name: 'Voorgevel aanbouw',
        frame_type: '',
        has_draft_proofing: false,
        has_wood_plastic_frames: false,
        sketch_data: '',
        insulation_mm: '',
        has_cavity: false,
        cavity_width_mm: '',
        remarks: ''
      }]
    }
  });

  const steps = [
    'Basisgegevens',
    'Pand Details',
    'Constructies',
    'Installatie',
    'Gevels',
    'Plattegronden',
    'Aanbouw'
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const { data: inspection, error: inspectionError } = await supabase
        .from('inspections')
        .insert({
          user_id: user!.id,
          complex: formData.complex,
          egw_or_mgw: formData.egw_or_mgw,
          property_type: formData.property_type,
          property_address: formData.property_address,
          postal_code: formData.postal_code,
          city: formData.city,
          construction_year: formData.construction_year ? parseInt(formData.construction_year) : null,
          floor_area: formData.floor_area ? parseFloat(formData.floor_area) : null,
          energy_label: formData.energy_label || null,
          energy_index: formData.energy_index ? parseFloat(formData.energy_index) : null,
          inspection_date: formData.inspection_date,
          inspector_name: formData.inspector_name,
          inspector_license: formData.inspector_license || null,
          inspector_exam_number: formData.inspector_exam_number || null,
          building_layer: formData.building_layer,
          stair_to_attic: formData.stair_to_attic,
          notes: formData.notes,
          status: formData.status
        })
        .select()
        .single();

      if (inspectionError) throw inspectionError;

      const inspectionId = inspection.id;

      // Insert constructies
      if (formData.floors.length > 0 && formData.floors[0].structure) {
        await supabase.from('construction_floors').insert(
          formData.floors.map(f => ({ ...f, inspection_id: inspectionId, insulation_mm: f.insulation_mm ? parseFloat(f.insulation_mm) : null }))
        );
      }

      if (formData.flatRoofs.length > 0 && formData.flatRoofs[0].structure) {
        await supabase.from('construction_flat_roofs').insert(
          formData.flatRoofs.map(f => ({ ...f, inspection_id: inspectionId, insulation_mm: f.insulation_mm ? parseFloat(f.insulation_mm) : null }))
        );
      }

      if (formData.slopedRoofs.length > 0 && formData.slopedRoofs[0].structure) {
        await supabase.from('construction_sloped_roofs').insert(
          formData.slopedRoofs.map(f => ({
            ...f,
            inspection_id: inspectionId,
            insulation_mm: f.insulation_mm ? parseFloat(f.insulation_mm) : null,
            slope_angle: f.slope_angle ? parseFloat(f.slope_angle) : null
          }))
        );
      }

      // Insert ventilatie
      await supabase.from('ventilation_details').insert({
        inspection_id: inspectionId,
        ventilation_system: formData.ventilation.system,
        installation_type: formData.ventilation.installation_type
      });

      // Insert verwarming
      await supabase.from('heating_details').insert({
        inspection_id: inspectionId,
        ...formData.heating,
        manufacturing_year: formData.heating.manufacturing_year ? parseInt(formData.heating.manufacturing_year) : null,
        circulation_pump_power: formData.heating.circulation_pump_power ? parseFloat(formData.heating.circulation_pump_power) : null
      });

      // Insert tapwater
      await supabase.from('tapwater_details').insert({
        inspection_id: inspectionId,
        ...formData.tapwater
      });

      // Insert koeling
      await supabase.from('cooling_details').insert({
        inspection_id: inspectionId,
        ...formData.cooling
      });

      // Insert zonnepanelen installaties per dakvlak
      if (formData.solarPanels.has_solar_panels && formData.solarPanels.installations.length > 0) {
        const installationsToInsert = formData.solarPanels.installations
          .filter(inst => inst.number_of_panels && parseInt(inst.number_of_panels) > 0)
          .map(inst => ({
            inspection_id: inspectionId,
            roof_surface_name: inst.roof_surface_name,
            number_of_panels: parseInt(inst.number_of_panels),
            panel_power: inst.panel_power ? parseFloat(inst.panel_power) : null,
            orientation: inst.orientation,
            facade_orientation: inst.facade_orientation,
            tilt_angle: inst.tilt_angle ? parseFloat(inst.tilt_angle) : null,
            remarks: inst.remarks
          }));

        if (installationsToInsert.length > 0) {
          await supabase.from('solar_panel_installations').insert(installationsToInsert);
        }
      }

      // Insert zonneboiler
      if (formData.solarBoiler.has_solar_boiler) {
        await supabase.from('solar_boiler_details').insert({
          inspection_id: inspectionId,
          has_solar_boiler: true,
          collector_area: formData.solarBoiler.collector_area ? parseFloat(formData.solarBoiler.collector_area) : null,
          boiler_volume: formData.solarBoiler.boiler_volume ? parseFloat(formData.solarBoiler.boiler_volume) : null
        });
      }

      // Insert facades
      for (const facade of formData.facades) {
        const { data: facadeSection } = await supabase.from('facade_sections').insert({
          inspection_id: inspectionId,
          facade_name: facade.name,
          frame_type: facade.frame_type,
          has_draft_proofing: facade.has_draft_proofing,
          has_wood_plastic_frames: facade.has_wood_plastic_frames,
          sketch_data: facade.sketch_data || null
        }).select().single();

        if (facadeSection) {
          // Insert facade parts
          if (facade.parts.length > 0) {
            await supabase.from('facade_section_parts').insert(
              facade.parts.map(p => ({
                facade_section_id: facadeSection.id,
                ...p,
                insulation_mm: p.insulation_mm ? parseFloat(p.insulation_mm) : null,
                cavity_width_mm: p.cavity_width_mm ? parseFloat(p.cavity_width_mm) : null,
                has_cavity: p.has_cavity || false
              }))
            );
          }

          // Insert panels
          if (facade.panels.length > 0) {
            await supabase.from('facade_panels').insert(
              facade.panels.map(p => ({
                facade_section_id: facadeSection.id,
                ...p,
                total_thickness_mm: p.total_thickness_mm ? parseFloat(p.total_thickness_mm) : null,
                insulation_thickness_mm: p.insulation_thickness_mm ? parseFloat(p.insulation_thickness_mm) : null
              }))
            );
          }

          // Insert shading
          if (facade.shading.length > 0 && facade.shading[0].shading_type) {
            await supabase.from('facade_shading').insert(
              facade.shading.map(s => ({
                facade_section_id: facadeSection.id,
                ...s
              }))
            );
          }
        }
      }

      // Insert floor plans
      if (formData.floorPlans.length > 0) {
        await supabase.from('floor_plans').insert(
          formData.floorPlans.map(fp => ({
            inspection_id: inspectionId,
            floor_name: fp.floor_name,
            floor_height: fp.floor_height ? parseFloat(fp.floor_height) : null,
            sketch_notes: fp.sketch_notes,
            background_image: fp.background_image || null,
            sketch_data: fp.sketch_data || null
          }))
        );
      }

      // Insert extension
      if (formData.extension.has_extension) {
        const { facades, ...extensionData } = formData.extension;

        const { data: extensionRecord } = await supabase.from('extension_details').insert({
          inspection_id: inspectionId,
          is_living_space: extensionData.is_living_space,
          sufficient_daylight: extensionData.sufficient_daylight,
          has_wood_plastic_frames: extensionData.has_wood_plastic_frames,
          has_draft_proofing: extensionData.has_draft_proofing,
          has_radiator: extensionData.has_radiator,
          sketch_data: extensionData.sketch_data || null,
          remarks: extensionData.remarks
        }).select().single();

        // Insert extension facades
        if (extensionRecord && facades.length > 0 && facades[0].facade_name) {
          await supabase.from('extension_facades').insert(
            facades.map(f => ({
              extension_id: extensionRecord.id,
              facade_name: f.facade_name,
              frame_type: f.frame_type,
              has_draft_proofing: f.has_draft_proofing,
              has_wood_plastic_frames: f.has_wood_plastic_frames,
              sketch_data: f.sketch_data || null,
              insulation_mm: f.insulation_mm ? parseFloat(f.insulation_mm) : null,
              has_cavity: f.has_cavity || false,
              cavity_width_mm: f.cavity_width_mm ? parseFloat(f.cavity_width_mm) : null,
              remarks: f.remarks
            }))
          );
        }
      }

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Er is een fout opgetreden');
    } finally {
      setLoading(false);
    }
  };

  const nextStep = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl my-8">
        <div className="flex items-center justify-between p-6 border-b border-slate-200">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Nieuwe Opname (NTA8800)</h2>
            <p className="text-sm text-slate-600 mt-1">Stap {currentStep + 1} van {steps.length}: {steps[currentStep]}</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Progress indicator */}
        <div className="px-6 pt-4">
          <div className="flex gap-2">
            {steps.map((step, index) => (
              <div
                key={index}
                className={`flex-1 h-2 rounded-full transition-colors ${
                  index <= currentStep ? 'bg-blue-600' : 'bg-slate-200'
                }`}
              />
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-800">
              {error}
            </div>
          )}

          <div className="min-h-[500px]">
            {/* Step content will be rendered here - simplified version */}
            {currentStep === 0 && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-slate-900 mb-4">Basisgegevens</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Complex</label>
                    <input
                      type="text"
                      value={formData.complex}
                      onChange={(e) => setFormData({ ...formData, complex: e.target.value })}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Complex naam"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">EGW of MGW</label>
                    <select
                      value={formData.egw_or_mgw}
                      onChange={(e) => setFormData({ ...formData, egw_or_mgw: e.target.value })}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="EGW">EGW</option>
                      <option value="MGW">MGW</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Woningtype *</label>
                    <select
                      value={formData.property_type}
                      onChange={(e) => setFormData({ ...formData, property_type: e.target.value })}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required
                    >
                      {PROPERTY_TYPES.map(type => (
                        <option key={type} value={type}>{type}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Inspectiedatum *</label>
                    <input
                      type="date"
                      value={formData.inspection_date}
                      onChange={(e) => setFormData({ ...formData, inspection_date: e.target.value })}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Inspecteur *</label>
                    <input
                      type="text"
                      value={formData.inspector_name}
                      onChange={(e) => setFormData({ ...formData, inspector_name: e.target.value })}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Naam inspecteur"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Examennummer EP-W</label>
                    <input
                      type="text"
                      value={formData.inspector_exam_number}
                      onChange={(e) => setFormData({ ...formData, inspector_exam_number: e.target.value })}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="996936092674"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Bouwlaag woning</label>
                    <input
                      type="text"
                      value={formData.building_layer}
                      onChange={(e) => setFormData({ ...formData, building_layer: e.target.value })}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Begane grond, 1e verdieping..."
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Trap naar zolder</label>
                    <input
                      type="text"
                      value={formData.stair_to_attic}
                      onChange={(e) => setFormData({ ...formData, stair_to_attic: e.target.value })}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Beschrijving"
                    />
                  </div>
                </div>
              </div>
            )}

            {currentStep === 1 && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-slate-900 mb-4">Pand Details</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-slate-700 mb-2">Adres *</label>
                    <input
                      type="text"
                      value={formData.property_address}
                      onChange={(e) => setFormData({ ...formData, property_address: e.target.value })}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Straatnaam 123"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Postcode *</label>
                    <input
                      type="text"
                      value={formData.postal_code}
                      onChange={(e) => setFormData({ ...formData, postal_code: e.target.value })}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="1234 AB"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Plaats *</label>
                    <input
                      type="text"
                      value={formData.city}
                      onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Amsterdam"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Bouwjaar</label>
                    <input
                      type="number"
                      value={formData.construction_year}
                      onChange={(e) => setFormData({ ...formData, construction_year: e.target.value })}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="1990"
                      min="1800"
                      max={new Date().getFullYear()}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Vloeroppervlak (m²)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={formData.floor_area}
                      onChange={(e) => setFormData({ ...formData, floor_area: e.target.value })}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="120.50"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Energielabel</label>
                    <select
                      value={formData.energy_label}
                      onChange={(e) => setFormData({ ...formData, energy_label: e.target.value })}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="">Selecteer label</option>
                      {ENERGY_LABELS.map(label => (
                        <option key={label} value={label}>{label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Energie-index</label>
                    <input
                      type="number"
                      step="0.01"
                      value={formData.energy_index}
                      onChange={(e) => setFormData({ ...formData, energy_index: e.target.value })}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="1.25"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-slate-700 mb-2">Opmerkingen</label>
                    <textarea
                      value={formData.notes}
                      onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      rows={3}
                      placeholder="Algemene opmerkingen..."
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Status</label>
                    <select
                      value={formData.status}
                      onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="draft">Concept</option>
                      <option value="completed">Voltooid</option>
                      <option value="approved">Goedgekeurd</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {currentStep === 2 && (
              <div className="space-y-6">
                <h3 className="text-lg font-semibold text-slate-900">Constructies</h3>
                <p className="text-sm text-slate-600">Vul hier de constructiedetails in voor vloeren, platte en hellende daken.</p>

                <div className="border border-slate-200 rounded-lg p-4">
                  <h4 className="font-semibold text-slate-900 mb-3">Vloeren</h4>
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">Opbouw</label>
                      <select
                        value={formData.floors[0]?.structure || ''}
                        onChange={(e) => {
                          const newFloors = [...formData.floors];
                          newFloors[0] = { ...newFloors[0], structure: e.target.value };
                          setFormData({ ...formData, floors: newFloors });
                        }}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">Selecteer type</option>
                        {FLOOR_STRUCTURE_TYPES.map(type => (
                          <option key={type} value={type}>{type}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">Isolatie (mm)</label>
                      <select
                        value={formData.floors[0]?.insulation_mm || ''}
                        onChange={(e) => {
                          const newFloors = [...formData.floors];
                          newFloors[0] = { ...newFloors[0], insulation_mm: e.target.value };
                          setFormData({ ...formData, floors: newFloors });
                        }}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">Selecteer dikte</option>
                        {INSULATION_THICKNESSES.map(thickness => (
                          <option key={thickness} value={thickness}>{thickness} mm</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">Begrenzing</label>
                      <input
                        type="text"
                        value={formData.floors[0]?.boundary || ''}
                        onChange={(e) => {
                          const newFloors = [...formData.floors];
                          newFloors[0] = { ...newFloors[0], boundary: e.target.value };
                          setFormData({ ...formData, floors: newFloors });
                        }}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        placeholder="Bijv. Kruipruimte"
                      />
                    </div>
                  </div>
                </div>

                <div className="border border-slate-200 rounded-lg p-4">
                  <h4 className="font-semibold text-slate-900 mb-3">Plat Dak</h4>
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">Opbouw</label>
                      <select
                        value={formData.flatRoofs[0]?.structure || ''}
                        onChange={(e) => {
                          const newRoofs = [...formData.flatRoofs];
                          newRoofs[0] = { ...newRoofs[0], structure: e.target.value };
                          setFormData({ ...formData, flatRoofs: newRoofs });
                        }}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">Selecteer type</option>
                        {ROOF_STRUCTURE_TYPES.filter(t => t.includes('Plat')).map(type => (
                          <option key={type} value={type}>{type}</option>
                        ))}
                        <option value="Anders">Anders</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">Isolatie (mm)</label>
                      <select
                        value={formData.flatRoofs[0]?.insulation_mm || ''}
                        onChange={(e) => {
                          const newRoofs = [...formData.flatRoofs];
                          newRoofs[0] = { ...newRoofs[0], insulation_mm: e.target.value };
                          setFormData({ ...formData, flatRoofs: newRoofs });
                        }}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">Selecteer dikte</option>
                        {INSULATION_THICKNESSES.map(thickness => (
                          <option key={thickness} value={thickness}>{thickness} mm</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">Begrenzing</label>
                      <input
                        type="text"
                        value={formData.flatRoofs[0]?.boundary || ''}
                        onChange={(e) => {
                          const newRoofs = [...formData.flatRoofs];
                          newRoofs[0] = { ...newRoofs[0], boundary: e.target.value };
                          setFormData({ ...formData, flatRoofs: newRoofs });
                        }}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        placeholder="Bijv. Buitenlucht"
                      />
                    </div>
                  </div>
                </div>

                <div className="border border-slate-200 rounded-lg p-4">
                  <h4 className="font-semibold text-slate-900 mb-3">Hellend Dak</h4>
                  <div className="grid grid-cols-4 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">Opbouw</label>
                      <select
                        value={formData.slopedRoofs[0]?.structure || ''}
                        onChange={(e) => {
                          const newRoofs = [...formData.slopedRoofs];
                          newRoofs[0] = { ...newRoofs[0], structure: e.target.value };
                          setFormData({ ...formData, slopedRoofs: newRoofs });
                        }}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">Selecteer type</option>
                        {ROOF_STRUCTURE_TYPES.filter(t => t.includes('Hellend')).map(type => (
                          <option key={type} value={type}>{type}</option>
                        ))}
                        <option value="Anders">Anders</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">Isolatie (mm)</label>
                      <select
                        value={formData.slopedRoofs[0]?.insulation_mm || ''}
                        onChange={(e) => {
                          const newRoofs = [...formData.slopedRoofs];
                          newRoofs[0] = { ...newRoofs[0], insulation_mm: e.target.value };
                          setFormData({ ...formData, slopedRoofs: newRoofs });
                        }}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">Selecteer dikte</option>
                        {INSULATION_THICKNESSES.map(thickness => (
                          <option key={thickness} value={thickness}>{thickness} mm</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">Hellingshoek (°)</label>
                      <input
                        type="number"
                        step="1"
                        value={formData.slopedRoofs[0]?.slope_angle || ''}
                        onChange={(e) => {
                          const newRoofs = [...formData.slopedRoofs];
                          newRoofs[0] = { ...newRoofs[0], slope_angle: e.target.value };
                          setFormData({ ...formData, slopedRoofs: newRoofs });
                        }}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        placeholder="45"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">Begrenzing</label>
                      <input
                        type="text"
                        value={formData.slopedRoofs[0]?.boundary || ''}
                        onChange={(e) => {
                          const newRoofs = [...formData.slopedRoofs];
                          newRoofs[0] = { ...newRoofs[0], boundary: e.target.value };
                          setFormData({ ...formData, slopedRoofs: newRoofs });
                        }}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        placeholder="Bijv. Buitenlucht"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {currentStep === 3 && (
              <div className="space-y-6">
                <h3 className="text-lg font-semibold text-slate-900">Installaties</h3>

                <div className="border border-slate-200 rounded-lg p-4">
                  <h4 className="font-semibold text-slate-900 mb-3">Ventilatie</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">Ventilatiesysteem</label>
                      <select
                        value={formData.ventilation.system}
                        onChange={(e) => setFormData({ ...formData, ventilation: { ...formData.ventilation, system: e.target.value }})}
                        className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      >
                        <option>Individueel</option>
                        <option>Centraal</option>
                        <option>Natuurlijk</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">Type installatie</label>
                      <input
                        type="text"
                        value={formData.ventilation.installation_type}
                        onChange={(e) => setFormData({ ...formData, ventilation: { ...formData.ventilation, installation_type: e.target.value }})}
                        className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="Type"
                      />
                    </div>
                  </div>
                </div>

                <div className="border border-slate-200 rounded-lg p-4">
                  <h4 className="font-semibold text-slate-900 mb-3">Verwarming</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">Verwarmingssysteem</label>
                      <select
                        value={formData.heating.system}
                        onChange={(e) => setFormData({ ...formData, heating: { ...formData.heating, system: e.target.value }})}
                        className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      >
                        <option>Individueel</option>
                        <option>Centraal</option>
                        <option>Blok</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">Preferent toestel</label>
                      <input
                        type="text"
                        value={formData.heating.preferent_device}
                        onChange={(e) => setFormData({ ...formData, heating: { ...formData.heating, preferent_device: e.target.value }})}
                        className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">Merk</label>
                      <input
                        type="text"
                        value={formData.heating.device_brand}
                        onChange={(e) => setFormData({ ...formData, heating: { ...formData.heating, device_brand: e.target.value }})}
                        className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="Merk"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">Type</label>
                      <input
                        type="text"
                        value={formData.heating.device_type}
                        onChange={(e) => setFormData({ ...formData, heating: { ...formData.heating, device_type: e.target.value }})}
                        className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="Type"
                      />
                    </div>
                  </div>
                </div>

                <div className="border border-slate-200 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-4">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={formData.solarPanels.has_solar_panels}
                        onChange={(e) => setFormData({ ...formData, solarPanels: { ...formData.solarPanels, has_solar_panels: e.target.checked }})}
                        className="w-5 h-5"
                      />
                      <span className="font-semibold text-slate-900">Zonnepanelen aanwezig</span>
                    </label>
                  </div>

                  {formData.solarPanels.has_solar_panels && (
                    <div className="space-y-4">
                      <p className="text-sm text-slate-600">Voeg zonnepanelen toe per dakvlak</p>

                      {formData.solarPanels.installations.map((installation, index) => (
                        <div key={index} className="border border-slate-300 rounded-lg p-4 bg-slate-50">
                          <div className="flex items-center justify-between mb-3">
                            <h5 className="font-medium text-slate-900">Dakvlak {index + 1}</h5>
                            {formData.solarPanels.installations.length > 1 && (
                              <button
                                type="button"
                                onClick={() => {
                                  const newInstallations = formData.solarPanels.installations.filter((_, i) => i !== index);
                                  setFormData({ ...formData, solarPanels: { ...formData.solarPanels, installations: newInstallations }});
                                }}
                                className="p-1 text-red-600 hover:bg-red-100 rounded"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>

                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label className="block text-xs font-medium text-slate-700 mb-1">Naam dakvlak</label>
                              <input
                                type="text"
                                value={installation.roof_surface_name}
                                onChange={(e) => {
                                  const newInstallations = [...formData.solarPanels.installations];
                                  newInstallations[index].roof_surface_name = e.target.value;
                                  setFormData({ ...formData, solarPanels: { ...formData.solarPanels, installations: newInstallations }});
                                }}
                                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                placeholder="Bijv. Hoofddak, Schuurtje"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-slate-700 mb-1">Aantal panelen</label>
                              <input
                                type="number"
                                value={installation.number_of_panels}
                                onChange={(e) => {
                                  const newInstallations = [...formData.solarPanels.installations];
                                  newInstallations[index].number_of_panels = e.target.value;
                                  setFormData({ ...formData, solarPanels: { ...formData.solarPanels, installations: newInstallations }});
                                }}
                                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                placeholder="16"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-slate-700 mb-1">Vermogen per paneel (Wp)</label>
                              <input
                                type="number"
                                value={installation.panel_power}
                                onChange={(e) => {
                                  const newInstallations = [...formData.solarPanels.installations];
                                  newInstallations[index].panel_power = e.target.value;
                                  setFormData({ ...formData, solarPanels: { ...formData.solarPanels, installations: newInstallations }});
                                }}
                                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                placeholder="400"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-slate-700 mb-1">Geveloriëntatie</label>
                              <select
                                value={installation.facade_orientation}
                                onChange={(e) => {
                                  const newInstallations = [...formData.solarPanels.installations];
                                  newInstallations[index].facade_orientation = e.target.value;
                                  setFormData({ ...formData, solarPanels: { ...formData.solarPanels, installations: newInstallations }});
                                }}
                                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                              >
                                {FACADE_ORIENTATIONS.map(orientation => (
                                  <option key={orientation} value={orientation}>{orientation}</option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-slate-700 mb-1">Oriëntatie</label>
                              <select
                                value={installation.orientation}
                                onChange={(e) => {
                                  const newInstallations = [...formData.solarPanels.installations];
                                  newInstallations[index].orientation = e.target.value;
                                  setFormData({ ...formData, solarPanels: { ...formData.solarPanels, installations: newInstallations }});
                                }}
                                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                              >
                                <option value="N">Noord (N)</option>
                                <option value="NO">Noordoost (NO)</option>
                                <option value="O">Oost (O)</option>
                                <option value="ZO">Zuidoost (ZO)</option>
                                <option value="Z">Zuid (Z)</option>
                                <option value="ZW">Zuidwest (ZW)</option>
                                <option value="W">West (W)</option>
                                <option value="NW">Noordwest (NW)</option>
                              </select>
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-slate-700 mb-1">Hellingshoek (°)</label>
                              <input
                                type="number"
                                step="0.1"
                                value={installation.tilt_angle}
                                onChange={(e) => {
                                  const newInstallations = [...formData.solarPanels.installations];
                                  newInstallations[index].tilt_angle = e.target.value;
                                  setFormData({ ...formData, solarPanels: { ...formData.solarPanels, installations: newInstallations }});
                                }}
                                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                placeholder="35"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-slate-700 mb-1">Opmerkingen</label>
                              <input
                                type="text"
                                value={installation.remarks}
                                onChange={(e) => {
                                  const newInstallations = [...formData.solarPanels.installations];
                                  newInstallations[index].remarks = e.target.value;
                                  setFormData({ ...formData, solarPanels: { ...formData.solarPanels, installations: newInstallations }});
                                }}
                                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                placeholder="Extra notities..."
                              />
                            </div>
                          </div>
                        </div>
                      ))}

                      <button
                        type="button"
                        onClick={() => {
                          setFormData({
                            ...formData,
                            solarPanels: {
                              ...formData.solarPanels,
                              installations: [
                                ...formData.solarPanels.installations,
                                {
                                  roof_surface_name: 'Dakvlak ' + (formData.solarPanels.installations.length + 1),
                                  number_of_panels: '',
                                  panel_power: '',
                                  orientation: 'Z',
                                  facade_orientation: 'Voorgevel',
                                  tilt_angle: '',
                                  remarks: ''
                                }
                              ]
                            }
                          });
                        }}
                        className="flex items-center gap-2 px-4 py-2 border border-blue-300 text-blue-600 rounded-lg hover:bg-blue-50 transition-colors"
                      >
                        <Plus className="w-4 h-4" />
                        Dakvlak toevoegen
                      </button>
                    </div>
                  )}
                </div>

                <label className="flex items-center gap-2 p-4 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={formData.solarBoiler.has_solar_boiler}
                    onChange={(e) => setFormData({ ...formData, solarBoiler: { ...formData.solarBoiler, has_solar_boiler: e.target.checked }})}
                    className="w-5 h-5"
                  />
                  <span className="font-medium text-slate-900">Zonneboiler aanwezig</span>
                </label>
              </div>
            )}

            {currentStep === 4 && (
              <div className="space-y-6">
                <h3 className="text-lg font-semibold text-slate-900">Gevels</h3>
                <p className="text-sm text-slate-600">Teken hier de gevelaanzichten met afmetingen en details.</p>

                {formData.facades.map((facade, facadeIndex) => (
                  <div key={facadeIndex} className="border border-slate-200 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="font-semibold text-slate-900">{facade.name}</h4>
                      {formData.facades.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            const newFacades = formData.facades.filter((_, i) => i !== facadeIndex);
                            setFormData({ ...formData, facades: newFacades });
                          }}
                          className="p-2 text-red-600 hover:bg-red-100 rounded-lg"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    <div className="mb-4">
                      <DrawingCanvas
                        initialData={facade.sketch_data}
                        onSave={(data) => {
                          const newFacades = [...formData.facades];
                          newFacades[facadeIndex].sketch_data = data;
                          setFormData({ ...formData, facades: newFacades });
                        }}
                        title={facade.name}
                      />
                    </div>

                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-slate-700 mb-2">Kozijntype</label>
                          <input
                            type="text"
                            value={facade.frame_type}
                            onChange={(e) => {
                              const newFacades = [...formData.facades];
                              newFacades[facadeIndex].frame_type = e.target.value;
                              setFormData({ ...formData, facades: newFacades });
                            }}
                            className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                            placeholder="Bijv. Hout, Kunststof, Aluminium"
                          />
                        </div>

                        <div className="flex items-center gap-4 pt-8">
                          <label className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={facade.has_draft_proofing}
                              onChange={(e) => {
                                const newFacades = [...formData.facades];
                                newFacades[facadeIndex].has_draft_proofing = e.target.checked;
                                setFormData({ ...formData, facades: newFacades });
                              }}
                              className="w-4 h-4"
                            />
                            <span className="text-sm text-slate-700">Kierdichting</span>
                          </label>

                          <label className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={facade.has_wood_plastic_frames}
                              onChange={(e) => {
                                const newFacades = [...formData.facades];
                                newFacades[facadeIndex].has_wood_plastic_frames = e.target.checked;
                                setFormData({ ...formData, facades: newFacades });
                              }}
                              className="w-4 h-4"
                            />
                            <span className="text-sm text-slate-700">Hout/kunststof kozijnen</span>
                          </label>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-slate-700 mb-2">Isolatiedikte (mm)</label>
                          <select
                            value={facade.parts[0]?.insulation_mm || ''}
                            onChange={(e) => {
                              const newFacades = [...formData.facades];
                              if (!newFacades[facadeIndex].parts[0]) {
                                newFacades[facadeIndex].parts[0] = {
                                  part_name: 'Alle',
                                  structure: '',
                                  insulation_mm: '',
                                  has_cavity: false,
                                  post_insulation: false,
                                  cavity_width_mm: '',
                                  boundary: 'Buitenlucht',
                                  remarks: ''
                                };
                              }
                              newFacades[facadeIndex].parts[0].insulation_mm = e.target.value;
                              setFormData({ ...formData, facades: newFacades });
                            }}
                            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                          >
                            <option value="">Selecteer dikte</option>
                            {INSULATION_THICKNESSES.map(thickness => (
                              <option key={thickness} value={thickness}>{thickness} mm</option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-slate-700 mb-2">Spouw aanwezig?</label>
                          <select
                            value={facade.parts[0]?.has_cavity ? 'ja' : 'nee'}
                            onChange={(e) => {
                              const newFacades = [...formData.facades];
                              if (!newFacades[facadeIndex].parts[0]) {
                                newFacades[facadeIndex].parts[0] = {
                                  part_name: 'Alle',
                                  structure: '',
                                  insulation_mm: '',
                                  has_cavity: false,
                                  post_insulation: false,
                                  cavity_width_mm: '',
                                  boundary: 'Buitenlucht',
                                  remarks: ''
                                };
                              }
                              newFacades[facadeIndex].parts[0].has_cavity = e.target.value === 'ja';
                              setFormData({ ...formData, facades: newFacades });
                            }}
                            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                          >
                            <option value="nee">Nee</option>
                            <option value="ja">Ja</option>
                          </select>
                        </div>

                        {facade.parts[0]?.has_cavity && (
                          <div>
                            <label className="block text-sm font-medium text-slate-700 mb-2">Spouwbreedte (mm)</label>
                            <input
                              type="number"
                              value={facade.parts[0]?.cavity_width_mm || ''}
                              onChange={(e) => {
                                const newFacades = [...formData.facades];
                                if (newFacades[facadeIndex].parts[0]) {
                                  newFacades[facadeIndex].parts[0].cavity_width_mm = e.target.value;
                                  setFormData({ ...formData, facades: newFacades });
                                }
                              }}
                              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                              placeholder="80"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() => {
                    const gevelNamen = ['Voorgevel', 'Achtergevel', 'Linkergevel', 'Rechtergevel'];
                    const nextName = gevelNamen[formData.facades.length] || `Gevel ${formData.facades.length + 1}`;
                    setFormData({
                      ...formData,
                      facades: [
                        ...formData.facades,
                        {
                          name: nextName,
                          frame_type: '',
                          has_draft_proofing: false,
                          has_wood_plastic_frames: false,
                          sketch_data: '',
                          parts: [{
                            part_name: 'Alle',
                            structure: '',
                            insulation_mm: '',
                            has_cavity: false,
                            post_insulation: false,
                            cavity_width_mm: '',
                            boundary: 'Buitenlucht',
                            remarks: ''
                          }],
                          panels: [{
                            panel_code: 'P1',
                            total_thickness_mm: '',
                            insulation_thickness_mm: ''
                          }],
                          shading: [{
                            panel_code: 'Z1',
                            shading_type: '',
                            control_type: '',
                            color: ''
                          }]
                        }
                      ]
                    });
                  }}
                  className="flex items-center gap-2 px-4 py-2 border border-blue-300 text-blue-600 rounded-lg hover:bg-blue-50 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  Gevel toevoegen
                </button>
              </div>
            )}

            {currentStep === 5 && (
              <div className="space-y-6">
                <h3 className="text-lg font-semibold text-slate-900">Plattegronden</h3>
                <p className="text-sm text-slate-600">Scan bouwtekeningen met de camera en bewerk ze met annotaties.</p>

                {formData.floorPlans.map((floorPlan, index) => (
                  <div key={index} className="border border-slate-200 rounded-lg p-4 bg-white">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="font-semibold text-slate-900">{floorPlan.floor_name}</h4>
                      {formData.floorPlans.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            const newFloorPlans = formData.floorPlans.filter((_, i) => i !== index);
                            setFormData({ ...formData, floorPlans: newFloorPlans });
                          }}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-4 mb-4">
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">Verdieping naam</label>
                        <input
                          type="text"
                          value={floorPlan.floor_name}
                          onChange={(e) => {
                            const newFloorPlans = [...formData.floorPlans];
                            newFloorPlans[index].floor_name = e.target.value;
                            setFormData({ ...formData, floorPlans: newFloorPlans });
                          }}
                          className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                          placeholder="Bijv. Begane grond, 1e verdieping"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">Verdiepingshoogte (m)</label>
                        <input
                          type="number"
                          step="0.1"
                          value={floorPlan.floor_height}
                          onChange={(e) => {
                            const newFloorPlans = [...formData.floorPlans];
                            newFloorPlans[index].floor_height = e.target.value;
                            setFormData({ ...formData, floorPlans: newFloorPlans });
                          }}
                          className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                          placeholder="2.6"
                        />
                      </div>
                    </div>

                    <div className="mb-4">
                      <label className="block text-sm font-medium text-slate-700 mb-2">Notities</label>
                      <textarea
                        value={floorPlan.sketch_notes}
                        onChange={(e) => {
                          const newFloorPlans = [...formData.floorPlans];
                          newFloorPlans[index].sketch_notes = e.target.value;
                          setFormData({ ...formData, floorPlans: newFloorPlans });
                        }}
                        className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        placeholder="Extra notities over deze verdieping"
                        rows={2}
                      />
                    </div>

                    {!floorPlan.background_image && !floorPlan.sketch_data ? (
                      <div className="border-2 border-dashed border-slate-300 rounded-lg p-6">
                        <p className="text-sm text-slate-700 font-medium mb-4 text-center">
                          Kies hoe je de plattegrond wilt toevoegen:
                        </p>
                        <div className="grid grid-cols-2 gap-4">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveFloorPlanIndex(index);
                              setCameraOpen(true);
                            }}
                            className="flex flex-col items-center gap-3 p-6 bg-blue-50 hover:bg-blue-100 border-2 border-blue-200 rounded-lg transition-colors"
                          >
                            <Camera className="w-10 h-10 text-blue-600" />
                            <div className="text-center">
                              <p className="font-medium text-slate-900 mb-1">Scan bouwtekening</p>
                              <p className="text-xs text-slate-600">
                                Maak een foto van de bestaande bouwtekening
                              </p>
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const newFloorPlans = [...formData.floorPlans];
                              newFloorPlans[index].sketch_data = 'empty';
                              setFormData({ ...formData, floorPlans: newFloorPlans });
                            }}
                            className="flex flex-col items-center gap-3 p-6 bg-slate-50 hover:bg-slate-100 border-2 border-slate-200 rounded-lg transition-colors"
                          >
                            <Pencil className="w-10 h-10 text-slate-600" />
                            <div className="text-center">
                              <p className="font-medium text-slate-900 mb-1">Maak schets</p>
                              <p className="text-xs text-slate-600">
                                Teken een nieuwe schets voor maatvoering met Bosch Measure on
                              </p>
                            </div>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-medium text-slate-700">
                            {floorPlan.background_image ? 'Bouwtekening gescand' : 'Schets'}
                          </p>
                          <div className="flex items-center gap-2">
                            {floorPlan.background_image && (
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveFloorPlanIndex(index);
                                  setCameraOpen(true);
                                }}
                                className="px-4 py-2 bg-slate-600 text-white rounded-lg hover:bg-slate-700 transition-colors inline-flex items-center gap-2 text-sm"
                              >
                                <Camera className="w-4 h-4" />
                                Nieuwe scan
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                const newFloorPlans = [...formData.floorPlans];
                                newFloorPlans[index].background_image = '';
                                newFloorPlans[index].sketch_data = '';
                                setFormData({ ...formData, floorPlans: newFloorPlans });
                              }}
                              className="px-4 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors inline-flex items-center gap-2 text-sm"
                            >
                              <Trash2 className="w-4 h-4" />
                              Verwijder
                            </button>
                          </div>
                        </div>
                        <DrawingCanvas
                          initialData={floorPlan.sketch_data !== 'empty' ? floorPlan.sketch_data : ''}
                          backgroundImage={floorPlan.background_image || undefined}
                          onSave={(data) => {
                            const newFloorPlans = [...formData.floorPlans];
                            newFloorPlans[index].sketch_data = data;
                            setFormData({ ...formData, floorPlans: newFloorPlans });
                          }}
                          title={floorPlan.floor_name}
                        />
                        {!floorPlan.background_image && (
                          <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                            <p className="text-sm text-blue-800">
                              <strong>Tip:</strong> Deze schets kan later worden gemaatvoerd met de Bosch Measure on app. Download de schets en importeer deze in de app voor nauwkeurige afmetingen.
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() => {
                    const floorNames = ['Begane grond', '1e verdieping', '2e verdieping', 'Zolder'];
                    const nextName = floorNames[formData.floorPlans.length] || `Verdieping ${formData.floorPlans.length + 1}`;
                    setFormData({
                      ...formData,
                      floorPlans: [
                        ...formData.floorPlans,
                        {
                          floor_name: nextName,
                          floor_height: '',
                          sketch_notes: '',
                          background_image: '',
                          sketch_data: ''
                        }
                      ]
                    });
                  }}
                  className="w-full py-3 border-2 border-dashed border-slate-300 rounded-lg text-slate-600 hover:border-slate-400 hover:text-slate-700 transition-colors flex items-center justify-center gap-2"
                >
                  <Plus className="w-5 h-5" />
                  Verdieping toevoegen
                </button>
              </div>
            )}

            {currentStep === 6 && (
              <div className="space-y-6">
                <h3 className="text-lg font-semibold text-slate-900">Aanbouw</h3>

                <label className="flex items-center gap-2 p-4 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={formData.extension.has_extension}
                    onChange={(e) => setFormData({ ...formData, extension: { ...formData.extension, has_extension: e.target.checked }})}
                    className="w-5 h-5"
                  />
                  <span className="font-medium text-slate-900">Aanbouw aanwezig</span>
                </label>

                {formData.extension.has_extension && (
                  <div className="space-y-6">
                    <div className="border border-slate-200 rounded-lg p-4">
                      <h4 className="font-semibold text-slate-900 mb-4">Schets Aanbouw</h4>
                      <DrawingCanvas
                        initialData={formData.extension.sketch_data}
                        onSave={(data) => {
                          setFormData({ ...formData, extension: { ...formData.extension, sketch_data: data }});
                        }}
                        title="Aanbouw"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">Is dit een verblijfsruimte?</label>
                        <select
                          value={formData.extension.is_living_space ? 'ja' : 'nee'}
                          onChange={(e) => setFormData({ ...formData, extension: { ...formData.extension, is_living_space: e.target.value === 'ja' }})}
                          className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        >
                          <option value="nee">Nee</option>
                          <option value="ja">Ja</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">Radiator aanwezig?</label>
                        <select
                          value={formData.extension.has_radiator ? 'ja' : 'nee'}
                          onChange={(e) => setFormData({ ...formData, extension: { ...formData.extension, has_radiator: e.target.value === 'ja' }})}
                          className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        >
                          <option value="nee">Nee</option>
                          <option value="ja">Ja</option>
                        </select>
                      </div>

                      <label className="flex items-center gap-2 p-4 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50">
                        <input
                          type="checkbox"
                          checked={formData.extension.sufficient_daylight}
                          onChange={(e) => setFormData({ ...formData, extension: { ...formData.extension, sufficient_daylight: e.target.checked }})}
                          className="w-5 h-5"
                        />
                        <span className="text-slate-900">Voldoende daglichttoetreding</span>
                      </label>

                      <label className="flex items-center gap-2 p-4 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50">
                        <input
                          type="checkbox"
                          checked={formData.extension.has_draft_proofing}
                          onChange={(e) => setFormData({ ...formData, extension: { ...formData.extension, has_draft_proofing: e.target.checked }})}
                          className="w-5 h-5"
                        />
                        <span className="text-slate-900">Kierdichting aanwezig</span>
                      </label>
                    </div>

                    <div className="border border-slate-200 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-4">
                        <h4 className="font-semibold text-slate-900">Gevels Aanbouw</h4>
                      </div>

                      {formData.extension.facades.map((facade, index) => (
                        <div key={index} className="border border-slate-300 rounded-lg p-4 mb-4 bg-slate-50">
                          <div className="flex items-center justify-between mb-4">
                            <h5 className="font-medium text-slate-900">{facade.facade_name}</h5>
                            {formData.extension.facades.length > 1 && (
                              <button
                                type="button"
                                onClick={() => {
                                  const newFacades = formData.extension.facades.filter((_, i) => i !== index);
                                  setFormData({ ...formData, extension: { ...formData.extension, facades: newFacades }});
                                }}
                                className="p-2 text-red-600 hover:bg-red-100 rounded-lg"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>

                          <div className="mb-4">
                            <label className="block text-sm font-medium text-slate-700 mb-2">Gevel naam</label>
                            <input
                              type="text"
                              value={facade.facade_name}
                              onChange={(e) => {
                                const newFacades = [...formData.extension.facades];
                                newFacades[index].facade_name = e.target.value;
                                setFormData({ ...formData, extension: { ...formData.extension, facades: newFacades }});
                              }}
                              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                              placeholder="Bijv. Voorgevel aanbouw"
                            />
                          </div>

                          <div className="mb-4">
                            <DrawingCanvas
                              initialData={facade.sketch_data}
                              onSave={(data) => {
                                const newFacades = [...formData.extension.facades];
                                newFacades[index].sketch_data = data;
                                setFormData({ ...formData, extension: { ...formData.extension, facades: newFacades }});
                              }}
                              title={facade.facade_name}
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <label className="block text-sm font-medium text-slate-700 mb-2">Kozijntype</label>
                              <input
                                type="text"
                                value={facade.frame_type}
                                onChange={(e) => {
                                  const newFacades = [...formData.extension.facades];
                                  newFacades[index].frame_type = e.target.value;
                                  setFormData({ ...formData, extension: { ...formData.extension, facades: newFacades }});
                                }}
                                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                placeholder="Hout, Kunststof, Aluminium"
                              />
                            </div>

                            <div>
                              <label className="block text-sm font-medium text-slate-700 mb-2">Isolatiedikte (mm)</label>
                              <select
                                value={facade.insulation_mm || ''}
                                onChange={(e) => {
                                  const newFacades = [...formData.extension.facades];
                                  newFacades[index].insulation_mm = e.target.value;
                                  setFormData({ ...formData, extension: { ...formData.extension, facades: newFacades }});
                                }}
                                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                              >
                                <option value="">Selecteer dikte</option>
                                {INSULATION_THICKNESSES.map(thickness => (
                                  <option key={thickness} value={thickness}>{thickness} mm</option>
                                ))}
                              </select>
                            </div>

                            <div>
                              <label className="block text-sm font-medium text-slate-700 mb-2">Spouw aanwezig?</label>
                              <select
                                value={facade.has_cavity ? 'ja' : 'nee'}
                                onChange={(e) => {
                                  const newFacades = [...formData.extension.facades];
                                  newFacades[index].has_cavity = e.target.value === 'ja';
                                  setFormData({ ...formData, extension: { ...formData.extension, facades: newFacades }});
                                }}
                                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                              >
                                <option value="nee">Nee</option>
                                <option value="ja">Ja</option>
                              </select>
                            </div>

                            {facade.has_cavity && (
                              <div>
                                <label className="block text-sm font-medium text-slate-700 mb-2">Spouwbreedte (mm)</label>
                                <input
                                  type="number"
                                  value={facade.cavity_width_mm || ''}
                                  onChange={(e) => {
                                    const newFacades = [...formData.extension.facades];
                                    newFacades[index].cavity_width_mm = e.target.value;
                                    setFormData({ ...formData, extension: { ...formData.extension, facades: newFacades }});
                                  }}
                                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                  placeholder="80"
                                />
                              </div>
                            )}

                            <div className="col-span-2">
                              <div className="flex items-center gap-4">
                                <label className="flex items-center gap-2">
                                  <input
                                    type="checkbox"
                                    checked={facade.has_draft_proofing}
                                    onChange={(e) => {
                                      const newFacades = [...formData.extension.facades];
                                      newFacades[index].has_draft_proofing = e.target.checked;
                                      setFormData({ ...formData, extension: { ...formData.extension, facades: newFacades }});
                                    }}
                                    className="w-4 h-4"
                                  />
                                  <span className="text-sm text-slate-700">Kierdichting</span>
                                </label>

                                <label className="flex items-center gap-2">
                                  <input
                                    type="checkbox"
                                    checked={facade.has_wood_plastic_frames}
                                    onChange={(e) => {
                                      const newFacades = [...formData.extension.facades];
                                      newFacades[index].has_wood_plastic_frames = e.target.checked;
                                      setFormData({ ...formData, extension: { ...formData.extension, facades: newFacades }});
                                    }}
                                    className="w-4 h-4"
                                  />
                                  <span className="text-sm text-slate-700">Hout/kunststof kozijnen</span>
                                </label>
                              </div>
                            </div>

                            <div className="col-span-2">
                              <label className="block text-sm font-medium text-slate-700 mb-2">Opmerkingen gevel</label>
                              <textarea
                                value={facade.remarks}
                                onChange={(e) => {
                                  const newFacades = [...formData.extension.facades];
                                  newFacades[index].remarks = e.target.value;
                                  setFormData({ ...formData, extension: { ...formData.extension, facades: newFacades }});
                                }}
                                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                rows={2}
                                placeholder="Extra notities over deze gevel..."
                              />
                            </div>
                          </div>
                        </div>
                      ))}

                      <button
                        type="button"
                        onClick={() => {
                          const gevelNamen = ['Voorgevel aanbouw', 'Achtergevel aanbouw', 'Linkergevel aanbouw', 'Rechtergevel aanbouw'];
                          const nextName = gevelNamen[formData.extension.facades.length] || `Gevel ${formData.extension.facades.length + 1}`;
                          setFormData({
                            ...formData,
                            extension: {
                              ...formData.extension,
                              facades: [
                                ...formData.extension.facades,
                                {
                                  facade_name: nextName,
                                  frame_type: '',
                                  has_draft_proofing: false,
                                  has_wood_plastic_frames: false,
                                  sketch_data: '',
                                  insulation_mm: '',
                                  has_cavity: false,
                                  cavity_width_mm: '',
                                  remarks: ''
                                }
                              ]
                            }
                          });
                        }}
                        className="flex items-center gap-2 px-4 py-2 border border-blue-300 text-blue-600 rounded-lg hover:bg-blue-50 transition-colors"
                      >
                        <Plus className="w-4 h-4" />
                        Gevel toevoegen
                      </button>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">Algemene opmerkingen aanbouw</label>
                      <textarea
                        value={formData.extension.remarks}
                        onChange={(e) => setFormData({ ...formData, extension: { ...formData.extension, remarks: e.target.value }})}
                        className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        rows={3}
                        placeholder="Algemene opmerkingen over de aanbouw..."
                      />
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex gap-3 pt-6 border-t border-slate-200 mt-6">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-3 border border-slate-300 text-slate-700 rounded-lg font-medium hover:bg-slate-50 transition-colors"
            >
              Annuleren
            </button>

            {currentStep > 0 && (
              <button
                type="button"
                onClick={prevStep}
                className="px-6 py-3 border border-slate-300 text-slate-700 rounded-lg font-medium hover:bg-slate-50 transition-colors flex items-center gap-2"
              >
                <ChevronLeft className="w-5 h-5" />
                Vorige
              </button>
            )}

            <div className="flex-1" />

            {currentStep < steps.length - 1 ? (
              <button
                type="button"
                onClick={nextStep}
                className="px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors flex items-center gap-2"
              >
                Volgende
                <ChevronRight className="w-5 h-5" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                <Save className="w-5 h-5" />
                {loading ? 'Opslaan...' : 'Opname Opslaan'}
              </button>
            )}
          </div>
        </form>
      </div>

      {cameraOpen && activeFloorPlanIndex !== null && (
        <CameraCapture
          onCapture={(imageData) => {
            const newFloorPlans = [...formData.floorPlans];
            newFloorPlans[activeFloorPlanIndex].background_image = imageData;
            setFormData({ ...formData, floorPlans: newFloorPlans });
          }}
          onClose={() => {
            setCameraOpen(false);
            setActiveFloorPlanIndex(null);
          }}
        />
      )}
    </div>
  );
}
